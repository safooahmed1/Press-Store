import { performance } from 'node:perf_hooks'
import { createSessionRepository, EXPIRED_SESSION_BATCH_SIZE } from '../../../platform/auth/session-repository.js'

export const SESSION_CLEANUP_LIMITS = Object.freeze({ batchSize: EXPIRED_SESSION_BATCH_SIZE,
  maxBatches: 20, maxDeleted: 10_000, admissionBudgetMs: 30_000 })

/** One fixed UTC cutoff; every DELETE is autocommitted on JOB-FND-001's lock connection. */
export async function cleanupExpiredSessions({ query, cutoff, monotonic = () => performance.now() }) {
  const at = typeof cutoff === 'string' ? new Date(cutoff) : new Date(NaN)
  if (typeof query !== 'function' || typeof monotonic !== 'function'
    || !Number.isFinite(at.getTime()) || at.getUTCFullYear() < 1000
    || at.getUTCFullYear() > 9999 || at.toISOString() !== cutoff) {
    throw new TypeError('Invalid expired-session cleanup context')
  }
  let previous = 0
  function elapsedClock() {
    const value = monotonic()
    if (!Number.isFinite(value) || value < previous) throw new Error('Invalid cleanup monotonic clock')
    previous = value
    return value
  }
  const started = elapsedClock()
  const repository = createSessionRepository({ query })
  let batches = 0
  let deleted = 0
  await query('SET SESSION innodb_lock_wait_timeout = 2')
  while (batches < SESSION_CLEANUP_LIMITS.maxBatches) {
    if (elapsedClock() - started >= SESSION_CLEANUP_LIMITS.admissionBudgetMs) {
      return { batches, deleted, limited: 1 }
    }
    const count = await repository.deleteExpired(at)
    batches++
    deleted += count
    if (count < SESSION_CLEANUP_LIMITS.batchSize) return { batches, deleted, limited: 0 }
  }
  return { batches, deleted, limited: 1 }
}
