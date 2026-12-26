import assert from 'node:assert/strict'
import { after, afterEach, test } from 'node:test'
import { JSDOM } from 'jsdom'
import { createServer } from 'vite'
import { loadHomepage } from './homepage-api.js'
import { feature } from '../manifest.js'

const dom = new JSDOM('<!doctype html><html lang="en"><title>Press Store</title><body></body></html>', { url: 'http://localhost/' })
Object.assign(globalThis, {
  window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement,
  Node: dom.window.Node, HTMLSlotElement: dom.window.HTMLSlotElement, MutationObserver: dom.window.MutationObserver,
  getComputedStyle: dom.window.getComputedStyle, IS_REACT_ACT_ENVIRONMENT: true,
})
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: dom.window.navigator })
window.HTMLCanvasElement.prototype.getContext = () => null

const vite = await createServer({ root: process.cwd(), logLevel: 'silent', server: { middlewareMode: true } })
const [{ createElement: h }, { MemoryRouter }, { QueryClient, QueryClientProvider }, testing, user, page, axe] = await Promise.all([
  import('react'), import('react-router-dom'), import('@tanstack/react-query'),
  import('@testing-library/react'), import('@testing-library/user-event'),
  vite.ssrLoadModule('/src/features/homepage/public/HomePage.jsx'), import('axe-core'),
])
const { render, screen, within, cleanup } = testing

afterEach(cleanup)
after(async () => {
  await vite.close()
  dom.window.close()
})

function slide(id, title) {
  return {
    slideId: String(id), title, subtitle: 'Cut for everyday wear.', imageUrl: '/uploads/home.webp',
    buttonText: 'Shop the campaign', buttonLink: '/products?categoryId=3', displayOrder: id,
  }
}

function product(id, name = `Garment ${id}`) {
  return {
    productId: String(id), name, priceMinor: 125000, finalPriceMinor: 100000, discountPercent: 20,
    mainImageUrl: '/uploads/product.webp', availableVariants: [{ variantId: '1', color: 'Black', size: 'M' }],
  }
}

const home = {
  heroSlides: [slide(1, 'Everyday layers')],
  bestSellers: [product(2, 'Utility jacket')],
  banner1: { text: 'Designed for the city' },
  categories: [{ categoryId: '3', name: 'Outerwear', imageUrl: '/uploads/category.webp' }],
  banner2: { text: 'The latest drop' },
  newArrivals: [product(8, 'Work shirt')],
}

function show(load) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  // Keep the customer-shell footer on its neutral state while testing the HOME projection.
  client.setQueryDefaults(['settings', 'public-contact'], { enabled: false })
  return render(h(QueryClientProvider, { client }, h(MemoryRouter, {}, h(page.default, { load }))))
}

test('homepage manifest and API use the public root and frozen request envelope', async () => {
  assert.equal(feature.routes.filter(({ path }) => path === '/').length, 1)
  const signal = new AbortController().signal
  const response = await loadHomepage(signal, {
    get: async (path, options) => {
      assert.equal(path, '/homepage')
      assert.equal(options.signal, signal)
      return { data: { data: home } }
    },
  })
  assert.equal(response, home)
})

test('homepage API accepts the bounded projection and rejects malformed, unsafe or over-limit results', async () => {
  const read = (data) => loadHomepage(undefined, { get: async () => ({ data: { data } }) })
  assert.ok(await read({ ...home, banner1: null, banner2: null, bestSellers: Array.from({ length: 8 }, (_, index) => product(index + 1)) }))
  const invalid = [
    null, { ...home, heroSlides: [] }, { ...home, heroSlides: Array(4).fill(home.heroSlides[0]) },
    { ...home, newArrivals: Array(9).fill(home.newArrivals[0]) },
    { ...home, heroSlides: [{ ...home.heroSlides[0], buttonLink: '//example.org/products' }] },
    { ...home, categories: [{ ...home.categories[0], imageUrl: '//example.org/image' }] },
    { ...home, banner2: undefined }, { ...home, bestSellers: [{ ...home.bestSellers[0], availableVariants: [] }] },
  ]
  for (const data of invalid) await assert.rejects(read(data), { code: 'HOMEPAGE_INVALID_RESPONSE' })
})

test('homepage renders fixed section order, catalog navigation, price and lazy images', async () => {
  show(async () => home)
  await screen.findByRole('heading', { name: 'Everyday layers' })
  const main = screen.getByRole('main')
  const labels = [...main.querySelectorAll('section, p.bg-signal-red')].map((element) =>
    element.getAttribute('aria-label') ?? element.querySelector('h2')?.textContent ?? element.textContent)
  assert.deepEqual(labels, ['Featured collections', 'Best Sellers', 'Designed for the city', 'Categories', 'The latest drop', 'New Arrivals'])
  for (const [name, href] of [
    ['Shop the campaign', '/products?categoryId=3'], ['Outerwear', '/products?categoryId=3'],
    [/Utility jacket/, '/products/2'], [/Work shirt/, '/products/8'],
    ['See More in Best Sellers', '/products'], ['See More in New Arrivals', '/products'],
  ]) assert.equal(within(main).getByRole('link', { name }).getAttribute('href'), href)
  assert.equal(within(main).getByAltText('Everyday layers').getAttribute('loading'), 'eager')
  assert.equal(within(main).getByRole('link', { name: /Utility jacket/ }).querySelector('img').getAttribute('loading'), 'lazy')
  assert.equal(within(main).getByRole('link', { name: /Utility jacket/ }).querySelectorAll('del').length, 1)
  assert.equal(within(main).queryByRole('button', { name: 'Next slide' }), null)
  const results = await axe.default.run(main, { rules: { 'color-contrast': { enabled: false } } })
  assert.deepEqual(results.violations.map(({ id }) => id), [])
})

test('homepage keeps its shell and navigable sections for nullable banners and empty collections', async () => {
  show(async () => ({ ...home, banner1: null, banner2: null, bestSellers: [], categories: [], newArrivals: [] }))
  await screen.findByText('No categories to browse yet.')
  assert.equal(screen.getAllByText('Nothing featured here yet.').length, 2)
  assert.equal(screen.queryByText('Designed for the city'), null)
  assert.equal(screen.queryByText('The latest drop'), null)
  assert.equal(screen.getByRole('link', { name: 'See More in New Arrivals' }).getAttribute('href'), '/products')
  assert.ok(screen.getByRole('banner'))
  assert.ok(screen.getByRole('contentinfo'))
})

test('homepage shows loading and safe retry for an unavailable projection', async () => {
  let rejectInitial
  let reads = 0
  show(async () => {
    reads += 1
    if (reads === 1) return new Promise((_resolve, reject) => { rejectInitial = reject })
    return home
  })
  assert.ok(screen.getByRole('status', { name: 'Loading results' }))
  rejectInitial(Object.assign(new Error('Private transport diagnostic'), { status: 503, code: 'HOMEPAGE_UNAVAILABLE' }))
  await screen.findByText('Results are unavailable.')
  assert.equal(screen.queryByText('Private transport diagnostic'), null)
  assert.ok(screen.getByRole('contentinfo'))
  await user.default.setup().click(screen.getByRole('button', { name: 'Try again' }))
  assert.ok(await screen.findByRole('heading', { name: 'Everyday layers' }))
  assert.equal(reads, 2)
})
