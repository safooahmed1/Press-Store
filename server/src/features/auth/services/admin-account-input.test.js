import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { adminPasswordInput, adminPhoneInput } from './admin-account-input.js'

describe('admin account input', () => {
  const currentPassword = 'synthetic current password'
  it('normalizes the Egyptian phone and accepts only the documented fields', () => {
    assert.deepEqual(adminPhoneInput({ currentPassword, newPhone: '01012345678' }), {
      ok: true, value: { currentPassword, newPhone: '+201012345678' },
    })
    for (const body of [null, [], {}, { currentPassword, newPhone: 1012345678 },
      { currentPassword, newPhone: '+33123456789' },
      { currentPassword, newPhone: '01012345678', adminId: '1' }]) {
      assert.equal(adminPhoneInput(body).ok, false)
    }
  })
  it('preserves password text and enforces Unicode code-point bounds without echoing secrets', () => {
    const newPassword = ' ' + '🙂'.repeat(14)
    assert.deepEqual(adminPasswordInput({ currentPassword, newPassword }).value, {
      currentPassword, newPassword,
    })
    assert.equal(adminPasswordInput({ currentPassword, newPassword: '🙂'.repeat(128) }).ok, true)
    for (const body of [{ newPassword }, { currentPassword, newPassword: '🙂'.repeat(129) },
      { currentPassword, newPassword: 'private-short' }, { currentPassword, newPassword: '\ud800' },
      { currentPassword, newPassword, confirmation: newPassword }]) {
      const result = adminPasswordInput(body)
      assert.equal(result.ok, false)
      assert.doesNotMatch(JSON.stringify(result), /synthetic current password|private-short/)
    }
  })
})
