import { apiClient, ApiError } from '../../../shared/api/http-client.js'

const isId = (value) => typeof value === 'string' && /^[1-9][0-9]*$/.test(value)
const isText = (value) => typeof value === 'string' && value.trim().length > 0
const isMinorAmount = (value) => Number.isSafeInteger(value) && value >= 0

function isStorePath(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')
    && !value.includes('\\') && ![...value].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)
}

function isCatalogLink(value) {
  return isStorePath(value) && /^\/products(?:\?[^#]+|\/[1-9][0-9]*)?$/.test(value)
}

function isSlide(slide) {
  return isId(slide?.slideId) && isStorePath(slide.imageUrl) && isText(slide.title)
    && isText(slide.subtitle) && isText(slide.buttonText) && isCatalogLink(slide.buttonLink)
    && Number.isInteger(slide.displayOrder)
}

function isProduct(product) {
  return isId(product?.productId) && isText(product.name) && isStorePath(product.mainImageUrl)
    && isMinorAmount(product.priceMinor) && isMinorAmount(product.finalPriceMinor)
    && Number.isFinite(product.discountPercent)
    && Array.isArray(product.availableVariants) && product.availableVariants.length > 0
}

function isCategory(category) {
  return isId(category?.categoryId) && isText(category.name) && isStorePath(category.imageUrl)
}

function isBanner(banner) {
  return banner === null || isText(banner?.text)
}

function isBoundedList(items, max, check) {
  return Array.isArray(items) && items.length <= max && items.every(check)
}

export async function loadHomepage(signal, client = apiClient) {
  const { data: envelope } = await client.get('/homepage', { signal })
  const home = envelope?.data

  if (!home || !isBoundedList(home.heroSlides, 3, isSlide) || home.heroSlides.length === 0
    || !isBoundedList(home.bestSellers, 8, isProduct) || !isBoundedList(home.categories, 48, isCategory)
    || !isBoundedList(home.newArrivals, 8, isProduct) || !isBanner(home.banner1) || !isBanner(home.banner2)) {
    throw new ApiError({ code: 'HOMEPAGE_INVALID_RESPONSE', message: 'The homepage response is invalid' })
  }

  return home
}
