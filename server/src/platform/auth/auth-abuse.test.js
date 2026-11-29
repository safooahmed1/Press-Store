import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { AuthRateLimitError, createAuthAbuseControls, createHashingLimiter, runPasswordWork } from './abuse-controls.js'
import { hashPassword, verifyPassword } from '../../features/auth/services/passwords.js'

const phone = '+201012345678'
const peerAddress = '192.0.2.1'
const attempt = (controls, extra = {}) => controls.login({ scope: 'customer', phone, peerAddress, ...extra })
function fixture(options = {}) {
  let now = 0
  return { controls: createAuthAbuseControls({ clock: () => now, ...options }), setTime(value) { now = value } }
}
function limited(work, seconds) {
  assert.throws(work, (error) => {
    assert.ok(error instanceof AuthRateLimitError)
    assert.equal(error.retryAfter, seconds)
    assert.doesNotMatch(JSON.stringify(error), /192\.0\.2|201012345678/)
    return true
  })
}

describe('SEC-01 atomic auth counters', () => {
  it('shares canonical identity across peers, separates scopes and recovers at exact expiry', () => {
    const f = fixture()
    for (let i = 0; i < 10; i++) attempt(f.controls, { peerAddress: `192.0.2.${i + 1}` })
    limited(() => attempt(f.controls), 900)
    attempt(f.controls, { scope: 'admin' })
    f.setTime(899000.1)
    limited(() => attempt(f.controls), 1)
    f.setTime(900000)
    attempt(f.controls)
  })
  it('shares login peer quota across scopes/phones and keeps registration independent', () => {
    const f = fixture()
    for (let i = 0; i < 60; i++) attempt(f.controls, { scope: i % 2 ? 'customer' : 'admin', phone: null })
    limited(() => attempt(f.controls), 900)
    for (let i = 0; i < 5; i++) f.controls.registration({ peerAddress })
    limited(() => f.controls.registration({ peerAddress }), 3600)
    f.setTime(900000)
    attempt(f.controls)
    limited(() => f.controls.registration({ peerAddress }), 2700)
    f.setTime(3600000)
    f.controls.registration({ peerAddress })
  })
  it('never extends windows on denial and takes the longest blocking expiry', () => {
    const f = fixture()
    for (let i = 0; i < 60; i++) attempt(f.controls, { phone: null })
    f.setTime(1000)
    for (let i = 0; i < 10; i++) attempt(f.controls, { peerAddress: '192.0.2.2' })
    limited(() => attempt(f.controls), 900)
    f.setTime(900000)
    limited(() => attempt(f.controls), 1)
    f.setTime(901000)
    attempt(f.controls)
  })
  it('does not partially charge a peer when an identity is exhausted', () => {
    const f = fixture()
    for (let i = 0; i < 10; i++) attempt(f.controls, { peerAddress: '192.0.2.2' })
    for (let i = 0; i < 70; i++) limited(() => attempt(f.controls), 900)
    for (let i = 0; i < 60; i++) attempt(f.controls, { phone: null })
    limited(() => attempt(f.controls, { phone: null }), 900)
  })
  it('does not partially charge an identity when the peer is exhausted', () => {
    const f = fixture()
    for (let i = 0; i < 60; i++) attempt(f.controls, { phone: null })
    limited(() => attempt(f.controls), 900)
    for (let i = 0; i < 10; i++) attempt(f.controls, { peerAddress: '192.0.2.2' })
    limited(() => attempt(f.controls, { peerAddress: '192.0.2.2' }), 900)
  })
  it('atomically admits exactly the remaining identity/peer/registration slots under a burst', async () => {
    for (const kind of ['identity', 'peer', 'registration']) {
      const f = fixture()
      const limit = { identity: 10, peer: 60, registration: 5 }[kind]
      const work = () => kind === 'registration' ? f.controls.registration({ peerAddress })
        : attempt(f.controls, { phone: kind === 'peer' ? null : phone })
      for (let i = 0; i < limit - 2; i++) work()
      const results = await Promise.allSettled(Array.from({ length: 20 }, () => Promise.resolve().then(work)))
      assert.equal(results.filter((r) => r.status === 'fulfilled').length, 2)
      assert.ok(results.filter((r) => r.status === 'rejected').every((r) => r.reason.code === 'RATE_LIMITED'))
    }
  })
  it('fails closed at capacity without charging surviving buckets or evicting them', () => {
    const f = fixture({ maxKeys: 2 })
    attempt(f.controls)
    for (let i = 0; i < 20; i++) limited(() => attempt(f.controls, { phone: '+201112345678' }), 900)
    for (let i = 1; i < 10; i++) attempt(f.controls)
    limited(() => attempt(f.controls), 900)
    f.setTime(900000)
    attempt(f.controls, { phone: '+201112345678' })
  })
  it('enforces the actual 10,000-live-entry ceiling and reclaims expired entries only', () => {
    const f = fixture()
    for (let i = 0; i < 10000; i++) f.controls.registration({ peerAddress: `10.0.${i >> 8}.${i & 255}` })
    limited(() => f.controls.registration({ peerAddress: '192.0.2.99' }), 3600)
    for (let i = 1; i < 5; i++) f.controls.registration({ peerAddress: '10.0.0.0' })
    limited(() => f.controls.registration({ peerAddress: '10.0.0.0' }), 3600)
    f.setTime(3600000)
    f.controls.registration({ peerAddress: '192.0.2.99' })
  })
  it('rejects invalid clocks, capacities, scopes, identities and socket peers', () => {
    for (const maxKeys of [0, 1, 10001, 2.5]) assert.throws(() => fixture({ maxKeys }), TypeError)
    const f = fixture()
    for (const peer of [undefined, '', 'forwarded-host', '192.0.2.1, 192.0.2.2']) {
      assert.throws(() => attempt(f.controls, { peerAddress: peer }), TypeError)
    }
    assert.throws(() => attempt(f.controls, { scope: 'root' }), TypeError)
    assert.throws(() => attempt(f.controls, { phone: '01012345678' }), TypeError)
    for (const now of [-1, NaN, Infinity]) {
      const invalid = fixture(); invalid.setTime(now)
      assert.throws(() => attempt(invalid.controls), /Invalid auth clock/)
    }
    f.setTime(10); attempt(f.controls); f.setTime(9)
    assert.throws(() => attempt(f.controls), /Invalid auth clock/)
    // Native IPv6 and IPv4-mapped socket addresses are also legitimate peers.
    attempt(fixture().controls, { peerAddress: '2001:db8::1' })
    attempt(fixture().controls, { peerAddress: '::ffff:192.0.2.1' })
  })
})

describe('SEC-01 password admission', () => {
  it('admits two operations, has zero queue, and releases after settlement on all paths', async () => {
    const run = createHashingLimiter()
    const a = Promise.withResolvers(), b = Promise.withResolvers()
    const first = run(() => a.promise), second = run(() => b.promise)
    let ran = false
    await assert.rejects(run(() => { ran = true }), { code: 'RATE_LIMITED', retryAfter: 1 })
    assert.equal(ran, false)
    // A caller abandoning the result does not release its permit.
    await assert.rejects(run(() => 'still occupied'), { code: 'RATE_LIMITED' })
    a.resolve('done'); assert.equal(await first, 'done')
    await assert.rejects(run(() => { throw new Error('synchronous failure') }), /synchronous failure/)
    assert.equal(await run(() => 'free'), 'free')
    const rejected = assert.rejects(second, /asynchronous failure/)
    b.reject(new Error('asynchronous failure')); await rejected
    assert.equal(await run(() => 'recovered'), 'recovered')
  })
  it('routes actual hashing and verification through the same process-wide gate', async () => {
    const password = 'synthetic protected password'
    const encoded = await hashPassword(password)
    const done = Promise.withResolvers()
    const holders = [runPasswordWork(() => done.promise), runPasswordWork(() => done.promise)]
    try {
      await assert.rejects(hashPassword(password), { code: 'RATE_LIMITED' })
      await assert.rejects(verifyPassword(password, encoded), { code: 'RATE_LIMITED' })
    } finally { done.resolve(); await Promise.all(holders) }
    assert.equal(await verifyPassword(password, encoded), true)
    assert.equal(await verifyPassword('incorrect protected password', encoded), false)
    assert.match(encoded, /^scrypt\$131072\$8\$1\$/)
  })
})
