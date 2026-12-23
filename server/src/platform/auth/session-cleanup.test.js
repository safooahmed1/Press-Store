import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createSessionRepository } from './session-repository.js'
import { createSessionService } from './sessions.js'
import { cleanupExpiredSessions } from '../../features/auth/jobs/cleanup-expired-sessions.js'
import { cleanupCutoff, cutoffMicros, sessionCleanupModel, barrier } from '../../../../tests/helpers/session-cleanup-model.js'

const at = () => new Date(cleanupCutoff)
const run = (model) => cleanupExpiredSessions({ query: model.database.query, cutoff: cleanupCutoff, monotonic: () => 0 })
const sessions = (model) => createSessionService({ repository: createSessionRepository(model.database), clock: at })

describe('SEC-03 AUTH repository and offline session lifecycle interleavings', () => {
  it('uses the borrowed query only, with bounded expiry predicate, stable ordering and prepared values', async () => {
    const calls = [], cutoff = at()
    const repo = createSessionRepository({ async query(sql, values) { calls.push({ sql, values }); return { affectedRows: 7 } }, transaction() { assert.fail('Must not open a transaction') } })
    assert.equal(await repo.deleteExpired(cutoff, 9), 7)
    assert.equal(calls.length, 1)
    assert.match(calls[0].sql, /^DELETE FROM sessions WHERE expires_at <= \?\s+ORDER BY expires_at, session_id_hash LIMIT \?$/)
    assert.deepEqual(calls[0].values, [cutoff, 9])
    assert.doesNotMatch(calls[0].sql, /actor_type|customer_id|admin_id|OFFSET|START TRANSACTION/)
  })

  for (const limit of [0, -1, 501, 10000, 1.5, '500', NaN, Infinity]) {
    it(`rejects invalid batch limit ${String(limit)} before SQL`, async () => {
      const repo = createSessionRepository({ query() { assert.fail('SQL called') } })
      await assert.rejects(repo.deleteExpired(at(), limit), TypeError)
    })
  }
  for (const cutoff of [null, cleanupCutoff, {}, new Date(NaN), new Date('0999-01-01T00:00:00Z'), new Date('+010000-01-01T00:00:00Z')]) {
    it(`rejects invalid repository cutoff ${String(cutoff)} before SQL`, async () => {
      const repo = createSessionRepository({ query() { assert.fail('SQL called') } })
      await assert.rejects(repo.deleteExpired(cutoff), TypeError)
    })
  }
  for (const affectedRows of [-1, 501, 0.5, '1', undefined, NaN, Infinity]) {
    it(`rejects invalid acknowledged counter ${String(affectedRows)}`, async () => {
      await assert.rejects(createSessionRepository({ query: async () => ({ affectedRows }) }).deleteExpired(at()), /count/)
    })
  }

  it('preserves both active scopes, absolute expiry, other customers and idempotent scoped logout', async () => {
    const model = sessionCleanupModel(), service = sessions(model)
    model.seed(cutoffMicros - 1n, 'customer'); model.seed(cutoffMicros, 'admin')
    const customer = await service.create({ actorType: 'customer', actorId: '2' })
    const other = await service.create({ actorType: 'customer', actorId: '3' })
    const admin = await service.create({ actorType: 'admin', actorId: '1' })
    const expiries = model.rows().filter((r) => r.expiresUs > cutoffMicros).map((r) => String(r.expiresUs)).sort()
    assert.equal((await run(model)).deleted, 2)
    assert.deepEqual(await service.find(customer.token, 'customer'), { actorType: 'customer', actorId: '2' })
    assert.deepEqual(await service.find(admin.token, 'admin'), { actorType: 'admin', actorId: '1' })
    assert.equal(await service.find(customer.token, 'admin'), null)
    assert.equal(await service.find(admin.token, 'customer'), null)
    assert.deepEqual(model.rows().map((r) => String(r.expiresUs)).sort(), expiries)
    await service.revoke(admin.token, 'customer'); assert.ok(await service.find(admin.token, 'admin'))
    await service.revoke(customer.token, 'customer'); await service.revoke(customer.token, 'customer')
    assert.equal(await service.find(customer.token, 'customer'), null)
    assert.ok(await service.find(other.token, 'customer'))
  })

  for (const action of ['create', 'rotate', 'logout', 'extend']) {
    it(`preserves lifecycle behavior when ${action} precedes a waiting cleanup in the offline serialization model`, async () => {
      const entered = barrier(), release = barrier()
      const model = sessionCleanupModel({ beforeDelete: async () => { entered.resolve(); await release.promise } })
      const service = sessions(model), old = model.seed(cutoffMicros, 'customer')
      const unaffected = await service.create({ actorType: 'admin', actorId: '1' })
      const pending = run(model)
      await entered.promise
      let next
      if (action === 'create') next = await service.create({ actorType: 'customer', actorId: '2' })
      if (action === 'rotate') next = await service.create({ actorType: 'customer', actorId: '2', previousToken: old.token })
      if (action === 'logout') await service.revoke(old.token, 'customer')
      if (action === 'extend') await model.extend(old.hash, cutoffMicros + 1000n)
      release.resolve(); await pending
      assert.ok(await service.find(unaffected.token, 'admin'))
      if (next) assert.ok(await service.find(next.token, 'customer'))
      assert.equal(Boolean(await service.find(old.token, 'customer')), action === 'extend')
    })
  }

  it('allows rotation and repeated logout after cleanup already removed the old token', async () => {
    const model = sessionCleanupModel(), service = sessions(model), old = model.seed(cutoffMicros)
    await run(model)
    const next = await service.create({ actorType: 'customer', actorId: '2', previousToken: old.token })
    await service.revoke(old.token, 'customer'); await service.revoke(old.token, 'customer')
    assert.ok(await service.find(next.token, 'customer'))
    assert.equal(await service.find(old.token, 'customer'), null)
  })
})
