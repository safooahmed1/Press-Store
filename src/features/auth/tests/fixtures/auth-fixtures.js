import { ApiError } from '../../../../shared/api/http-client.js'
import { meetsPasswordPolicy, passwordPolicyError } from '../../api/password-policy.js'

export const fixturePassword = 'correct-password'

function checkPassword(password) {
  if (!meetsPasswordPolicy(password)) {
    throw new ApiError({
      code: 'VALIDATION_FAILED',
      status: 422,
      message: 'Request validation failed',
      fieldErrors: { password: passwordPolicyError },
    })
  }
}

function checkCredentials(password) {
  checkPassword(password)
  if (password !== fixturePassword) {
    throw new ApiError({ code: 'INVALID_CREDENTIALS', message: 'Invalid credentials', status: 401 })
  }
}

export const customerFixture = Object.freeze({
  customer: Object.freeze({ customerId: '1', firstName: 'Amina', lastName: 'Ali', phone: '+201012345678' }),
})

export function createAuthFixtureApi({ customer = null, admin = null } = {}) {
  let customerSession = customer
  let adminSession = admin
  return {
    async registerCustomer(payload) {
      checkPassword(payload.password)
      const { firstName, lastName, phone } = payload
      customerSession = { customer: { customerId: customerFixture.customer.customerId, firstName, lastName, phone } }
      return customerSession
    },
    async loginCustomer(payload) {
      checkCredentials(payload.password)
      customerSession = customerFixture
      return customerSession
    },
    async logoutCustomer() { customerSession = null; return {} },
    async getCustomerSession() {
      if (!customerSession) throw new ApiError({ code: 'AUTH_REQUIRED', message: 'Sign in required', status: 401 })
      return customerSession
    },
    async loginAdmin(payload) {
      checkCredentials(payload.password)
      adminSession = { admin: { adminId: '1' } }
      return adminSession
    },
    async getAdminSession() {
      if (!adminSession) throw new ApiError({ code: 'AUTH_REQUIRED', message: 'Sign in required', status: 401 })
      return adminSession
    },
  }
}
