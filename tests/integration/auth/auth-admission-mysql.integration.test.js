import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { loadFeatureManifests } from '../../../server/src/app/feature-manifests.js'
import { localDatabaseTestsEnabled } from '../../../server/src/config/database-config.js'
import { createAuthAbuseControls, runPasswordWork } from '../../../server/src/platform/auth/abuse-controls.js'
import { createDatabase } from '../../../server/src/platform/db/database.js'
import { loadMigrations } from '../../../server/src/platform/db/migration-files.js'
import { runMigrations } from '../../../server/src/platform/db/migrate.js'
import { startDisposableMysql } from '../../../server/src/platform/db/testing/disposable-mysql.js'
import { bootstrapAdmin } from '../../../server/src/features/auth/services/bootstrap-admin.js'
import { startTestApp } from '../../helpers/http-server.js'

// Added for the separately authorized live gate. Not executed during SEC-01 offline verification.
describe('SEC-01 admission persistence on disposable MySQL', {
  skip: !localDatabaseTestsEnabled() && 'Requires separate approval and disposable MySQL opt-in',
}, () => {
  let fixture, database, app
  let clock = 0
  const password = 'synthetic protected password'
  const customer = { firstName: 'Synthetic', lastName: 'Admission', phone: '01012345678', password }
  const admin = { phone: '01112345678', password }
  const credentials = { phone: customer.phone, password }
  const post = (path, body, cookie) => fetch(app.origin + path, { method: 'POST',
    headers: { Origin: app.origin, 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body) })
  const cookieOf = (response) => response.headers.get('set-cookie')?.split(';')[0]
  async function counts() {
    const [{ total: customers }] = await database.query('SELECT COUNT(*) AS total FROM customers')
    const [{ total: sessions }] = await database.query('SELECT COUNT(*) AS total FROM sessions')
    return { customers: Number(customers), sessions: Number(sessions) }
  }
  before(async () => {
    fixture = await startDisposableMysql()
    database = createDatabase(fixture.config)
    // This future live suite uses only its own disposable schema, never application credentials.
    await runMigrations({ config: fixture.config, migrations: await loadMigrations() })
    await bootstrapAdmin({ database, input: admin })
    const manifests = await loadFeatureManifests(undefined, { database, config: { nodeEnv: 'test' },
      authAbuseControls: createAuthAbuseControls({ clock: () => clock }) })
    // Suite cleanup captures HTTP teardown without treating the suite hook as a test context.
    const cleanups = []
    app = await startTestApp({ after: (cleanup) => cleanups.push(cleanup) }, { manifests })
    app.stop = async () => { for (const cleanup of cleanups) await cleanup() }
    const registered = await post('/api/v1/auth/customer/register', customer)
    assert.equal(registered.status, 201)
    await registered.json()
  })
  after(async () => {
    try { await app?.stop() } finally {
      try { await database?.close() } finally { await fixture?.stop() }
    }
  })
  it('denies the eleventh normalized login without rotating or revoking the existing session', async () => {
    clock += 3600000
    const login = await post('/api/v1/auth/customer/login', credentials)
    assert.equal(login.status, 200)
    const cookie = cookieOf(login)
    for (let i = 0; i < 9; i++) {
      const response = await post('/api/v1/auth/customer/login', { phone: i % 2 ? '+201012345678' : customer.phone, password: 'short' })
      assert.equal(response.status, 422)
    }
    const before = await counts()
    const denied = await post('/api/v1/auth/customer/login', credentials, cookie)
    assert.equal(denied.status, 429)
    assert.equal(denied.headers.get('set-cookie'), null)
    assert.deepEqual(await counts(), before)
    const account = await fetch(app.origin + '/api/v1/account', { headers: { Cookie: cookie } })
    assert.equal(account.status, 200)
    assert.equal((await account.json()).data.customer.phone, '+201012345678')
    clock += 900000
    const recovered = await post('/api/v1/auth/customer/login', credentials, cookie)
    assert.equal(recovered.status, 200)
    assert.notEqual(cookieOf(recovered), cookie)
    assert.deepEqual(await counts(), before)
  })
  it('denies registration before identity/session writes and recovers after the hour boundary', async () => {
    clock += 3600000
    const newCustomer = { ...customer, phone: '01212345678' }
    for (let i = 0; i < 5; i++) assert.equal((await post('/api/v1/auth/customer/register', {
      ...newCustomer, firstName: '',
    })).status, 422)
    const before = await counts()
    const denied = await post('/api/v1/auth/customer/register', newCustomer)
    assert.equal(denied.status, 429)
    assert.equal(denied.headers.get('set-cookie'), null)
    assert.deepEqual(await counts(), before)
    clock += 3600000
    assert.equal((await post('/api/v1/auth/customer/register', newCustomer)).status, 201)
    assert.deepEqual(await counts(), { customers: before.customers + 1, sessions: before.sessions + 1 })
  })
  it('shares hash saturation across both logins/registration with no persistent side effects', async () => {
    clock += 3600000
    const before = await counts()
    const done = Promise.withResolvers()
    const holders = [runPasswordWork(() => done.promise), runPasswordWork(() => done.promise)]
    try {
      for (const [path, body] of [
        ['/api/v1/auth/customer/login', credentials], ['/api/v1/auth/admin/login', admin],
        ['/api/v1/auth/customer/register', { ...customer, phone: '01512345678' }],
      ]) {
        const denied = await post(path, body)
        assert.equal(denied.status, 429)
        assert.equal(denied.headers.get('retry-after'), '1')
        assert.equal(denied.headers.get('set-cookie'), null)
      }
      assert.deepEqual(await counts(), before)
    } finally { done.resolve(); await Promise.all(holders) }
    assert.equal((await post('/api/v1/auth/admin/login', admin)).status, 200)
    assert.deepEqual(await counts(), { ...before, sessions: before.sessions + 1 })
  })
})
