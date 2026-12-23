import assert from 'node:assert/strict'
import { test } from 'node:test'
import { meetsPasswordPolicy } from './password-policy.js'
import { createAuthFixtureApi, fixturePassword } from '../tests/fixtures/auth-fixtures.js'

test('AUTH-004 password policy counts well-formed Unicode code points at both inclusive bounds', () => {
  for (const length of [14, 15, 128, 129]) {
    for (const character of ['a', 'ش', '😀']) {
      assert.equal(meetsPasswordPolicy(character.repeat(length)), length === 15 || length === 128)
    }
  }
  assert.equal(meetsPasswordPolicy('e\u0301'.repeat(7) + ' '), true)
  assert.equal(meetsPasswordPolicy(' '.repeat(15)), true)
  for (const invalid of [undefined, null, 15, [], 'a'.repeat(15) + '\uD800', '\uDC00' + 'a'.repeat(15)]) {
    assert.equal(meetsPasswordPolicy(invalid), false)
  }
})

test('AUTH-004 fixtures use the validation envelope and return only contract account fields', async () => {
  const api = createAuthFixtureApi()
  const input = { firstName: 'Amina', lastName: 'Ali', phone: '+201012345678', password: '😀'.repeat(15) }
  for (const action of ['registerCustomer', 'loginCustomer', 'loginAdmin']) {
    await assert.rejects(api[action]({ ...input, password: 'a'.repeat(14) }),
      { code: 'VALIDATION_FAILED', status: 422, fieldErrors: { password: 'Use a password between 15 and 128 characters.' } })
  }
  const expected = { customer: { customerId: '1', firstName: 'Amina', lastName: 'Ali', phone: '+201012345678' } }
  assert.deepEqual(await api.registerCustomer(input), expected)
  assert.deepEqual(await api.getCustomerSession(), expected)
  assert.deepEqual(await api.loginAdmin({ phone: input.phone, password: fixturePassword }), { admin: { adminId: '1' } })
})
