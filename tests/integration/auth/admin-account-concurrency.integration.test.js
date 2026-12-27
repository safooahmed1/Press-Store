import assert from 'node:assert/strict'
import { verifyPassword } from '../../../server/src/features/auth/services/passwords.js'
import { it } from 'node:test'
import { localDatabaseTestsEnabled } from '../../../server/src/config/database-config.js'
import { createDatabase } from '../../../server/src/platform/db/database.js'
import { loadMigrations } from '../../../server/src/platform/db/migration-files.js'
import { runMigrations } from '../../../server/src/platform/db/migrate.js'
import { startDisposableMysql } from '../../../server/src/platform/db/testing/disposable-mysql.js'
import { createAdminService } from '../../../server/src/features/auth/services/admins.js'
import { bootstrapAdmin } from '../../../server/src/features/auth/services/bootstrap-admin.js'

function barrier() {
  const entered = Promise.withResolvers()
  const released = Promise.withResolvers()
  return {
    entered: entered.promise,
    release: released.resolve,
    async pause() {
      entered.resolve()
      await released.promise
    },
  }
}

it('serializes admin account writes with login and rechecks sessions after locking', {
  skip: !localDatabaseTestsEnabled() && 'Requires explicit disposable MySQL opt-in',
  timeout: 60_000,
}, async (t) => {
  const mysql = await startDisposableMysql()
  const db = createDatabase(mysql.config)
  const independent = createDatabase(mysql.config)
  t.after(async () => {
    try { await Promise.all([db.close(), independent.close()]) } finally { await mysql.stop() }
  })
  await runMigrations({ config: mysql.config,
    migrations: (await loadMigrations()).filter(({ name }) => name.startsWith('auth_')) })
  const input = { phone: '+201012345678', password: 'synthetic admin password' }
  const newPhone = '+201112345678'
  const newPassword = 'synthetic new password'
  await bootstrapAdmin({ database: db, input })
  const service = await createAdminService({ database: independent })
  const allowedPhones = []
  const admit = (phone) => { allowedPhones.push(phone) }
  const login = async (credentials) => (await service.login(credentials)).session.token
  const updatePhone = (admin, token, currentPassword, phone) =>
    admin.changePhone('1', token, { currentPassword, newPhone: phone }, admit)
  const updatePassword = (admin, token, currentPassword, replacement) =>
    admin.changePassword('1', token, { currentPassword, newPassword: replacement }, admit)

  function wrapped(transform) {
    return { query: db.query, transaction: (work) => transform(work) }
  }

  const isAdminLock = (sql) => sql.includes('FROM admins') && sql.endsWith('FOR UPDATE')
  function atAdminLock(intercept) {
    return wrapped((work) => db.transaction((tx) => work({
      query(sql, values) {
        if (!isAdminLock(sql)) return tx.query(sql, values)
        return intercept(() => tx.query(sql, values))
      },
    })))
  }

  async function reached(gate, operation) {
    await Promise.race([
      gate.entered,
      operation.then(() => assert.fail('Operation finished before reaching the administrator lock')),
    ])
  }

  async function persisted(credentials, tokens) {
    const [row] = await independent.query('SELECT phone, password_hash FROM admins')
    assert.equal(row.phone, credentials.phone)
    assert.equal(await verifyPassword(credentials.password, row.password_hash), true)
    const sessions = await independent.query("SELECT session_id_hash FROM sessions WHERE actor_type = 'admin'")
    assert.deepEqual(sessions, [])
    for (const token of tokens) assert.equal(await service.findSession(token, 'admin'), null)
  }

  for (const field of ['phone', 'password']) {
    const replacement = field === 'phone' ? newPhone : newPassword
    const changed = { ...input, [field]: replacement }
    const update = field === 'phone' ? updatePhone : updatePassword

    await t.test(`${field} change commits before stale login`, async () => {
      const gate = barrier()
      const delayed = await createAdminService({ database: atAdminLock(async (query) => {
        await gate.pause()
        return query()
      }) })
      const token = await login(input)
      const stale = delayed.login(input)
      const denied = assert.rejects(stale, { code: 'INVALID_CREDENTIALS' })
      try {
        await reached(gate, stale)
        await update(service, token, input.password, replacement)
      } finally { gate.release() }
      await denied
      await persisted(changed, [token])
    })

    await t.test(`login commits before ${field} change`, async () => {
      const loginGate = barrier()
      const changeDispatched = Promise.withResolvers()
      const changeLockAcquired = Promise.withResolvers()
      const holding = await createAdminService({ database: atAdminLock(async (query) => {
        const row = await query()
        await loginGate.pause()
        return row
      }) })
      const competing = await createAdminService({ database: atAdminLock(async (query) => {
        const waiting = query()
        changeDispatched.resolve()
        const row = await waiting
        changeLockAcquired.resolve(row)
        return row
      }) })
      const token = await login(changed)
      const newLogin = holding.login(changed)
      let change
      try {
        await reached(loginGate, newLogin)
        change = update(competing, token, changed.password, input[field])
        await reached({ entered: changeDispatched.promise }, change)
        assert.equal(await Promise.race([changeLockAcquired.promise, Promise.resolve('waiting')]), 'waiting')
      } finally { loginGate.release() }
      const { session } = await newLogin
      await changeLockAcquired.promise
      await change
      await persisted(input, [token, session.token])
    })
  }

  await t.test('a phone changed away and back still invalidates an already verified login', async () => {
    const gate = barrier()
    const delayed = await createAdminService({ database: atAdminLock(async (query) => {
      await gate.pause()
      return query()
    }) })
    const read = async () => (await independent.query(`SELECT phone, password_hash,
      DATE_FORMAT(updated_at, '%Y-%m-%d %H:%i:%s.%f') AS revision FROM admins`))[0]
    const original = await read()
    const token = await login(input)
    const stale = delayed.login(input)
    const denied = assert.rejects(stale, { code: 'INVALID_CREDENTIALS' })
    let secondToken
    try {
      await reached(gate, stale)
      await updatePhone(service, token, input.password, newPhone)
      const away = await read()
      secondToken = await login({ ...input, phone: newPhone })
      await updatePhone(service, secondToken, input.password, input.phone)
      const restored = await read()
      assert.equal(restored.phone, original.phone)
      assert.equal(restored.password_hash, original.password_hash)
      assert.ok(original.revision < away.revision && away.revision < restored.revision)
    } finally { gate.release() }
    await denied
    await persisted(input, [token, secondToken])
  })

  await updatePhone(service, await login(input), input.password, newPhone)
  await updatePassword(service, await login({ ...input, phone: newPhone }), input.password, newPassword)

  await t.test('a competing change cannot overwrite the winning change', async () => {
    const gate = barrier()
    const delayed = await createAdminService({ database: wrapped(async (work) => {
      await gate.pause()
      return db.transaction(work)
    }) })
    const credentials = { phone: newPhone, password: newPassword }
    const loser = await login(credentials)
    const winner = await login(credentials)
    const pending = assert.rejects(updatePhone(delayed, loser, newPassword, '+201212345678'),
      { code: 'AUTH_REQUIRED' })
    try {
      await gate.entered
      await updatePassword(service, winner, newPassword, input.password)
    } finally { gate.release() }
    await pending
    assert.equal((await independent.query('SELECT phone FROM admins'))[0].phone, newPhone)
  })

  await t.test('expired or logged-out sessions cannot authorize an in-flight change', async () => {
    for (const expire of [false, true]) {
      const gate = barrier()
      const delayed = await createAdminService({ database: wrapped(async (work) => {
        await gate.pause()
        return db.transaction(work)
      }) })
      const token = await login({ ...input, phone: newPhone })
      const pending = assert.rejects(updatePhone(delayed, token, input.password, input.phone),
        { code: 'AUTH_REQUIRED' })
      try {
        await gate.entered
        if (expire) {
          await independent.query(`UPDATE sessions SET expires_at = created_at + INTERVAL 1 MICROSECOND
            WHERE actor_type = 'admin'`)
        } else await service.logout(token)
      } finally { gate.release() }
      await pending
    }
  })

  await t.test('a revoke failure rolls back the credential write', async () => {
    const failing = await createAdminService({ database: wrapped((work) => db.transaction((tx) => work({
      query(sql, values) {
        if (sql.includes('DELETE FROM sessions')) throw new Error('synthetic revocation failure')
        return tx.query(sql, values)
      },
    }))) })
    const token = await login({ ...input, phone: newPhone })
    await assert.rejects(updatePhone(failing, token, input.password, input.phone), /synthetic revocation failure/)
    assert.deepEqual(await service.account('1', token), { adminId: '1', phone: newPhone })
    assert.deepEqual(new Set(allowedPhones), new Set([input.phone, newPhone]))
  })
})
