import assert from 'node:assert/strict'
import { after, afterEach, test } from 'node:test'
import { JSDOM } from 'jsdom'
import { createServer } from 'vite'
import { createHomepageAdminApi } from './homepage-admin-api.js'
import { feature } from '../manifest.js'

const dom = new JSDOM('<!doctype html><html lang="en"><title>Press Store</title><body></body></html>', { url: 'http://localhost/admin/homepage' })
Object.assign(globalThis, {
  window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement,
  Node: dom.window.Node, MutationObserver: dom.window.MutationObserver,
  getComputedStyle: dom.window.getComputedStyle, IS_REACT_ACT_ENVIRONMENT: true,
})
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: dom.window.navigator })
window.HTMLCanvasElement.prototype.getContext = () => null

const vite = await createServer({ root: process.cwd(), logLevel: 'silent', server: { middlewareMode: true } })
const [{ createElement: h }, { MemoryRouter }, { QueryClient, QueryClientProvider }, testing, user, page, axe] = await Promise.all([
  import('react'), import('react-router-dom'), import('@tanstack/react-query'), import('@testing-library/react'),
  import('@testing-library/user-event'), vite.ssrLoadModule('/src/features/homepage/admin/AdminHomepagePage.jsx'), import('axe-core'),
])
const { render, screen, within, cleanup, fireEvent } = testing
afterEach(cleanup)
after(async () => { await vite.close(); dom.window.close() })

const slide = {
  slideId: '21', title: 'First collection', subtitle: 'Cotton layers', buttonText: 'Shop now',
  buttonLink: '/products', isActive: true, displayOrder: 1, imageUrl: '/uploads/21.webp', version: 4,
}
const overview = {
  data: {
    heroSlides: [slide], banner1: null, banner2: { placement: 'banner_2', text: 'Weekender', isActive: true, version: 3 },
    selections: { version: 5, bestSellerProductIds: [], newArrivalProductIds: ['9'] },
  },
  meta: { page: 1, pageSize: 12, total: 1 },
}
const upload = () => new window.File(['image fixture'], 'collection.png', { type: 'image/png' })
const failure = (status, code) => Object.assign(new Error('private transport detail'), { status, code })
const button = (name) => screen.getByRole('button', { name })
function show(api) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  render(h(QueryClientProvider, { client }, h(MemoryRouter, { initialEntries: ['/admin/homepage'] },
    h(page.default, { api: { load: async () => overview, ...api } }))))
  return user.default.setup()
}

test('homepage administration route uses the frozen summary, multipart, JSON, DELETE and catalog transport', async () => {
  assert.equal(feature.routes.filter(({ path }) => path === '/admin/homepage').length, 1)
  const calls = []
  const client = Object.fromEntries(['get', 'post', 'put', 'delete'].map((method) => [method, async (...args) => {
    calls.push([method, ...args])
    return { data: { data: {} } }
  }]))
  const catalog = { list: (...args) => { calls.push(args) } }
  const api = createHomepageAdminApi(client, catalog)
  const image = new Blob(['image'], { type: 'image/png' })
  const signal = new AbortController().signal
  await api.load(2, signal)
  await api.createSlide({ title: 'Title' }, image)
  await api.updateSlide('21', { version: 4 }, image)
  await api.updateSlide('21', { version: 6 })
  await api.deleteSlide('21', 7)
  await api.saveBanner('banner_1', { version: 0 })
  await api.saveSelection('best-sellers', { productIds: ['1'], version: 5 })
  await api.products(3, signal)
  assert.deepEqual(calls[0], ['get', '/admin/homepage', { params: { page: 2, pageSize: 12 }, signal }])
  assert.deepEqual(calls[1].slice(0, 2), ['post', '/admin/homepage/hero-slides'])
  assert.equal(calls[1][2].get('data'), '{"title":"Title"}')
  assert.equal(calls[1][2].getAll('images').length, 1)
  assert.deepEqual(calls[2].slice(0, 2), ['put', '/admin/homepage/hero-slides/21'])
  assert.equal(calls[2][2].get('data'), '{"version":4}')
  assert.equal(calls[2][2].getAll('images').length, 1)
  assert.deepEqual(calls.slice(3), [
    ['put', '/admin/homepage/hero-slides/21', { version: 6 }],
    ['delete', '/admin/homepage/hero-slides/21', { data: { version: 7 } }],
    ['put', '/admin/homepage/banners/banner_1', { version: 0 }],
    ['put', '/admin/homepage/curation/best-sellers', { productIds: ['1'], version: 5 }],
    ['products', 3, signal],
  ])
})

test('homepage administration validates a new hero, edits without replacing its image and confirms deletion', async () => {
  const calls = []
  const action = show({
    createSlide: async (...args) => { calls.push(['create', ...args]); return {} },
    updateSlide: async (...args) => { calls.push(['update', ...args]); return { cleanupPending: true } },
    deleteSlide: async (...args) => { calls.push(['delete', ...args]); return {} },
  })
  await action.click(await screen.findByRole('button', { name: 'Add slide' }))
  await action.click(button('Create slide'))
  assert.equal(document.activeElement, screen.getByLabelText(/^Slide title/))
  assert.ok(screen.getByText('Choose one image for this slide.'))
  await action.type(screen.getByLabelText(/^Slide title/), 'Second collection')
  await action.type(screen.getByLabelText(/^Subtitle/), 'New layers')
  await action.type(screen.getByLabelText(/^Button text/), 'Shop')
  fireEvent.change(screen.getByLabelText(/^Button link/), { target: { value: 'https://example.org/products' } })
  await action.upload(screen.getByLabelText(/^Slide image/), upload())
  await action.click(button('Create slide'))
  assert.ok(screen.getByText('Enter a valid internal Shop or product link.'))
  assert.equal(calls.length, 0)
  fireEvent.change(screen.getByLabelText(/^Button link/), { target: { value: '/products?categoryId=2' } })
  await action.click(button('Create slide'))
  await screen.findByText('Slide created.')
  assert.equal(calls[0][1].buttonLink, '/products?categoryId=2')
  assert.equal(calls[0][2].name, 'collection.png')
  await action.click(button('Edit First collection'))
  await action.click(button('Save slide'))
  await screen.findByText('Slide saved. Old image cleanup is pending.')
  assert.equal(calls[1][2].version, 4)
  assert.equal(calls[1][3], null)
  await action.click(button('Delete First collection'))
  assert.equal(calls.length, 2)
  await action.click(button('Confirm deletion'))
  await screen.findByText('Slide deleted.')
  assert.deepEqual(calls[2], ['delete', '21', 4])
})

test('homepage administration displays hero limit and server image errors without discarding the draft', async () => {
  let calls = 0
  const action = show({ updateSlide: async () => { throw ++calls === 1 ? failure(409, 'HERO_ACTIVE_LIMIT') : failure(422, 'INVALID_IMAGE') } })
  await action.click(await screen.findByRole('button', { name: 'Edit First collection' }))
  fireEvent.change(screen.getByLabelText(/^Slide title/), { target: { value: 'Edited collection' } })
  await action.click(button('Save slide'))
  await screen.findByText('Keep between one and three active hero slides.')
  assert.equal(screen.getByLabelText(/^Slide title/).value, 'Edited collection')
  await action.upload(screen.getByLabelText('Replacement image'), upload())
  await action.click(button('Save slide'))
  await screen.findByText('Choose a valid JPEG, PNG, or WebP image.')
  assert.equal(screen.getByLabelText(/^Slide title/).value, 'Edited collection')
})

test('homepage administration creates a missing banner and reloads stale content before allowing another edit', async () => {
  let snapshot = overview
  const saves = []
  const action = show({
    load: async () => snapshot,
    saveBanner: async (placement, values) => {
      saves.push([placement, values])
      snapshot = { ...overview, data: { ...overview.data, banner1: { ...values, version: 1 } } }
      if (saves.length > 1) throw failure(409, 'EDIT_CONFLICT')
      return { version: 1 }
    },
  })
  await action.click(await screen.findByRole('button', { name: 'Edit Promotion Banner 1' }))
  await action.type(screen.getByLabelText(/^Banner text/), 'Autumn campaign')
  await action.click(screen.getByLabelText('Active on the homepage'))
  await action.click(button('Save banner'))
  await screen.findByText('Banner saved.')
  assert.deepEqual(saves[0], ['banner_1', { text: 'Autumn campaign', isActive: true, version: 0 }])
  await action.click(button('Edit Promotion Banner 1'))
  await action.click(button('Save banner'))
  await screen.findByText('The saved content changed. Reload the latest values before editing again.')
  assert.equal(saves[1][1].version, 1)
  assert.ok(button('Save banner').closest('fieldset').disabled)
  await action.click(button('Reload latest and discard draft'))
  await screen.findByText('Latest homepage content loaded.')
  assert.equal(screen.queryByLabelText('Banner text'), null)
})

test('homepage administration manages bounded selections across catalog pages and refreshes the shared revision', async () => {
  let snapshot = overview
  const saves = []
  const products = Array.from({ length: 9 }, (_, index) => ({ productId: String(index + 1), name: `Product ${index + 1}` }))
  const action = show({
    load: async () => snapshot,
    products: async (page) => ({
      data: { items: page === 1 ? products.slice(0, 8) : products.slice(8) }, meta: { page, pageSize: 8, total: 9 },
    }),
    saveSelection: async (kind, values) => {
      saves.push([kind, values])
      snapshot = { ...snapshot, data: { ...snapshot.data, selections: { ...snapshot.data.selections, version: 6 } } }
      return { version: 6 }
    },
  })
  await action.click(await screen.findByRole('button', { name: 'Edit Best Sellers' }))
  await screen.findByRole('checkbox', { name: 'Product 1' })
  for (let id = 1; id <= 8; id += 1) await action.click(screen.getByRole('checkbox', { name: `Product ${id}` }))
  await action.click(within(screen.getByRole('navigation', { name: 'Catalog product pages' })).getByRole('button', { name: 'Next' }))
  assert.ok((await screen.findByRole('checkbox', { name: 'Product 9' })).disabled)
  await action.click(button('Remove Product 1'))
  await action.click(screen.getByRole('checkbox', { name: 'Product 9' }))
  await action.click(button('Save Best Sellers'))
  await screen.findByText('Best Sellers saved.')
  assert.deepEqual(saves[0], ['best-sellers', { productIds: ['2', '3', '4', '5', '6', '7', '8', '9'], version: 5 }])
  await action.click(button('Edit New Arrivals'))
  await action.click(button('Save New Arrivals'))
  await screen.findByText('New Arrivals saved.')
  assert.deepEqual(saves[1], ['new-arrivals', { productIds: ['9'], version: 6 }])
})

test('homepage administration hides content when access is denied or expires mid-edit', async () => {
  const action = show({ updateSlide: async () => { throw failure(401, 'AUTH_REQUIRED') } })
  await action.click(await screen.findByRole('button', { name: 'Edit First collection' }))
  await action.click(button('Save slide'))
  const login = await screen.findByRole('link', { name: 'Admin sign in' })
  assert.equal(login.getAttribute('href'), '/admin/login')
  assert.equal(screen.queryByText('First collection'), null)
  assert.equal(screen.queryByText('private transport detail'), null)
  cleanup()
  show({ load: async () => { throw failure(403, 'FORBIDDEN') } })
  assert.ok(await screen.findByText('You do not have permission to manage the homepage.'))
  assert.equal(screen.queryByRole('button', { name: 'Add slide' }), null)
})

test('homepage administration offers retry and preserves a single catalog category management entry', async () => {
  let loads = 0
  const action = show({ load: async () => {
    if (++loads === 1) throw failure(503, 'SERVICE_UNAVAILABLE')
    return overview
  } })
  await action.click(await screen.findByRole('button', { name: 'Try again' }))
  const link = await screen.findByRole('link', { name: 'Manage catalog categories' })
  assert.equal(link.getAttribute('href'), '/admin/categories')
  const result = await axe.default.run(screen.getByRole('main'), { rules: { 'color-contrast': { enabled: false } } })
  assert.deepEqual(result.violations.map(({ id }) => id), [])
})
