// AUTH-DEC-003 counts Unicode code points and preserves the original input.
const minimumLength = 15
const maximumLength = 128

export const passwordHint = `Use ${minimumLength} to ${maximumLength} characters.`
export const passwordPolicyError = `Use a password between ${minimumLength} and ${maximumLength} characters.`

export function meetsPasswordPolicy(password) {
  if (typeof password !== 'string' || password.length > maximumLength * 2 || !password.isWellFormed()) {
    return false
  }
  const length = [...password].length
  return length >= minimumLength && length <= maximumLength
}
