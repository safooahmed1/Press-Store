import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createIdentityRepository } from './identities.js'

describe('auth identity repository boundary', () => {
  it('normalizes credential lookup and projects only permitted summary fields', async () => {
    const calls = []
    const repository = createIdentityRepository({ async query(sql, values) {
      calls.push({ sql, values })
      return [{ customer_id: '8', first_name: 'Amina', last_name: 'Ali', phone: '+201012345678',
        password_hash: 'synthetic-private-hash', session_id_hash: 'synthetic-private-session' }]
    } })
    const credentials = await repository.findCustomerCredentials('01012345678')
    assert.equal(credentials.passwordHash, 'synthetic-private-hash')
    assert.deepEqual(calls[0].values, ['+201012345678'])
    assert.doesNotMatch(calls[0].sql, /01012345678/)
    assert.deepEqual(await repository.readCustomerSummary('8'), {
      customerId: '8', firstName: 'Amina', lastName: 'Ali', phone: '+201012345678',
    })
    await assert.rejects(repository.findCustomerCredentials("' OR 1=1 --"), { code: 'VALIDATION_FAILED' })
    for (const id of ['8 OR 1=1', '0', '8\n', '18446744073709551616']) {
      await assert.rejects(repository.readCustomerSummary(id), TypeError)
    }
    assert.equal(calls.length, 2)
  })

  it('locks the administrator snapshot and parameterizes single-credential updates', async () => {
    const calls = []
    const repository = createIdentityRepository({ async query(sql, values) {
      calls.push({ sql, values })
      return sql.startsWith('SELECT') ? [{ admin_id: '1', phone: '+201012345678',
        password_hash: 'synthetic hash', credential_revision: '2026-01-01 00:00:00.000009' }]
        : { affectedRows: 1 }
    } })
    assert.deepEqual(await repository.readAdminCredentials('1', { lock: true }), {
      adminId: '1', phone: '+201012345678', passwordHash: 'synthetic hash',
      revision: '2026-01-01 00:00:00.000009',
    })
    await repository.changeAdminPhone('1', '+201112345678')
    await repository.changeAdminPassword('1', 'replacement hash')
    assert.match(calls[0].sql, /FOR UPDATE$/)
    assert.match(calls[1].sql, /SET phone = \?,/)
    assert.doesNotMatch(calls[1].sql, /password_hash/)
    assert.match(calls[2].sql, /SET password_hash = \?,/)
    assert.deepEqual(calls.map(({ values }) => values), [
      ['1'], ['+201112345678', '1'], ['replacement hash', '1'],
    ])
  })

  it('returns no actor on absence and propagates storage failure without substituting authentication', async () => {
    const absent = createIdentityRepository({ query: async () => [] })
    assert.equal(await absent.findCustomerCredentials('01012345678'), null)
    assert.equal(await absent.findAdminCredentials('+201012345678'), null)
    assert.equal(await absent.readCustomerSummary('1'), null)
    const error = new Error('synthetic database outage')
    const broken = createIdentityRepository({ query: async () => { throw error } })
    await assert.rejects(broken.findCustomerCredentials('01012345678'), error)
    await assert.rejects(broken.findAdminCredentials('01012345678'), error)
  })
})
