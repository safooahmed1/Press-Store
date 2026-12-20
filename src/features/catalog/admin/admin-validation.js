export function validText(value, max) {
  return typeof value === 'string' && value.isWellFormed() && value.trim().length > 0 && [...value.trim()].length <= max
    && ![...value.trim()].some((char) => { const code = char.codePointAt(0); return code < 32 || code >= 127 && code <= 159 })
}
export function priceToMinor(value) {
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(value) || value.length > 19) return null
  const [whole, fraction = ''] = value.split('.')
  const result = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
  return result > 0n && result <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(result) : null
}
export function minorToPrice(value) {
  const amount = BigInt(value)
  return `${amount / 100n}.${String(amount % 100n).padStart(2, '0')}`
}
export function validDiscount(value) {
  return /^(?:0|[1-9]\d{0,2})(?:\.\d{1,2})?$/.test(value) && Number(value) <= 100
}
export function fileError(file) {
  if (!file) return null
  if (file.size > 5 * 1024 * 1024) return 'Each image must be 5 MiB or less.'
  const extension = file.name.split('.').at(-1)?.toLowerCase()
  const mime = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }
  if (!mime[extension] || mime[extension] !== file.type) return 'Use JPEG, PNG, or WebP images with matching file types.'
  return null
}
