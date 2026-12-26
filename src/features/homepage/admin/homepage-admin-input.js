import { fileError, validText } from '../../catalog/admin/admin-validation.js'
import { readShopQuery } from '../../catalog/shop/shop-filters.js'

export const slideFields = [
  { name: 'title', label: 'Slide title', limit: 255 },
  { name: 'subtitle', label: 'Subtitle', limit: 500 },
  { name: 'buttonText', label: 'Button text', limit: 100 },
  { name: 'buttonLink', label: 'Button link', hint: 'Use /products, a Shop filter link, or /products followed by a product ID.' },
  { name: 'displayOrder', label: 'Display order', hint: 'Lower numbers appear first.' },
]

export const emptySlide = { title: '', subtitle: '', buttonText: '', buttonLink: '/products', displayOrder: '0', isActive: true }

function validLink(value) {
  if (value.length > 2048 || value.includes('#') || value.includes('\\')) return false
  if ([...value].some((character) => character.codePointAt(0) < 32 || character.codePointAt(0) === 127)) return false
  const [path] = value.split('?')
  const target = URL.parse(value, 'https://press.internal')
  if (!target || target.origin !== 'https://press.internal' || (target.pathname + target.search).length > 2048) return false
  if (path === '/products') return readShopQuery(target.searchParams) !== null
  const id = /^\/products\/([1-9][0-9]{0,19})$/u.exec(path)?.[1]
  return Boolean(id && !target.search && BigInt(id) <= 18446744073709551615n)
}

export function validateSlide(values, image, creating) {
  const errors = {}
  for (const { name, label, limit } of slideFields) {
    if (limit && !validText(values[name], limit)) errors[name] = `Enter ${label.toLowerCase()} up to ${limit} characters.`
  }
  if (!validLink(values.buttonLink)) errors.buttonLink = 'Enter a valid internal Shop or product link.'
  if (!/^[0-9]{1,5}$/u.test(values.displayOrder) || Number(values.displayOrder) > 10000) {
    errors.displayOrder = 'Enter a whole number from 0 to 10,000.'
  }
  if (!image && creating) errors.image = 'Choose one image for this slide.'
  if (image) {
    const invalidImage = fileError(image)
    if (!image.size || invalidImage) errors.image = invalidImage || 'Choose an image that is not empty.'
  }
  return errors
}

export const validBannerText = (value) => validText(value, 1000)
