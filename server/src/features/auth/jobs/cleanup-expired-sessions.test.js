import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { cleanupExpiredSessions, SESSION_CLEANUP_LIMITS } from './cleanup-expired-sessions.js'
import { cleanupCutoff, cutoffMicros, sessionCleanupModel } from '../../../../../tests/helpers/session-cleanup-model.js'

const execute = (model, extra = {}) => cleanupExpiredSessions({ query: model.database.query, cutoff: cleanupCutoff, monotonic: () => 0, ...extra })

describe('SEC-03 bounded expired-session job', () => {
  for (const count of [0, 1, 499, 500, 501, 10000, 10001]) {
    it(`deletes at most the approved bound from ${count} expired rows`, async () => {
      const model = sessionCleanupModel()
      for (let i = 0; i < count; i++) model.seed(cutoffMicros - BigInt(i % 3), i % 2 ? 'admin' : 'customer')
      const active = model.seed(cutoffMicros + 1n)
      const result = await execute(model)
      assert.deepEqual(result, { batches: count >= 10000 ? 20 : Math.floor(count / 500) + 1,
        deleted: Math.min(count, 10000), limited: count >= 10000 ? 1 : 0 })
      assert.equal(model.has(active.hash), true)
      assert.equal(model.rows().length, Math.max(0, count - 10000) + 1)
      const deletes = model.calls.filter((call) => call.sql.startsWith('DELETE'))
      assert.equal(deletes.length, result.batches)
      for (const call of deletes) {
        assert.equal(call.values[0].toISOString(), cleanupCutoff)
        assert.equal(call.values[0], deletes[0].values[0])
        assert.equal(call.values[1], 500)
      }
      assert.equal(model.calls[0].sql, 'SET SESSION innodb_lock_wait_timeout = 2')
    })
  }

  it('uses the same equality cutoff for customer/admin and preserves modeled +1 microsecond rows', async () => {
    const model = sessionCleanupModel()
    for (const scope of ['customer', 'admin']) for (const delta of [-1n, 0n, 1n]) model.seed(cutoffMicros + delta, scope)
    assert.deepEqual(await execute(model), { batches: 1, deleted: 4, limited: 0 })
    assert.equal(model.rows().length, 2)
    assert.ok(model.rows().every((row) => row.expiresUs === cutoffMicros + 1n))
  })

  it('is safe to rerun after the maximum row budget', async () => {
    const model = sessionCleanupModel()
    for (let i = 0; i < 10001; i++) model.seed(cutoffMicros)
    assert.equal((await execute(model)).limited, 1)
    assert.deepEqual(await execute(model), { batches: 1, deleted: 1, limited: 0 })
    assert.deepEqual(await execute(model), { batches: 1, deleted: 0, limited: 0 })
  })

  for (const cutoff of [null, new Date(cleanupCutoff), '', '2026-11-27', '2026-11-27T12:00:00Z',
    '2026-02-31T12:00:00.000Z', '0999-11-27T12:00:00.000Z', '+010000-01-01T00:00:00.000Z', 'invalid']) {
    it(`rejects invalid/noncanonical cutoff ${String(cutoff)} before SQL`, async () => {
      let calls = 0
      await assert.rejects(cleanupExpiredSessions({ query: async () => { calls++ }, cutoff }), TypeError)
      assert.equal(calls, 0)
    })
  }

  it('does not admit a batch when setup exhausted the time budget', async () => {
    const times = [0, 30000], statements = []
    const result = await cleanupExpiredSessions({ cutoff: cleanupCutoff, monotonic: () => times.shift(), query: async (sql) => { statements.push(sql) } })
    assert.deepEqual(result, { batches: 0, deleted: 0, limited: 1 })
    assert.equal(statements.length, 1)
  })

  it('stops exactly at budget equality after one acknowledged full batch', async () => {
    const times = [0, 0, 30000], model = sessionCleanupModel()
    for (let i = 0; i < 1000; i++) model.seed(cutoffMicros)
    assert.deepEqual(await execute(model, { monotonic: () => times.shift() }), { batches: 1, deleted: 500, limited: 1 })
    assert.equal(model.rows().length, 500)
  })

  for (const values of [[NaN], [Infinity], [-1], ['0'], [2, 1], [0, NaN], [0, Infinity]]) {
    it(`fails without admitting unsafe work for clock readings ${values.map(String)}`, async () => {
      const times = [...values], statements = []
      await assert.rejects(cleanupExpiredSessions({ cutoff: cleanupCutoff, monotonic: () => times.shift(), query: async (sql) => { statements.push(sql) } }), /clock/)
      assert.equal(statements.some((sql) => sql.startsWith('DELETE')), false)
    })
  }

  it('propagates a thrown monotonic clock without issuing SQL', async () => {
    const primary = new Error('clock failed')
    await assert.rejects(cleanupExpiredSessions({ cutoff: cleanupCutoff, query() { assert.fail('SQL called') }, monotonic() { throw primary } }), (error) => error === primary)
  })

  for (const code of ['ER_LOCK_WAIT_TIMEOUT', 'ER_LOCK_DEADLOCK', 'DB_TIMEOUT', 'ECONNRESET']) {
    it(`does not retry ${code} after earlier committed progress`, async () => {
      const primary = Object.assign(new Error('synthetic private driver'), { code }), model = sessionCleanupModel()
      for (let i = 0; i < 600; i++) model.seed(cutoffMicros)
      let attempts = 0
      const query = async (sql, values) => {
        if (sql.startsWith('DELETE') && ++attempts === 2) throw primary
        return model.database.query(sql, values)
      }
      await assert.rejects(cleanupExpiredSessions({ query, cutoff: cleanupCutoff, monotonic: () => 0 }), (error) => error === primary)
      assert.equal(attempts, 2); assert.equal(model.rows().length, 100)
      assert.equal((await execute(model)).deleted, 100)
    })
  }

  it('treats a durable DELETE followed by missing acknowledgement as failure and reruns safely', async () => {
    const model = sessionCleanupModel(); model.seed(cutoffMicros)
    let attempts = 0
    await assert.rejects(cleanupExpiredSessions({ cutoff: cleanupCutoff, monotonic: () => 0, query: async (sql, values) => {
      const result = await model.database.query(sql, values)
      if (sql.startsWith('DELETE')) { attempts++; throw new Error('lost acknowledgement') }
      return result
    } }), /lost acknowledgement/)
    assert.equal(attempts, 1); assert.equal(model.rows().length, 0)
    assert.deepEqual(await execute(model), { batches: 1, deleted: 0, limited: 0 })
  })

  it('keeps the approved maximum internally consistent', () => {
    assert.equal(SESSION_CLEANUP_LIMITS.batchSize * SESSION_CLEANUP_LIMITS.maxBatches, SESSION_CLEANUP_LIMITS.maxDeleted)
    assert.equal(Object.isFrozen(SESSION_CLEANUP_LIMITS), true)
  })
})
