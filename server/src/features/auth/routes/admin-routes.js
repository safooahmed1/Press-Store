import express from 'express'
import { HttpError, sendData } from '../../../platform/http/responses.js'
import { validateRequest } from '../../../platform/http/validation.js'
import { createAuthGuards } from '../../../platform/auth/guards.js'
import { adminPasswordInput, adminPhoneInput } from '../services/admin-account-input.js'
import { createSessionCookies } from '../../../platform/auth/session-cookies.js'
import { createAdminService, AdminAuthError } from '../services/admins.js'
import { customerInput } from '../services/customer-input.js'
import { mutationBoundary, requireJson } from './customer-routes.js'
import { createAuthAbuseControls } from '../../../platform/auth/abuse-controls.js'
import { limitAuthRequests, authAbuseErrors } from './abuse-boundary.js'

export async function createAdminRouter({ database, config, appOrigin,
  authAbuseControls = createAuthAbuseControls() } = {}) {
  if (!database || typeof database.query !== 'function' || typeof database.transaction !== 'function'
    || !['development', 'test', 'production'].includes(config?.nodeEnv)) throw new Error('Auth runtime context required')
  const production = config.nodeEnv === 'production'
  const mutations = mutationBoundary(production, appOrigin)
  const cookies = createSessionCookies({ production })
  const service = await createAdminService({ database })
  const router = express.Router()
  router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next() })
  const token = (req, scope = 'admin') => cookies.read(scope, req.get('cookie'))
  router.post('/login', mutations, limitAuthRequests(authAbuseControls, 'login', 'admin'),
    requireJson, validateRequest('body', customerInput(false)), async (req, res) => {
    const result = await service.login(req.validated.body, token(req))
    res.append('Set-Cookie', cookies.issue('admin', result.session))
    return sendData(res, { admin: result.admin })
  })
  router.post('/logout', mutations, async (req, res) => {
    await service.logout(token(req))
    res.append('Set-Cookie', cookies.clear('admin'))
    return sendData(res, {})
  })
  router.get('/session', async (req, res) => sendData(res, {
    admin: await service.current(token(req), token(req, 'customer')),
  }))
  const { requireAdmin } = createAuthGuards({
    sessions: { find: (token, scope) => service.findSession(token, scope, { touch: false }) }, cookies,
  })
  router.get('/account', requireAdmin, async (req, res) => sendData(res, {
    admin: await service.account(req.auth.actorId, token(req)),
  }))
  const change = (handler) => async (req, res) => {
    const admit = (phone) => authAbuseControls.login({
      scope: 'admin', phone, peerAddress: req.socket.remoteAddress,
    })
    await handler(req.auth.actorId, token(req), req.validated.body, admit)
    res.append('Set-Cookie', cookies.clear('admin'))
    return sendData(res, { reauthenticationRequired: true })
  }
  router.patch('/account/phone', mutations, requireAdmin, requireJson,
    validateRequest('body', adminPhoneInput), change(service.changePhone))
  router.patch('/account/password', mutations, requireAdmin, requireJson,
    validateRequest('body', adminPasswordInput), change(service.changePassword))
  router.use((error, req, res, next) => {
    if (!(error instanceof AdminAuthError)) return next(error)
    if (error.code === 'VALIDATION_FAILED') {
      return next(new HttpError(422, error.code, 'Request validation failed', {
        fieldErrors: { [error.field]: 'Enter a different credential.' },
      }))
    }
    const statuses = { INVALID_CREDENTIALS: 401, AUTH_REQUIRED: 401, FORBIDDEN: 403 }
    const messages = { INVALID_CREDENTIALS: 'Phone number or password is incorrect',
      AUTH_REQUIRED: 'Sign in required', FORBIDDEN: 'Admin session required' }
    next(new HttpError(statuses[error.code], error.code, messages[error.code]))
  })
  router.use(authAbuseErrors)
  return router
}
