import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { runFeatureJob } from './job-runner.js'
import { expireUnpaidCash } from '../features/orders/jobs/expire-unpaid-cash.js'
import { barrier, cleanupCutoff } from '../../../tests/helpers/session-cleanup-model.js'

function fixture(options = {}) {
  const calls = [], reports = []
  let destroyed = false
  const connection = {
    async execute(sql, values) {
      calls.push({ sql, values })
      if (destroyed) throw new Error('private closed connection')
      if (sql.startsWith('SELECT GET_LOCK')) return [[{ acquired: options.acquired === undefined ? 1 : options.acquired }], []]
      if (sql.startsWith('SELECT RELEASE_LOCK')) {
        if (options.releaseFails) throw new Error('private release')
        return [[{ released: 1 }], []]
      }
      if (options.execute) return [await options.execute(sql, values), []]
      return [[], []]
    },
    destroy() {
      calls.push({ sql: 'destroy' })
      if (options.destroyFails) throw new Error('private destroy/password')
      destroyed = true
    },
  }
  const job = { name: 'auth.cleanup-expired-sessions', run: options.run ?? (async () => ({ batches: 1, deleted: 0, limited: 0 })) }
  const config = { database: 'offline_fixture', queryTimeout: 5000 }
  const run = (extra = {}) => runFeatureJob({ config, job, connect: async () => connection,
    clock: () => new Date(cleanupCutoff), report: (record) => reports.push(record), ...extra })
  return { calls, reports, connection, run, job, get destroyed() { return destroyed } }
}

describe('SEC-03 foundation job lifecycle and ORD preservation', () => {
  it('executes on the lock-owning connection in UTC/autocommit and destroys it before reporting', async () => {
    const f = fixture({ run: async ({ query, cutoff }) => {
      assert.equal(cutoff, cleanupCutoff); await query('DELETE fixture'); return { batches: 1, deleted: 3, limited: 0 }
    } })
    const result = await f.run({ report(record) { assert.equal(f.destroyed, true); f.reports.push(record) } })
    assert.equal(result.status, 'completed'); assert.deepEqual(result.counts, { batches: 1, deleted: 3, limited: 0 })
    assert.deepEqual(f.calls.map((r) => r.sql), ["SET SESSION time_zone = '+00:00'", 'SET SESSION autocommit = 1',
      'SELECT GET_LOCK(?, 0) AS acquired', 'DELETE fixture', 'SELECT RELEASE_LOCK(?)', 'destroy'])
    assert.equal(f.calls[2].values[0], f.calls[4].values[0]); assert.equal(f.reports.length, 1)
  })
  for (const acquired of [0, '0', null]) {
    it(`does not run work when lock result is ${String(acquired)}`, async () => {
      let runs = 0
      const f = fixture({ acquired, run: async () => { runs++; return { deleted: 0 } } })
      const result = await f.run()
      assert.equal(result.status, acquired === null ? 'failed' : 'busy'); assert.equal(runs, 0)
      assert.equal(result.counts, undefined); assert.equal(f.destroyed, true)
    })
  }
  it('uses different locks for different job names/databases without revealing connection identity', async () => {
    const f = fixture(); await f.run()
    const a = f.calls.find((c) => c.sql.startsWith('SELECT GET_LOCK')).values[0]
    const g = fixture(); await g.run({ job: { ...g.job, name: 'orders.expire-unpaid-cash' } })
    const other = g.calls.find((c) => c.sql.startsWith('SELECT GET_LOCK')).values[0]
    assert.notEqual(a, other); assert.doesNotMatch(a, /offline_fixture|auth/)
  })
  it('contains a destroy exception after acknowledged success and emits safe failure without success counts', async () => {
    const f = fixture({ destroyFails: true }); const result = await f.run()
    assert.equal(result.status, 'failed'); assert.equal(result.errorCode, 'JOB_FAILED'); assert.equal(result.counts, undefined)
    assert.equal(f.reports.length, 1); assert.equal(f.destroyed, false)
    assert.doesNotMatch(JSON.stringify(result), /private|password|destroy/)
  })
  it('preserves safe failure reporting when both work and destruction fail', async () => {
    const f = fixture({ destroyFails: true, run() { throw new Error('private SQL credentials') } })
    const result = await f.run(); assert.equal(result.errorCode, 'JOB_FAILED'); assert.equal(f.reports.length, 1)
    assert.doesNotMatch(JSON.stringify(result), /private|SQL|credentials/)
  })
  it('falls back to destruction after release-lock failure without changing completed database work', async () => {
    const f = fixture({ releaseFails: true }); const result = await f.run()
    assert.equal(result.status, 'completed'); assert.equal(f.destroyed, true)
  })
  for (const asyncFailure of [false, true]) {
    it(`contains a ${asyncFailure ? 'rejecting' : 'throwing'} reporter`, async () => {
      const f = fixture()
      const result = await f.run({ report() { if (asyncFailure) return Promise.reject(new Error('private reporter')); throw new Error('private reporter') } })
      assert.equal(result.status, 'completed'); assert.equal(f.destroyed, true)
    })
  }
  it('records failed acquisition without echoing driver connection details', async () => {
    const f = fixture()
    const result = await f.run({ connect: async () => { throw new Error('private host password') } })
    assert.equal(result.status, 'failed'); assert.equal(f.reports.length, 1)
    assert.doesNotMatch(JSON.stringify(result), /private|password|host/)
  })
  it('times out an in-flight query, disposes the connection and tolerates delayed settlement without retry', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    const entered = barrier(), settle = barrier(); let attempts = 0
    const f = fixture({ execute: async (sql) => {
      if (sql === 'DELETE fixture') { attempts++; entered.resolve(); await settle.promise }
      return []
    }, run: async ({ query }) => { await query('DELETE fixture'); return { deleted: 1 } } })
    const work = f.run(); await entered.promise; t.mock.timers.tick(5001)
    const result = await work; assert.equal(result.status, 'failed'); assert.equal(result.counts, undefined)
    assert.equal(f.destroyed, true); assert.equal(attempts, 1)
    settle.resolve(); await Promise.resolve()
  })
  it('keeps existing ORD expiry SQL, counters and runner success behavior', async () => {
    const f = fixture({ execute: async (sql) => {
      if (sql.includes('SELECT order_id AS orderId')) return [{ orderId: '1', version: 1, expiresAt: '2026-11-26 12:00:00.000000' }]
      if (sql.includes('UPDATE orders SET')) { assert.match(sql, /payment_method = 'cash'/); assert.match(sql, /payment_status = 'unpaid'/); return { affectedRows: 1 } }
      return []
    }, run: expireUnpaidCash })
    const result = await f.run({ job: { name: 'orders.expire-unpaid-cash', run: expireUnpaidCash } })
    assert.equal(result.status, 'completed'); assert.deepEqual(result.counts, { scanned: 1, cancelled: 1, skipped: 0 })
    assert.equal(f.calls.some((c) => c.sql.includes('FROM sessions')), false)
  })
})
