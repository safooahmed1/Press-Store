const allowed = new Set(['categoryId', 'brandId', 'minPriceMinor', 'maxPriceMinor', 'size', 'color', 'page', 'pageSize'])
const maxId = 18446744073709551615n

function integer(value, maximum, minimum = 0) {
  if (!/^(0|[1-9][0-9]*)$/.test(value)) return false
  const number = Number(value)
  return Number.isSafeInteger(number) && number >= minimum && number <= maximum
}

function validId(value) {
  return /^[1-9][0-9]{0,19}$/.test(value) && BigInt(value) <= maxId
}

export function readShopQuery(searchParams) {
  const query = {}
  for (const [key, value] of searchParams) {
    if (!allowed.has(key) || Object.hasOwn(query, key) || value === '') return null
    if ((key === 'categoryId' || key === 'brandId') && !validId(value)) return null
    if ((key === 'minPriceMinor' || key === 'maxPriceMinor') && !integer(value, Number.MAX_SAFE_INTEGER)) return null
    if (key === 'page' && !integer(value, 100000, 1)) return null
    if (key === 'pageSize' && !integer(value, 48, 1)) return null
    if ((key === 'size' || key === 'color') && !validFilterText(value)) return null
    query[key] = value
  }
  if (query.minPriceMinor !== undefined && query.maxPriceMinor !== undefined
    && Number(query.minPriceMinor) > Number(query.maxPriceMinor)) return null
  return query
}

export function minorToInput(value) {
  if (value === undefined) return ''
  const minor = BigInt(value)
  const whole = minor / 100n
  const fraction = String(minor % 100n).padStart(2, '0')
  return fraction === '00' ? String(whole) : `${whole}.${fraction}`
}

export function inputToMinor(value) {
  const trimmed = value.trim()
  if (!trimmed) return ''
  if (trimmed.length > 19) return null
  if (!/^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,2})?$/.test(trimmed)) return null
  const [whole, fraction = ''] = trimmed.split('.')
  const amount = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
  return amount <= BigInt(Number.MAX_SAFE_INTEGER) ? String(amount) : null
}

export function validFilterText(value) {
  return value.isWellFormed() && value === value.trim() && value.length > 0 && [...value].length <= 100
    && ![...value].some((character) => {
      const point = character.codePointAt(0)
      return point < 32 || (point >= 127 && point <= 159)
    })
}
