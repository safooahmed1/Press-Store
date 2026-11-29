import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { describe, it } from 'node:test'
import { loadFeatureJobs } from '../../../server/src/jobs/job-registry.js'
import { runFeatureJob } from '../../../server/src/jobs/job-runner.js'
import { readDatabaseConfig } from '../../../server/src/config/database-config.js'
import { createSessionRepository } from '../../../server/src/platform/auth/session-repository.js'
import { createSessionService } from '../../../server/src/platform/auth/sessions.js'
import { cleanupCutoff, cutoffMicros, sessionCleanupModel, barrier } from '../../helpers/session-cleanup-model.js'

// Offline protocol composition only: no mysql2 connection factory, socket or database process.
async function fixture({ beforeDelete, failOnDelete = 0, loseAck = false } = {}) {
  const model = sessionCleanupModel({ beforeDelete }), jobs = await loadFeatureJobs()
  const config = readDatabaseConfig({ NODE_ENV: 'test', MYSQL_HOST: 'offline.invalid', MYSQL_PORT: '3306',
    MYSQL_DATABASE: 'offline_sessions', MYSQL_USER: 'synthetic', MYSQL_PASSWORD: 'synthetic-not-live', MYSQL_QUERY_TIMEOUT_MS: '5000' })
  const calls = [], reports = [], connections = []
  let lockOwner, serial = 0, attempts = 0
  async function connect(options) {
    assert.equal(options.host, 'offline.invalid'); assert.equal(options.database, 'offline_sessions')
    const id = ++serial
    let closed = false, autocommit = false
    const connection = { id,
      async execute(sql, values) {
        calls.push({ connectionId: id, sql, values })
        if (closed) throw new Error('private disconnected driver')
        if (sql === 'SET SESSION autocommit = 1') { autocommit = true; return [[], []] }
        if (sql.startsWith('SELECT GET_LOCK')) {
          if (lockOwner) return [[{ acquired: 0 }], []]
          lockOwner = id; return [[{ acquired: 1 }], []]
        }
        if (sql.startsWith('SELECT RELEASE_LOCK')) { if (lockOwner === id) lockOwner = undefined; return [[{ released: 1 }], []] }
        if (sql.startsWith('DELETE')) {
          assert.equal(lockOwner, id); assert.equal(autocommit, true)
          const current = ++attempts
          if (current === failOnDelete && !loseAck) throw new Error('private batch failure SQL/password')
          const result = await model.database.query(sql, values)
          if (current === failOnDelete && loseAck) throw new Error('private lost DELETE acknowledgement')
          return [result, []]
        }
        return [await model.database.query(sql, values), []]
      },
      destroy() { closed = true; if (lockOwner === id) lockOwner = undefined },
      get closed() { return closed },
    }
    connections.push(connection); return connection
  }
  const run = () => runFeatureJob({ config, job: jobs.get('auth.cleanup-expired-sessions'), connect,
    clock: () => new Date(cleanupCutoff), report: (record) => reports.push(record) })
  return { model, jobs, calls, reports, connections, config, run, attempts: () => attempts }
}

describe('SEC-03 database-free job registry/runner/AUTH composition', () => {
  it('discovers both jobs and applies the explicit five-second job-process profile', async () => {
    const f = await fixture()
    assert.ok(f.jobs.has('auth.cleanup-expired-sessions')); assert.ok(f.jobs.has('orders.expire-unpaid-cash'))
    assert.equal(f.config.queryTimeout, 5000)
    assert.equal(Object.isFrozen(f.jobs.get('auth.cleanup-expired-sessions')), true)
    const result = await f.run()
    assert.equal(result.status, 'completed'); assert.deepEqual(result.counts, { batches: 1, deleted: 0, limited: 0 })
    assert.ok(f.connections.every((c) => c.closed)); assert.equal(new Set(f.calls.map((c) => c.connectionId)).size, 1)
  })
  it('cleans both expired scopes while existing active sessions still authenticate without renewal', async () => {
    const f = await fixture(), service = createSessionService({ repository: createSessionRepository(f.model.database), clock: () => new Date(cleanupCutoff) })
    const customer = await service.create({ actorType: 'customer', actorId: '2' }), admin = await service.create({ actorType: 'admin', actorId: '1' })
    f.model.seed(cutoffMicros, 'customer'); f.model.seed(cutoffMicros - 1n, 'admin')
    const expiry = f.model.rows().filter((r) => r.expiresUs > cutoffMicros).map((r) => String(r.expiresUs)).sort()
    assert.ok(await service.find(customer.token, 'customer'))
    assert.equal(f.model.calls.some((c) => c.sql.startsWith('DELETE')), false)
    assert.equal((await f.run()).counts.deleted, 2)
    assert.ok(await service.find(customer.token, 'customer')); assert.ok(await service.find(admin.token, 'admin'))
    assert.deepEqual(f.model.rows().map((r) => String(r.expiresUs)).sort(), expiry)
    assert.equal(await service.find(customer.token, 'admin'), null)
    assert.doesNotMatch(JSON.stringify(f.reports), /synthetic-not-live|offline.invalid|session_id_hash|customer_id|SQL|password/)
  })
  it('returns busy for an overlapping invocation without borrowing another execution connection for deletion', async () => {
    const entered = barrier(), release = barrier()
    const f = await fixture({ beforeDelete: async () => { entered.resolve(); await release.promise } })
    f.model.seed(cutoffMicros)
    const first = f.run(); await entered.promise
    const second = await f.run(); assert.equal(second.status, 'busy'); assert.equal(second.counts, undefined)
    assert.equal(f.attempts(), 1); release.resolve()
    assert.equal((await first).counts.deleted, 1); assert.ok(f.connections.every((c) => c.closed))
    assert.equal((await f.run()).status, 'completed')
  })
  for (const loseAck of [false, true]) {
    it(`reports failure without false zero counts after ${loseAck ? 'durable modeled deletion with lost ACK' : 'later-batch failure'}`, async () => {
      const f = await fixture({ failOnDelete: 2, loseAck })
      for (let i = 0; i < 700; i++) f.model.seed(cutoffMicros)
      const failed = await f.run()
      assert.equal(failed.status, 'failed'); assert.equal(failed.errorCode, 'JOB_FAILED'); assert.equal(failed.counts, undefined)
      assert.equal(f.attempts(), 2); assert.equal(f.model.rows().length, loseAck ? 0 : 200)
      assert.ok(f.connections.every((c) => c.closed))
      assert.equal((await f.run()).status, 'completed'); assert.equal(f.model.rows().length, 0)
      assert.doesNotMatch(JSON.stringify(f.reports), /private|SQL|password|acknowledgement/)
    })
  }
  for (const args of [['unknown.job'], ['auth.cleanup-expired-sessions', 'extra']]) {
    it(`CLI rejects ${args.join(' ')} before database configuration or connection`, () => {
      const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('MYSQL_') && !key.startsWith('DATABASE_')))
      const result = spawnSync(process.execPath, ['server/src/jobs/run-job.js', ...args], { encoding: 'utf8', env, timeout: 5000 })
      assert.equal(result.status, 1); assert.equal(result.error, undefined)
      assert.deepEqual(JSON.parse(result.stderr.trim()), { event: 'job.invocation.failed', errorCode: 'JOB_CONFIGURATION_INVALID' })
      assert.equal(result.stdout, '')
    })
  }
})
