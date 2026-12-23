import { createHmac, randomBytes } from 'node:crypto'
import { isIP } from 'node:net'
import { performance } from 'node:perf_hooks'
import { validateActorType } from './session-policy.js'

const LOGIN_WINDOW = 15 * 60 * 1000
const REGISTRATION_WINDOW = 60 * 60 * 1000

export class AuthRateLimitError extends Error {
  constructor(seconds) {
    super('Authentication requests are temporarily limited')
    this.name = 'AuthRateLimitError'
    this.code = 'RATE_LIMITED'
    this.retryAfter = Math.max(1, Math.ceil(seconds))
  }
}

/** AUTH-DEC-012: one bounded counter graph per application, shared by both login scopes. */
export function createAuthAbuseControls({ clock = () => performance.now(), maxKeys = 10000 } = {}) {
  if (typeof clock !== 'function' || !Number.isInteger(maxKeys) || maxKeys < 2 || maxKeys > 10000) {
    throw new TypeError('Invalid auth counter configuration')
  }
  const secret = randomBytes(32)
  const counters = new Map()
  let previousTime = 0
  let sweepAt = Infinity
  const key = (parts) => createHmac('sha256', secret).update(JSON.stringify(parts)).digest('hex')
  function peer(address) {
    if (typeof address !== 'string' || !isIP(address)) throw new TypeError('Auth peer required')
    return address
  }
  function consume(buckets) {
    const now = clock()
    if (!Number.isFinite(now) || now < previousTime) throw new Error('Invalid auth clock')
    previousTime = now
    const requested = buckets.map(([parts, limit, duration]) => ({ key: key(parts), limit, duration }))
    if (now >= sweepAt) {
      sweepAt = Infinity
      for (const [id, entry] of counters) {
        if (entry.expiresAt <= now) counters.delete(id)
        else sweepAt = Math.min(sweepAt, entry.expiresAt)
      }
    }
    let blockedUntil = 0
    let additions = 0
    for (const bucket of requested) {
      const entry = counters.get(bucket.key)
      if (entry && entry.expiresAt > now) {
        if (entry.count >= bucket.limit) blockedUntil = Math.max(blockedUntil, entry.expiresAt)
      } else additions++
    }
    if (blockedUntil) throw new AuthRateLimitError((blockedUntil - now) / 1000)
    if (counters.size + additions > maxKeys) {
      throw new AuthRateLimitError((sweepAt - now) / 1000)
    }
    // No await: reserve every bucket together or charge none, even for simultaneous requests.
    for (const bucket of requested) {
      const entry = counters.get(bucket.key)
      if (entry && entry.expiresAt > now) entry.count++
      else {
        const expiresAt = now + bucket.duration
        counters.set(bucket.key, { count: 1, expiresAt })
        sweepAt = Math.min(sweepAt, expiresAt)
      }
    }
  }
  return Object.freeze({
    login({ scope, phone, peerAddress }) {
      validateActorType(scope)
      if (phone !== null && (typeof phone !== 'string' || phone.length !== 13 || !/^\+201[0-9]{9}$/.test(phone))) {
        throw new TypeError('Canonical auth phone required')
      }
      const buckets = [[['login-peer', peer(peerAddress)], 60, LOGIN_WINDOW]]
      if (phone !== null) buckets.push([['login-phone', scope, phone], 10, LOGIN_WINDOW])
      consume(buckets)
    },
    registration({ peerAddress }) {
      consume([[['registration-peer', peer(peerAddress)], 5, REGISTRATION_WINDOW]])
    },
  })
}

/** Zero queue. A permit belongs to the underlying work until it settles, not to its caller's socket. */
export function createHashingLimiter() {
  let active = 0
  return async (work) => {
    if (active >= 2) throw new AuthRateLimitError(1)
    active++
    try { return await work() } finally { active-- }
  }
}

// Every password derivation in this process, including dummy verification, shares this budget.
export const runPasswordWork = createHashingLimiter()
