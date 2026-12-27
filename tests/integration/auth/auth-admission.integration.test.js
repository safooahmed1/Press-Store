import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { request as httpRequest } from 'node:http'
import { Router } from 'express'
import { loadFeatureManifests } from '../../../server/src/app/feature-manifests.js'
import { createAuthAbuseControls, runPasswordWork } from '../../../server/src/platform/auth/abuse-controls.js'
import { limitAuthRequests } from '../../../server/src/features/auth/routes/abuse-boundary.js'
import { hashPassword } from '../../../server/src/features/auth/services/passwords.js'
import { startTestApp } from '../../helpers/http-server.js'

const password = 'synthetic protected password'
const input = { phone: '01012345678', password }
const registration = { ...input, firstName: 'Synthetic', lastName: 'Customer' }
const customerLogin = '/api/v1/auth/customer/login'
const adminLogin = '/api/v1/auth/admin/login'
const register = '/api/v1/auth/customer/register'

// Offline protocol fixture only: no mysql driver, connection, migration or database process.
async function setup(t, { production = false, authenticated = false, maxKeys, clock, extraManifests = [] } = {}) {
  const calls = []
  const writes = []
  const sessions = new Map()
  const customers = []
  const encoded = authenticated ? await hashPassword(password) : null
  if (authenticated) customers.push({ customer_id: '2', first_name: 'Synthetic', last_name: 'Customer',
    phone: '+201012345678', password_hash: encoded })
  const database = {
    async query(sql, values = []) {
      calls.push(sql)
      if (!authenticated) throw new Error('synthetic private storage failure')
      if (/INSERT INTO customers/.test(sql)) {
        writes.push(sql)
        customers.push({ customer_id: '3', first_name: values[0], last_name: values[1], phone: values[2], password_hash: values[3] })
        return { affectedRows: 1 }
      }
      if (/FROM customers WHERE phone/.test(sql)) return customers.filter((row) => row.phone === values[0])
      if (/FROM customers WHERE customer_id/.test(sql)) return customers.filter((row) => row.customer_id === values[0])
      if (/FROM admins/.test(sql)) {
        const phone = input.phone.replace(/^0/, '+20')
        const expected = /WHERE admin_id/.test(sql) ? '1' : phone
        return values[0] === expected ? [{ admin_id: '1', phone, password_hash: encoded,
          credential_revision: '2026-01-01 00:00:00.000000' }] : []
      }
      if (/DELETE FROM sessions/.test(sql)) {
        writes.push(sql)
        const key = values[0].toString('hex'), entry = sessions.get(key)
        if (entry?.actor_type === values[1]) sessions.delete(key)
        return { affectedRows: 1 }
      }
      if (/INSERT INTO sessions/.test(sql)) {
        writes.push(sql)
        sessions.set(values[0].toString('hex'), { actor_type: values[1], customer_id: values[2], admin_id: values[3], expires_at: values[4] })
        return { affectedRows: 1 }
      }
      if (/UPDATE sessions/.test(sql)) return { affectedRows: 1 }
      if (/FROM sessions/.test(sql)) {
        const row = sessions.get(values[0].toString('hex'))
        return row?.actor_type === values[1] && row.expires_at > values[2] ? [row] : []
      }
      throw new Error('Unexpected offline fixture query')
    },
    async transaction(work) { return work({ query: database.query }) },
  }
  const authAbuseControls = createAuthAbuseControls({ ...(maxKeys ? { maxKeys } : {}), ...(clock ? { clock } : {}) })
  const manifests = await loadFeatureManifests(undefined, { database, authAbuseControls,
    config: { nodeEnv: production ? 'production' : 'test' }, ...(production ? { appOrigin: 'https://store.test' } : {}) })
  const app = await startTestApp(t, { manifests: [...manifests, ...extraManifests] })
  async function request(path = customerLogin, { body = input, headers = {}, raw } = {}) {
    return fetch(app.origin + path, { method: 'POST', headers: {
      Origin: production ? 'https://store.test' : app.origin, 'Content-Type': 'application/json', ...headers,
    }, body: raw ?? JSON.stringify(body) })
  }
  return { ...app, request, calls, writes, sessions }
}
async function limited(response, maximum) {
  assert.equal(response.status, 429)
  const payload = await response.json()
  assert.deepEqual(Object.keys(payload.error).sort(), ['code', 'message', 'requestId'])
  assert.equal(payload.error.code, 'RATE_LIMITED')
  assert.equal(payload.error.message, 'Too many authentication requests. Try again later.')
  assert.ok(payload.error.requestId)
  assert.match(response.headers.get('retry-after'), /^[1-9][0-9]*$/)
  assert.ok(Number(response.headers.get('retry-after')) <= maximum)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('set-cookie'), null)
}

describe('SEC-01 offline HTTP admission (no MySQL)', () => {
  it('charges both account changes to the stored admin phone despite new phones and spoofed forwarding', async (t) => {
    const app = await setup(t, { authenticated: true })
    const login = await app.request(adminLogin)
    assert.equal(login.status, 200)
    const cookie = login.headers.get('set-cookie').split(';')[0]
    for (let attempt = 0; attempt < 10; attempt++) {
      const isPhone = attempt % 2 === 0
      const response = await fetch(app.origin + '/api/v1/auth/admin/account/' + (isPhone ? 'phone' : 'password'), {
        method: 'PATCH', headers: { Origin: app.origin, 'Content-Type': 'application/json',
          Cookie: cookie, 'X-Forwarded-For': '192.0.2.' + (attempt + 1) },
        body: JSON.stringify({ currentPassword: 'synthetic incorrect password',
          ...(isPhone ? { newPhone: '+20111234567' + attempt } : { newPassword: password }) }),
      })
      if (attempt === 9) await limited(response, 900)
      else {
        assert.equal(response.status, 401)
        assert.equal((await response.json()).error.code, 'INVALID_CREDENTIALS')
      }
    }
    assert.equal(app.sessions.size, 1)
  })

  it('shares normalized identity across local/+20 input, isolates roles, and charges storage failures', async (t) => {
    const app = await setup(t)
    for (const path of [customerLogin, adminLogin]) {
      const before = app.calls.length
      for (let i = 0; i < 10; i++) assert.equal((await app.request(path, {
        body: { ...input, phone: i % 2 ? '+201012345678' : input.phone },
      })).status, 500)
      await limited(await app.request(path), 900)
      assert.equal(app.calls.length - before, 10)
    }
    assert.doesNotMatch(JSON.stringify(app.logs), /01012345678|201012345678|synthetic protected|private storage/)
  })
  it('shares peer quota across scopes despite forged and repeated forwarding headers', async (t) => {
    const app = await setup(t)
    for (let i = 0; i < 60; i++) {
      const response = await app.request(i % 2 ? customerLogin : adminLogin, {
        body: { phone: 'invalid', password: 'short' }, headers: {
          Forwarded: [`for=192.0.2.${i + 1}`, 'for=203.0.113.1'],
          'X-Forwarded-For': [`192.0.2.${i + 1}`, '203.0.113.1'], 'X-Real-IP': `192.0.2.${i + 1}`,
        },
      })
      assert.equal(response.status, 422)
    }
    await limited(await app.request(), 900)
    assert.equal(app.calls.length, 0)
  })
  it('enforces registration threshold/recovery and leaves logout independent', async (t) => {
    let now = 0
    const app = await setup(t, { clock: () => now })
    for (let i = 0; i < 5; i++) assert.equal((await app.request(register, { body: registration })).status, 500)
    await limited(await app.request(register, { body: registration }), 3600)
    assert.equal(app.calls.length, 5)
    assert.equal((await app.request('/api/v1/auth/customer/logout', { body: {} })).status, 200)
    now = 3599999
    await limited(await app.request(register, { body: registration }), 1)
    now = 3600000
    assert.equal((await app.request(register, { body: registration })).status, 500)
  })
  it('preserves Origin/parser precedence and counts later media and validation failures', async (t) => {
    const app = await setup(t, { production: true })
    for (let i = 0; i < 12; i++) {
      assert.equal((await app.request(customerLogin, { headers: { Origin: 'https://evil.test' } })).status, 403)
      assert.equal((await app.request(customerLogin, { raw: '{' })).status, 400)
    }
    assert.equal((await app.request(customerLogin, { raw: JSON.stringify({ data: 'x'.repeat(66000) }) })).status, 413)
    for (let i = 0; i < 10; i++) assert.equal((await app.request(customerLogin, {
      body: { ...input, password: 'short' },
    })).status, 422)
    await limited(await app.request(), 900)
    // Unknown phone + non-JSON body consumes peer quota before the 415 rejection.
    for (let i = 0; i < 50; i++) assert.equal((await app.request(adminLogin, {
      headers: { 'Content-Type': 'text/plain' }, raw: 'body',
    })).status, 415)
    await limited(await app.request(adminLogin), 900)
    assert.equal(app.calls.length, 0)
  })
  it('uses configured production Origin, never forwarded host or protocol', async (t) => {
    const app = await setup(t, { production: true })
    for (const headers of [{ Origin: '' }, { Origin: 'null' }, { Origin: 'https://evil.test' },
      { Origin: 'https://store.test', 'Sec-Fetch-Site': 'cross-site' }]) {
      assert.equal((await app.request(adminLogin, { headers: { 'X-Forwarded-Host': 'store.test',
        'X-Forwarded-Proto': 'https', ...headers } })).status, 403)
    }
    assert.equal(app.calls.length, 0)
    assert.equal((await app.request(adminLogin, { headers: {
      'X-Forwarded-Host': 'evil.test', 'X-Forwarded-Proto': 'http',
    } })).status, 500)
  })
  it('admits exactly the remaining slots under concurrent HTTP bursts', async (t) => {
    const app = await setup(t)
    for (let i = 0; i < 8; i++) assert.equal((await app.request(customerLogin, { body: { ...input, password: 'short' } })).status, 422)
    const responses = await Promise.all(Array.from({ length: 12 }, () => app.request(customerLogin, {
      body: { ...input, password: 'short' },
    })))
    assert.equal(responses.filter((r) => r.status === 422).length, 2)
    assert.equal(responses.filter((r) => r.status === 429).length, 10)
    for (const r of responses.filter((r) => r.status === 429)) await limited(r, 900)
    assert.equal(app.calls.length, 0)
  })
  it('denies at key capacity, recovers at expiry, and fails clock/peer faults closed', async (t) => {
    let now = 0
    const app = await setup(t, { maxKeys: 2, clock: () => now })
    assert.equal((await app.request(customerLogin, { body: { ...input, password: 'short' } })).status, 422)
    await limited(await app.request(adminLogin), 900)
    assert.equal(app.calls.length, 0)
    now = 900000
    assert.equal((await app.request(adminLogin)).status, 500)
    now = NaN
    assert.equal((await app.request()).status, 500)
    assert.equal(app.calls.length, 1)
    const controls = createAuthAbuseControls()
    assert.throws(() => limitAuthRequests(controls, 'login', 'customer')({ socket: {}, body: input,
      headers: { 'x-forwarded-for': '192.0.2.1' } }, {}, () => assert.fail()), /Auth peer required/)
  })
  it('preserves successful auth and sessions, never resets quota on success, and denies before writes', async (t) => {
    let now = 0
    const app = await setup(t, { authenticated: true, clock: () => now })
    const login = await app.request()
    assert.equal(login.status, 200)
    assert.equal((await login.json()).data.customer.customerId, '2')
    const cookie = login.headers.get('set-cookie').split(';')[0]
    for (let i = 0; i < 9; i++) assert.equal((await app.request(customerLogin, { body: { ...input, password: 'short' } })).status, 422)
    const writes = app.writes.length
    await limited(await app.request(customerLogin, { headers: { Cookie: cookie } }), 900)
    assert.equal(app.writes.length, writes)
    assert.equal(app.sessions.size, 1)
    const account = await fetch(app.origin + '/api/v1/account', { headers: { Cookie: cookie } })
    assert.equal(account.status, 200)
    now = 900000
    const rotated = await app.request(customerLogin, { headers: { Cookie: cookie } })
    assert.equal(rotated.status, 200)
    assert.notEqual(rotated.headers.get('set-cookie').split(';')[0], cookie)
    assert.equal(app.sessions.size, 1)
    const admin = await app.request(adminLogin)
    assert.equal(admin.status, 200)
    assert.equal((await admin.json()).data.admin.adminId, '1')
    const created = await app.request(register, { body: { ...registration, phone: '01112345678' } })
    assert.equal(created.status, 201)
    assert.equal((await created.json()).data.customer.phone, '+201112345678')
    const missing = await app.request(customerLogin, { body: { ...input, phone: '01212345678' } })
    const wrong = await app.request(customerLogin, { body: { ...input, password: 'incorrect protected password' } })
    assert.equal(missing.status, 401); assert.equal(wrong.status, 401)
    assert.equal((await missing.json()).error.message, (await wrong.json()).error.message)
  })
  it('shares hash admission across all endpoints and keeps existing sessions/reads/logout independent', async (t) => {
    const app = await setup(t, { authenticated: true })
    const login = await app.request()
    const cookie = login.headers.get('set-cookie').split(';')[0]
    const before = app.writes.length
    const done = Promise.withResolvers()
    const holders = [runPasswordWork(() => done.promise), runPasswordWork(() => done.promise)]
    try {
      for (const [path, body] of [[customerLogin, input], [adminLogin, input], [register, registration]]) {
        await limited(await app.request(path, { body, headers: { Cookie: cookie } }), 1)
      }
      assert.equal(app.writes.length, before)
      assert.equal(app.sessions.size, 1)
      assert.equal((await fetch(app.origin + '/api/v1/account', { headers: { Cookie: cookie } })).status, 200)
      assert.equal((await app.request('/api/v1/auth/customer/logout', { body: {}, headers: { Cookie: cookie } })).status, 200)
      assert.equal(app.sessions.size, 0)
    } finally { done.resolve(); await Promise.all(holders) }
    assert.equal((await app.request()).status, 200)
    assert.doesNotMatch(JSON.stringify(app.logs), /synthetic protected|press-customer=|01012345678/)
  })
  it('retains password permits after real socket abort until underlying work settles', async (t) => {
    const entered = [Promise.withResolvers(), Promise.withResolvers()]
    const work = [Promise.withResolvers(), Promise.withResolvers()]
    const settled = [Promise.withResolvers(), Promise.withResolvers()]
    const router = Router()
    // Test-only deferred work uses the real process-wide password gate. No test route ships.
    router.post('/:index', async (req, res) => {
      const index = Number(req.params.index)
      try {
        await runPasswordWork(() => { entered[index].resolve(); return work[index].promise })
        if (!res.destroyed) res.end()
      } finally { settled[index].resolve() }
    })
    const app = await setup(t, { authenticated: true,
      extraManifests: [{ id: 'sec-held-work', path: '/sec-held-work', router }] })
    const clients = [0, 1].map((index) => {
      const request = httpRequest(`${app.origin}/api/v1/sec-held-work/${index}`, { method: 'POST' }, (res) => res.resume())
      request.on('error', () => {})
      request.end()
      return request
    })
    try {
      await Promise.all(entered.map((signal) => signal.promise))
      // ECONNRESET is expected when destroying an active request; wait for close, not an error-rejecting once().
      const closed = new Promise((resolve) => clients[0].once('close', resolve))
      clients[0].destroy()
      await closed
      await limited(await app.request(), 1)
      assert.equal(app.writes.length, 0)
      work[0].resolve()
      await settled[0].promise
      assert.equal((await app.request()).status, 200)
    } finally {
      for (const signal of work) signal.resolve()
      await Promise.all(settled.map((signal) => signal.promise))
      for (const client of clients) client.destroy()
    }
  })
})
