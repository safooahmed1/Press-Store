// Outcome metadata is private: never add driver causes or enumerable transport fields.
const outcomes = new WeakMap()
const priority = Object.freeze({ NOT_STARTED: 1, ROLLED_BACK: 2,
  ROLLBACK_UNCONFIRMED: 3, COMMIT_UNKNOWN: 4, COMMITTED: 5 })

/** Preserve dangerous outcomes when nested operations propagate the same error. */
export function recordTransactionOutcome(error, outcome) {
  if (!Object.hasOwn(priority, outcome)) throw new TypeError('Invalid transaction outcome')
  const failure = error !== null && ['object', 'function'].includes(typeof error)
    ? error : new Error('Transaction failed', { cause: error })
  if ((priority[outcomes.get(failure)] ?? 0) < priority[outcome]) outcomes.set(failure, outcome)
  return failure
}

/** Follow supported wrappers without exposing metadata or trusting error.code. */
export function transactionOutcome(error) {
  const pending = [error]
  const seen = new Set()
  let result
  while (pending.length) {
    const entry = pending.pop()
    if (entry === null || !['object', 'function'].includes(typeof entry) || seen.has(entry)) continue
    // Malformed/unbounded wrapper graphs must fail toward preservation.
    if (seen.size >= 256) return 'COMMIT_UNKNOWN'
    seen.add(entry)
    const outcome = outcomes.get(entry)
    if ((priority[outcome] ?? 0) > (priority[result] ?? 0)) result = outcome
    try {
      if (entry.cause) pending.push(entry.cause)
      if (entry instanceof AggregateError) {
        if (!Array.isArray(entry.errors) || entry.errors.length > 256) return 'COMMIT_UNKNOWN'
        pending.push(...entry.errors)
      }
    } catch { return 'COMMIT_UNKNOWN' }
  }
  return result
}

export function requiresImagePreservation(error) {
  return ['ROLLBACK_UNCONFIRMED', 'COMMIT_UNKNOWN', 'COMMITTED'].includes(transactionOutcome(error))
}
