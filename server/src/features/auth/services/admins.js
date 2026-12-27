import { randomBytes } from 'node:crypto'
import { createIdentityRepository } from '../repositories/identities.js'
import { hashPassword, verifyPassword } from './passwords.js'
import { createSessionRepository } from '../../../platform/auth/session-repository.js'
import { createSessionService } from '../../../platform/auth/sessions.js'

export class AdminAuthError extends Error {
  constructor(code, field) {
    super(code)
    this.name = 'AdminAuthError'
    this.code = code
    this.field = field
  }
}

function sameCredentials(current, verified) {
  return current?.adminId === verified.adminId && current.phone === verified.phone
    && current.passwordHash === verified.passwordHash && current.revision === verified.revision
}

export async function createAdminService({ database, clock = () => new Date() }) {
  const identities = createIdentityRepository(database)
  const sessions = createSessionService({ repository: createSessionRepository(database), clock })
  const dummyHash = await hashPassword(randomBytes(32).toString('base64url'))
  function withAdminLock(adminId, work) {
    return database.transaction(async (tx) => {
      const admins = createIdentityRepository(tx)
      const credentials = await admins.readAdminCredentials(adminId, { lock: true })
      // Session work joins the AUTH transaction, as in customer registration.
      const repository = createSessionRepository({ query: tx.query, transaction: (run) => run(tx) })
      const joined = createSessionService({ repository, clock })
      return work({ admins, credentials, repository, joined })
    })
  }

  async function requireActiveSession(joined, token, adminId) {
    if (!await joined.lockActiveAdminSession(token, adminId)) throw new AdminAuthError('AUTH_REQUIRED')
  }

  async function changeCredential({ adminId, token, currentPassword, admit, prepare }) {
    const verified = await identities.readAdminCredentials(adminId)
    if (!verified) throw new AdminAuthError('AUTH_REQUIRED')
    admit(verified.phone)
    if (!await verifyPassword(currentPassword, verified.passwordHash)) {
      throw new AdminAuthError('INVALID_CREDENTIALS')
    }
    const update = await prepare(verified)
    await withAdminLock(adminId, async ({ admins, credentials, repository, joined }) => {
      await requireActiveSession(joined, token, adminId)
      if (!sameCredentials(credentials, verified)) throw new AdminAuthError('INVALID_CREDENTIALS')
      await update(admins)
      await repository.revokeAdminSessions(adminId)
    })
  }

  return Object.freeze({
    findSession: sessions.find,
    async login(input, previousToken) {
      const verified = await identities.findAdminCredentials(input.phone)
      const matches = await verifyPassword(input.password, verified?.passwordHash ?? dummyHash)
      if (!verified || !matches) throw new AdminAuthError('INVALID_CREDENTIALS')
      const admin = { adminId: verified.adminId }
      const session = await withAdminLock(admin.adminId, async ({ credentials, joined }) => {
        if (!sameCredentials(credentials, verified)) throw new AdminAuthError('INVALID_CREDENTIALS')
        return joined.create({ actorType: 'admin', actorId: admin.adminId, previousToken })
      })
      return { admin, session }
    },
    async account(adminId, token) {
      return withAdminLock(adminId, async ({ credentials, joined }) => {
        await requireActiveSession(joined, token, adminId)
        return { adminId, phone: credentials.phone }
      })
    },
    async changePhone(adminId, token, { currentPassword, newPhone }, admit) {
      await changeCredential({ adminId, token, currentPassword, admit,
        prepare: (verified) => {
          if (newPhone === verified.phone) throw new AdminAuthError('VALIDATION_FAILED', 'newPhone')
          return (admins) => admins.changeAdminPhone(adminId, newPhone)
        } })
    },
    async changePassword(adminId, token, { currentPassword, newPassword }, admit) {
      await changeCredential({ adminId, token, currentPassword, admit, prepare: async () => {
        if (newPassword === currentPassword) throw new AdminAuthError('VALIDATION_FAILED', 'newPassword')
        const passwordHash = await hashPassword(newPassword)
        return (admins) => admins.changeAdminPassword(adminId, passwordHash)
      } })
    },
    async current(adminToken, customerToken) {
      const actor = await sessions.find(adminToken, 'admin')
      if (actor) return { adminId: actor.actorId }
      if (await sessions.find(customerToken, 'customer')) throw new AdminAuthError('FORBIDDEN')
      throw new AdminAuthError('AUTH_REQUIRED')
    },
    async logout(token) { await sessions.revoke(token, 'admin') },
  })
}
