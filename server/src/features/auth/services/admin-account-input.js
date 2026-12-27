import { invalid, valid } from '../../../platform/http/validation.js'
import { normalizePhone, validatePassword } from './auth-validation.js'

function accountInput(field, validateReplacement, message) {
  return (body) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || Object.keys(body).some((key) => key !== 'currentPassword' && key !== field)) {
      return invalid({ body: 'Provide only the documented fields.' })
    }
    const errors = {}
    const result = {}
    try { result.currentPassword = validatePassword(body.currentPassword) }
    catch { errors.currentPassword = 'Enter your current password.' }
    try { result[field] = validateReplacement(body[field]) }
    catch { errors[field] = message }
    return Object.keys(errors).length ? invalid(errors) : valid(result)
  }
}

export const adminPhoneInput = accountInput('newPhone', normalizePhone, 'Enter an Egyptian mobile number.')
export const adminPasswordInput = accountInput(
  'newPassword', validatePassword, 'Use a password between 15 and 128 characters.',
)
