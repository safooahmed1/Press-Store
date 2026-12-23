import assert from 'node:assert/strict'
import { after, afterEach, test } from 'node:test'
import { JSDOM } from 'jsdom'
import { createServer } from 'vite'

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' })
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, FormData: dom.window.FormData, MutationObserver: dom.window.MutationObserver, getComputedStyle: dom.window.getComputedStyle, IS_REACT_ACT_ENVIRONMENT: true })
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: dom.window.navigator })
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
// JSDOM has no canvas; axe color-contrast is explicitly excluded below.
window.HTMLCanvasElement.prototype.getContext = () => null

const vite = await createServer({ root: process.cwd(), logLevel: 'silent', server: { middlewareMode: true } })
const [React, testing, userEventModule, router, query, shopModule, productModule, actions, filters, apiModule, axeModule] = await Promise.all([
  import('react'), import('@testing-library/react'), import('@testing-library/user-event'), import('react-router-dom'), import('@tanstack/react-query'),
  vite.ssrLoadModule('/src/features/catalog/shop/ShopPage.jsx'), vite.ssrLoadModule('/src/features/catalog/product/ProductPage.jsx'),
  vite.ssrLoadModule('/src/app/feature-actions.js'), vite.ssrLoadModule('/src/features/catalog/shop/shop-filters.js'),
  vite.ssrLoadModule('/src/features/catalog/shop/catalog-api.js'), import('axe-core'),
])
const { createElement: h } = React
const { render, screen, cleanup, waitFor, within } = testing
testing.configure({ asyncUtilTimeout: 5000 })
const userEvent = userEventModule.default
afterEach(cleanup)
after(async () => { cleanup(); await vite.close(); dom.window.close() })

const product = {
  productId: '1', name: 'Everyday Jacket', priceMinor: 400000, discountPercent: 20, finalPriceMinor: 320000,
  mainImageUrl: '/uploads/main.jpg', description: 'A useful layer.', category: { categoryId: '2', name: 'Outerwear' },
  brand: { brandId: '3', name: 'Press' }, images: [{ role: 'main', order: 0, imageUrl: '/uploads/main.jpg' }, { role: 'additional', order: 1, imageUrl: '/uploads/side.jpg' }],
  availableVariants: [{ variantId: '7', color: 'Black', size: 'M' }, { variantId: '8', color: 'Black', size: 'L' }, { variantId: '9', color: 'Red', size: 'S' }],
}
const envelope = (items, page = 1, pageSize = 24, total = items.length) => ({ data: { items }, meta: { page, pageSize, total } })
function fixture(overrides = {}) {
  return {
    products: async (params) => envelope([product], Number(params.page ?? 1), 1, 2),
    product: async () => ({ data: product }),
    categories: async () => envelope([{ categoryId: '2', name: 'Outerwear', imageUrl: '/uploads/category.jpg' }]),
    brands: async () => envelope([{ brandId: '3', name: 'Press' }]),
    ...overrides,
  }
}
function Handler({ handler }) { actions.useRegisterFeatureAction('catalog-add-to-cart', handler); return null }
function show(Page, path, api, handler) {
  const client = new query.QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(h(query.QueryClientProvider, { client }, h(actions.FeatureActionProvider, null,
    handler ? h(Handler, { handler }) : null,
    h(router.MemoryRouter, { initialEntries: [path] }, h(router.Routes, null,
      h(router.Route, { path: '/products', element: h(Page, { api }) }),
      h(router.Route, { path: '/products/:id', element: h(Page, { api }) }),
    )),
  )))
}

test('catalog filters validate canonical query and precise price conversion', () => {
  assert.equal(filters.inputToMinor('12.3'), '1230')
  assert.equal(filters.inputToMinor('0'), '0')
  assert.equal(filters.inputToMinor('1.234'), null)
  assert.equal(filters.inputToMinor('999999999999999999999999999'), null)
  assert.deepEqual(filters.readShopQuery(new URLSearchParams('categoryId=2&color=Black&minPriceMinor=0')), { categoryId: '2', color: 'Black', minPriceMinor: '0' })
  for (const search of ['color=x&color=y', 'sort=price', 'page=0', 'minPriceMinor=2&maxPriceMinor=1', 'brandId=18446744073709551616']) assert.equal(filters.readShopQuery(new URLSearchParams(search)), null)
})

test('catalog production adapter passes paths, parameters and cancellation to HTTP client', async () => {
  const calls = []
  const client = { get: async (path, options) => { calls.push({ path, ...options }); return { data: { data: { items: [] }, meta: { page: 1, pageSize: 48, total: 0 } } } } }
  const api = apiModule.createCatalogApi(client)
  const signal = new AbortController().signal
  await api.products({ color: 'Black', minPriceMinor: '0' }, signal)
  await api.product('1', signal)
  await api.categories(2, signal)
  await api.brands(3, signal)
  assert.deepEqual(calls, [
    { path: '/products', params: { color: 'Black', minPriceMinor: '0' }, signal },
    { path: '/products/1', params: undefined, signal },
    { path: '/categories', params: { page: 2, pageSize: 48 }, signal },
    { path: '/brands', params: { page: 3, pageSize: 48 }, signal },
  ])
})

test('catalog shop applies all five filters, pages and clear, using contract fixtures', async () => {
  const calls = []
  const api = fixture({ products: async (params) => { calls.push(params); return envelope([product], Number(params.page ?? 1), 1, 2) } })
  show(shopModule.default, '/products', api)
  const user = userEvent.setup()
  await screen.findByRole('heading', { name: 'Everyday Jacket' })
  for (const name of [/buy now/i, /sort/i, /wishlist/i, /recommend/i, /availability/i, /search/i]) assert.equal(screen.queryByRole('button', { name }), null)
  screen.getByRole('button', { name: 'Filter products' }).focus()
  await user.keyboard('{Enter}')
  await screen.findByRole('option', { name: 'Outerwear' })
  await user.selectOptions(screen.getByLabelText('Categories'), '2')
  await user.selectOptions(screen.getByLabelText('Brands'), '3')
  await user.type(screen.getByLabelText('Minimum'), '10.50')
  await user.type(screen.getByLabelText('Maximum'), '5000')
  await user.type(screen.getByLabelText('Size'), 'M')
  await user.type(screen.getByLabelText('Color'), 'Black')
  await user.click(screen.getByRole('button', { name: 'Apply filters' }))
  await waitFor(() => assert.deepEqual(calls.at(-1), { categoryId: '2', brandId: '3', minPriceMinor: '1050', maxPriceMinor: '500000', size: 'M', color: 'Black' }))
  await user.click(await screen.findByRole('button', { name: 'Next' }))
  await waitFor(() => assert.equal(calls.at(-1).page, '2'))
  await user.click(screen.getByRole('button', { name: 'Filter products' }))
  await user.click(screen.getByRole('button', { name: 'Clear filters' }))
  await waitFor(() => assert.deepEqual(calls.at(-1), {}))
})

test('catalog shop handles invalid links, invalid price, empty and request failures', async () => {
  let result = show(shopModule.default, '/products?sort=price', fixture())
  assert.ok(screen.getByText('This filter link is invalid.'))
  result.unmount()
  result = show(shopModule.default, '/products', fixture({ products: async () => envelope([]) }))
  const user = userEvent.setup()
  await screen.findByText('No products found')
  await user.click(screen.getByRole('button', { name: 'Filter products' }))
  await user.type(screen.getByLabelText('Minimum'), '20')
  await user.type(screen.getByLabelText('Maximum'), '10')
  await user.click(screen.getByRole('button', { name: 'Apply filters' }))
  assert.equal(document.activeElement, screen.getByLabelText('Maximum'))
  assert.ok(screen.getByText('Maximum price must be at least the minimum price.'))
  result.unmount()
  show(shopModule.default, '/products', fixture({ products: async () => { throw new Error('offline') } }))
  assert.ok(await screen.findByRole('button', { name: 'Try again' }))
})

test('catalog out-of-range pages remain navigable and validation errors can be reset', async () => {
  const calls = []
  let result = show(shopModule.default, '/products?color=Black&page=3', fixture({ products: async (params) => { calls.push(params); return envelope([], Number(params.page ?? 1), 24, 1) } }))
  const user = userEvent.setup()
  await screen.findByText('No products found')
  await user.click(screen.getByRole('button', { name: 'Previous' }))
  await waitFor(() => assert.deepEqual(calls.at(-1), { color: 'Black', page: '2' }))
  result.unmount()
  result = show(shopModule.default, '/products?color=Black', fixture({ products: async () => { throw Object.assign(new Error('invalid'), { status: 422 }) } }))
  await screen.findByText('These filters could not be accepted.')
  assert.ok(screen.getAllByRole('button', { name: 'Clear filters' }).length > 0)
  result.unmount()
})

test('catalog detail offers only matching variants, validates quantity and dispatches action', async () => {
  const calls = []
  show(productModule.default, '/products/1', fixture(), async (payload) => { calls.push(payload) })
  const user = userEvent.setup()
  await screen.findByRole('heading', { name: 'Everyday Jacket' })
  screen.getByRole('button', { name: 'Show image 2 of 2' }).focus()
  await user.keyboard('{Enter}')
  assert.equal(screen.getByRole('img', { name: 'Everyday Jacket, image 2 of 2' }).getAttribute('src'), '/uploads/side.jpg')
  await user.click(screen.getByRole('button', { name: 'Add to cart' }))
  assert.equal(document.activeElement, screen.getByLabelText('Color'))
  await user.selectOptions(screen.getByLabelText('Color'), 'Black')
  assert.equal(within(screen.getByLabelText('Size')).queryByRole('option', { name: 'S' }), null)
  await user.selectOptions(screen.getByLabelText('Size'), 'L')
  await user.clear(screen.getByLabelText('Quantity'))
  await user.type(screen.getByLabelText('Quantity'), '100')
  await user.click(screen.getByRole('button', { name: 'Add to cart' }))
  assert.equal(calls.length, 0)
  assert.equal(document.activeElement, screen.getByLabelText('Quantity'))
  await user.clear(screen.getByLabelText('Quantity'))
  await user.type(screen.getByLabelText('Quantity'), '2')
  await user.click(screen.getByRole('button', { name: 'Add to cart' }))
  await screen.findByText(/Added to cart/)
  assert.deepEqual(calls, [{ variantId: '8', quantity: 2 }])
  await user.selectOptions(screen.getByLabelText('Color'), 'Red')
  assert.equal(screen.getByLabelText('Size').value, '')
  assert.equal(within(screen.getByLabelText('Size')).queryByRole('option', { name: 'L' }), null)
})

test('catalog detail handles missing item, no variants and unavailable cart action', async () => {
  let result = show(productModule.default, '/products/1', fixture({ product: async () => { throw Object.assign(new Error('missing'), { status: 404 }) } }))
  assert.ok(await screen.findByRole('heading', { name: 'Product not found' }))
  result.unmount()
  result = show(productModule.default, '/products/1', fixture({ product: async () => ({ data: { ...product, availableVariants: [] } }) }))
  await screen.findByText('No options are currently available for purchase.')
  assert.equal(screen.getByRole('button', { name: 'Add to cart' }).disabled, true)
  result.unmount()
  show(productModule.default, '/products/1', fixture())
  assert.ok(await screen.findByText(/Adding to cart is currently unavailable/))
})

test('catalog cart action prevents duplicate pending submissions and offers login recovery', async () => {
  let rejectAction
  let calls = 0
  show(productModule.default, '/products/1', fixture(), () => { calls += 1; return new Promise((resolve, reject) => { rejectAction = reject }) })
  const user = userEvent.setup()
  await screen.findByRole('heading', { name: 'Everyday Jacket' })
  await user.selectOptions(screen.getByLabelText('Color'), 'Black')
  await user.selectOptions(screen.getByLabelText('Size'), 'M')
  await user.click(screen.getByRole('button', { name: 'Add to cart' }))
  assert.equal(screen.getByRole('button', { name: /Adding to cart/ }).disabled, true)
  assert.equal(calls, 1)
  rejectAction(Object.assign(new Error('unauthenticated'), { status: 401 }))
  assert.equal((await screen.findByRole('link', { name: 'sign in' })).getAttribute('href'), '/login')
})

test('catalog shop and detail fixture markup pass automated accessibility checks', async () => {
  const axe = axeModule.default?.run ? axeModule.default : axeModule
  let result = show(shopModule.default, '/products', fixture())
  await screen.findByRole('heading', { name: 'Everyday Jacket' })
  await userEvent.setup().click(screen.getByRole('button', { name: 'Filter products' }))
  assert.deepEqual((await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })).violations, [])
  result.unmount()
  result = show(productModule.default, '/products/1', fixture())
  await screen.findByRole('heading', { name: 'Everyday Jacket' })
  assert.deepEqual((await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })).violations, [])
  result.unmount()
})
