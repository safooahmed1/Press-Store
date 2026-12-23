import { createHash } from 'node:crypto'

export const cleanupCutoff = '2026-11-27T12:00:00.000Z'
export const cutoffMicros = BigInt(Date.parse(cleanupCutoff)) * 1000n
export function barrier() { let resolve; const promise = new Promise((yes) => { resolve = yes }); return { promise, resolve } }

/** Database-free protocol/serialization model. It does not prove MySQL locking or DATETIME behavior. */
export function sessionCleanupModel({ beforeDelete } = {}) {
  let records = new Map(), sequence = 0, queue = Promise.resolve()
  const calls = []
  function atomic(work) { const result = queue.then(work); queue = result.catch(() => {}); return result }
  const micros = (date) => BigInt(date.getTime()) * 1000n
  const key = (hash) => hash.toString('hex')
  function execute(sql, values, target = records) {
    calls.push({ sql, values })
    if (sql.startsWith('SET SESSION')) return {}
    if (sql.includes('WHERE expires_at <= ?')) {
      if (!/DELETE FROM sessions WHERE expires_at <= \?\s+ORDER BY expires_at, session_id_hash LIMIT \?$/.test(sql)) throw new Error('Unexpected cleanup protocol')
      const [at, limit] = values
      const candidates = [...target.values()].filter((row) => row.expiresUs <= micros(at))
        .sort((a, b) => a.expiresUs < b.expiresUs ? -1 : a.expiresUs > b.expiresUs ? 1 : Buffer.compare(a.hash, b.hash)).slice(0, limit)
      for (const row of candidates) target.delete(key(row.hash))
      return { affectedRows: candidates.length }
    }
    if (sql.startsWith('DELETE FROM sessions WHERE session_id_hash')) {
      const [hash, scope] = values
      if (target.get(key(hash))?.actorType === scope) { target.delete(key(hash)); return { affectedRows: 1 } }
      return { affectedRows: 0 }
    }
    if (sql.startsWith('INSERT INTO sessions')) {
      const [hash, actorType, customerId, adminId, expiresAt, createdAt, lastSeenAt] = values
      target.set(key(hash), { hash, actorType, actorId: customerId ?? adminId, expiresUs: micros(expiresAt), createdAt, lastSeenAt })
      return { affectedRows: 1 }
    }
    if (sql.includes('UPDATE sessions SET last_seen_at')) {
      const [now, hash, scope] = values, row = target.get(key(hash))
      if (row?.actorType === scope && row.expiresUs > micros(now)) row.lastSeenAt = new Date(Math.max(row.lastSeenAt.getTime(), now.getTime()))
      return { affectedRows: 0 }
    }
    if (sql.includes('SELECT actor_type, customer_id, admin_id FROM sessions')) {
      const [hash, scope, now] = values, row = target.get(key(hash))
      return row?.actorType === scope && row.expiresUs > micros(now)
        ? [{ actor_type: scope, customer_id: scope === 'customer' ? row.actorId : null, admin_id: scope === 'admin' ? row.actorId : null }] : []
    }
    throw new Error('Unexpected offline SQL')
  }
  const database = {
    async query(sql, values = []) {
      if (sql.includes('WHERE expires_at <= ?')) await beforeDelete?.()
      return atomic(() => execute(sql, values))
    },
    transaction: (work) => atomic(async () => {
      const staged = new Map([...records].map(([id, row]) => [id, { ...row }]))
      const result = await work({ query: async (sql, values = []) => execute(sql, values, staged) })
      records = staged
      return result
    }),
  }
  function seed(expiresUs, actorType = 'customer', actorId = actorType === 'admin' ? '1' : '2') {
    const raw = Buffer.alloc(32); raw.writeUInt32BE(++sequence)
    const token = raw.toString('base64url'), hash = createHash('sha256').update(token).digest()
    const createdAt = new Date(Number(expiresUs / 1000n) - 86400000)
    records.set(key(hash), { hash, actorType, actorId, expiresUs, createdAt, lastSeenAt: createdAt })
    return { token, hash }
  }
  return { database, calls, seed, rows: () => [...records.values()], has: (hash) => records.has(key(hash)),
    extend: (hash, expiresUs) => atomic(() => { const row = records.get(key(hash)); if (row) row.expiresUs = expiresUs }) }
}
