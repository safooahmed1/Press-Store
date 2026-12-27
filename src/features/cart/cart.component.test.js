import assert from 'node:assert/strict'
import { after, afterEach, test } from 'node:test'
import { JSDOM } from 'jsdom'
import { createServer } from 'vite'

const dom = new JSDOM('<!doctype html><html lang="en"><body></body></html>', { url: 'http://localhost/' })
Object.assign(globalThis, {
  window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement,
  Node: dom.window.Node, MutationObserver: dom.window.MutationObserver,
  getComputedStyle: dom.window.getComputedStyle, IS_REACT_ACT_ENVIRONMENT: true,
})
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: dom.window.navigator })
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
window.HTMLDialogElement.prototype.showModal = function () {
  this.open = true
  this.querySelector('[autofocus], button')?.focus()
}
window.HTMLDialogElement.prototype.close = function () {
  this.open = false
  this.dispatchEvent(new window.Event('close'))
}

const vite = await createServer({ root: process.cwd(), logLevel: 'silent', server: { middlewareMode: true } })
const [{ createElement: h }, testing, { default: userEvent }, { MemoryRouter },
  { QueryClient, QueryClientProvider }, { default: CartPage }, { createCartApi },
  { CartActionRegistration }, { FeatureActionProvider, useFeatureAction }] = await Promise.all([
  import('react'), import('@testing-library/react'), import('@testing-library/user-event'),
  import('react-router-dom'), import('@tanstack/react-query'),
  vite.ssrLoadModule('/src/features/cart/CartPage.jsx'),
  vite.ssrLoadModule('/src/features/cart/cart-api.js'),
  vite.ssrLoadModule('/src/features/cart/add-to-cart.js'),
  vite.ssrLoadModule('/src/app/feature-actions.js'),
])
const { render, screen, cleanup, waitFor, within } = testing
testing.configure({ asyncUtilTimeout: 5000 })
const clients = new Set()
afterEach(() => {
  cleanup()
  for (const client of clients) client.clear()
  clients.clear()
})
after(async () => { cleanup(); await vite.close(); dom.window.close() })

const line = { cartItemId: '9', productId: '1', variantId: '7', color: 'Black', size: 'M',
  quantity: 2, currentUnitPriceMinor: 320000, isAvailable: true }

function cart(version, items = [line], totalMinor = 640000) {
  return { cartId: '1', version, items, totalMinor }
}

function show(children) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { gcTime: 0 } } })
  clients.add(client)
  client.setQueryData(['settings', 'public-contact'], {})
  client.setQueryDefaults(['settings', 'public-contact'], { staleTime: Infinity })
  return render(h(QueryClientProvider, { client }, h(MemoryRouter, null, children)))
}

test('cart HTTP adapter sends all mutation versions, including DELETE JSON bodies', async () => {
  const result = cart(3)
  const calls = []
  const api = createCartApi(Object.fromEntries(['get', 'post', 'patch', 'delete'].map((method) =>
    [method, async (...args) => { calls.push([method, ...args]); return { data: { data: result } } }])))
  const signal = new AbortController().signal
  assert.equal(await api.read(signal), result)
  await api.add('7', 2, 1)
  await api.update('9', 3, 2)
  await api.remove('9', 3)
  await api.clear(4)
  assert.deepEqual(calls, [
    ['get', '/cart', { signal }],
    ['post', '/cart/items', { variantId: '7', quantity: 2, expectedCartVersion: 1 }],
    ['patch', '/cart/items/9', { quantity: 3, expectedCartVersion: 2 }],
    ['delete', '/cart/items/9', { data: { expectedCartVersion: 3 } }],
    ['delete', '/cart', { data: { expectedCartVersion: 4 } }],
  ])
})

test('cart validates quantities, recovers a changed version, and confirms removal', async () => {
  const calls = []
  let response = cart(4)
  const api = {
    read: async () => response,
    update: async (...args) => {
      calls.push(['update', ...args])
      if (args[2] === 4) { response = cart(5, [{ ...line, quantity: 4 }], 1280000); throw { code: 'CART_CONFLICT' } }
      return cart(6, [{ ...line, quantity: 3 }], 960000)
    },
    remove: async (...args) => { calls.push(['remove', ...args]); return cart(7, [], 0) },
  }
  const user = userEvent.setup()
  show(h(CartPage, { api, checkoutAvailable: true }))
  assert.equal((await screen.findByRole('link', { name: 'Continue to checkout' })).getAttribute('href'), '/checkout')
  const qty = () => screen.getByRole('spinbutton', { name: 'Quantity for Black, size M' })
  const update = () => screen.getByRole('button', { name: 'Update quantity for Black, size M' })
  await user.clear(qty())
  await user.click(update())
  assert.match(screen.getByRole('alert').textContent, /whole quantity/)
  await user.type(qty(), '3')
  await user.click(update())
  await screen.findByText(/Review the refreshed cart/)
  await waitFor(() => assert.equal(qty().value, '4'))
  await user.clear(qty())
  await user.type(qty(), '3')
  await user.click(update())
  await screen.findByText('Quantity updated.')
  await user.click(screen.getByRole('button', { name: 'Remove Black, size M' }))
  await user.click(within(screen.getByRole('dialog', { name: 'Remove item?' })).getByRole('button', { name: 'Remove item' }))
  await screen.findByRole('heading', { name: 'Your cart is empty' })
  assert.deepEqual(calls, [['update', '9', 3, 4], ['update', '9', 3, 5], ['remove', '9', 6]])
})

test('cart blocks checkout for unavailable items and handles session loss during clear', async () => {
  const api = {
    read: async () => cart(5, [{ ...line, isAvailable: false }]),
    clear: async (version) => {
      assert.equal(version, 5)
      throw { status: 401, code: 'AUTH_REQUIRED' }
    },
  }
  const user = userEvent.setup()
  show(h(CartPage, { api, checkoutAvailable: true }))
  await screen.findByText('Remove unavailable items to continue.')
  assert.equal(screen.getByRole('button', { name: 'Continue to checkout' }).disabled, true)
  await user.click(screen.getByRole('button', { name: 'Clear cart' }))
  await user.click(within(screen.getByRole('dialog', { name: 'Clear cart?' })).getByRole('button', { name: 'Clear cart' }))
  await screen.findByRole('heading', { name: 'Sign in to continue' })
  assert.equal(screen.queryByText('Black, size M'), null)
  assert.ok(screen.getAllByRole('link', { name: 'Sign in' }).some((link) => link.getAttribute('href') === '/login'))
})

test('cart action adapter uses APP-FND-001 and requests the current version on every intent', async () => {
  const calls = []
  let action
  function Consumer() {
    action = useFeatureAction('catalog-add-to-cart')
    return h('output', null, action.status)
  }
  let version = 1
  const api = {
    read: async () => cart(version),
    add: async (...args) => { calls.push(args); return cart(++version) },
  }
  show(h(FeatureActionProvider, null, h(CartActionRegistration, { api }), h(Consumer)))
  await testing.act(async () => {
    await assert.rejects(action.dispatch({ variantId: '7', quantity: 0 }), { code: 'VALIDATION_FAILED' })
    await action.dispatch({ variantId: '7', quantity: 2 })
    await action.dispatch({ variantId: '7', quantity: 1 })
  })
  assert.deepEqual(calls, [['7', 2, 1], ['7', 1, 2]])
  assert.equal(action.status, 'succeeded')
})

test('cart shows loading, retries a failed read, and clears only after confirmation', async () => {
  let reads = 0
  let clears = 0
  let rejectRead
  const api = {
    read: async () => {
      if (++reads === 1) await new Promise((_, reject) => { rejectRead = reject })
      return cart(4)
    },
    clear: async (version) => {
      assert.equal(version, 4)
      ++clears
      return cart(5, [], 0)
    },
  }
  const user = userEvent.setup()
  show(h(CartPage, { api }))
  assert.ok(screen.getByRole('status', { name: 'Loading' }))
  await testing.act(async () => rejectRead({ status: 422, code: 'VALIDATION_FAILED' }))
  await user.click(await screen.findByRole('button', { name: 'Try again' }))
  await user.click(await screen.findByRole('button', { name: 'Clear cart' }))
  await user.click(within(screen.getByRole('dialog', { name: 'Clear cart?' })).getByRole('button', { name: 'Cancel' }))
  assert.equal(clears, 0)
  await user.click(screen.getByRole('button', { name: 'Clear cart' }))
  await user.click(within(screen.getByRole('dialog', { name: 'Clear cart?' })).getByRole('button', { name: 'Clear cart' }))
  await screen.findByRole('heading', { name: 'Your cart is empty' })
  assert.equal(clears, 1)
})
