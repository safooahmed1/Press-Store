import { AuthRateLimitError } from '../../../platform/auth/abuse-controls.js'
import { HttpError } from '../../../platform/http/responses.js'
import { normalizePhone } from '../services/auth-validation.js'

export function limitAuthRequests(controls, action, scope) {
  return (req, res, next) => {
    // Only the TCP peer is authoritative. Forwarded headers never select an admission key.
    const peerAddress = req.socket.remoteAddress
    if (action === 'register') controls.registration({ peerAddress })
    else {
      let phone = null
      try { phone = normalizePhone(req.body?.phone) } catch { /* invalid phones still consume peer quota */ }
      controls.login({ scope, phone, peerAddress })
    }
    next()
  }
}

export function authAbuseErrors(error, req, res, next) {
  if (!(error instanceof AuthRateLimitError)) return next(error)
  res.set('Retry-After', String(error.retryAfter))
  next(new HttpError(429, 'RATE_LIMITED', 'Too many authentication requests. Try again later.'))
}
