import assert from 'node:assert/strict'
import { after, afterEach, test } from 'node:test'
import { JSDOM } from 'jsdom'
import { createServer } from 'vite'

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' })
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, FormData: dom.window.FormData, File: dom.window.File, MutationObserver: dom.window.MutationObserver, getComputedStyle: dom.window.getComputedStyle, IS_REACT_ACT_ENVIRONMENT: true })
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: dom.window.navigator })
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
window.HTMLCanvasElement.prototype.getContext = () => null
const vite = await createServer({ root: process.cwd(), logLevel: 'silent', server: { middlewareMode: true } })
const [React, testing, userModule, router, query, listModule, productModule, categoryModule, brandModule, apiModule, validation, axeModule] = await Promise.all([
  import('react'), import('@testing-library/react'), import('@testing-library/user-event'), import('react-router-dom'), import('@tanstack/react-query'),
  vite.ssrLoadModule('/src/features/catalog/admin/ResourceList.jsx'), vite.ssrLoadModule('/src/features/catalog/admin/ProductFormPage.jsx'),
  vite.ssrLoadModule('/src/features/catalog/admin/CategoriesPage.jsx'), vite.ssrLoadModule('/src/features/catalog/admin/BrandsPage.jsx'), vite.ssrLoadModule('/src/features/catalog/admin/admin-api.js'),
  vite.ssrLoadModule('/src/features/catalog/admin/admin-validation.js'), import('axe-core'),
])
const { createElement: h } = React
const { render, screen, cleanup, waitFor, within } = testing
const userEvent = userModule.default
testing.configure({ asyncUtilTimeout: 5000 })
afterEach(cleanup)
after(async () => { cleanup(); await vite.close(); dom.window.close() })

const product = { productId: '1', name: 'Jacket', description: 'Cotton', priceMinor: 12000, finalPriceMinor: 10800, discountPercent: 10, categoryId: '2', brandId: '3', category: { categoryId: '2', name: 'Coats' }, brand: { brandId: '3', name: 'Press' }, bestSeller: false, newArrival: true, version: '4', updatedAt: '2026-12-20T00:00:00.000Z', mainImageUrl: '/uploads/a.jpg', images: [{ imageId: '9', role: 'main', order: 0, imageUrl: '/uploads/a.jpg' }, { imageId: '10', role: 'additional', order: 1, imageUrl: '/uploads/b.jpg' }], variants: [{ variantId: '7', color: 'Black', size: 'M', isAvailable: true }, { variantId: '8', color: 'Red', size: 'S', isAvailable: false }] }
const category = { categoryId: '2', name: 'Coats', version: '1', imageUrl: '/uploads/c.jpg' }
const brand = { brandId: '3', name: 'Press', version: '1' }
const envelope = (items, page = 1, total = items.length) => ({ data: { items }, meta: { page, pageSize: 24, total } })
function fixture(overrides = {}) {
  return { list: async (kind, page) => envelope(kind === 'products' ? [product] : kind === 'categories' ? [category] : [brand], page),
    detail: async (kind) => ({ data: kind === 'products' ? product : kind === 'categories' ? category : brand }),
    create: async () => ({ data: { cleanupPending: false } }), update: async () => ({ data: { cleanupPending: false } }), remove: async () => ({ data: { cleanupPending: false } }), ...overrides }
}
function show(Page, path, api, props = {}) {
  const client = new query.QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false, gcTime: 0 } } })
  return render(h(query.QueryClientProvider, { client }, h(router.MemoryRouter, { initialEntries: [path] }, h(router.Routes, null,
    ...['/admin/products', '/admin/products/new', '/admin/products/:id/edit', '/admin/categories', '/admin/categories/new', '/admin/categories/:id/edit', '/admin/brands', '/admin/brands/new', '/admin/brands/:id/edit'].map((route) => h(router.Route, { key: route, path: route, element: h(Page, { api, ...props }) })),
  ))))
}

test('catalog admin transport uses JSON, bounded multipart and versioned delete', async () => {
  const calls = []
  const client = { get: async (...args) => { calls.push(['get', ...args]); return { data: { data: {} } } }, post: async (...args) => { calls.push(['post', ...args]); return { data: { data: {} } } }, put: async (...args) => { calls.push(['put', ...args]); return { data: { data: {} } } }, delete: async (...args) => { calls.push(['delete', ...args]); return { data: { data: {} } } } }
  const api = apiModule.createAdminApi(client)
  const file = new File(['a'], 'a.jpg', { type: 'image/jpeg' })
  await api.list('products', 2)
  await api.create('brands', { name: 'Press' })
  await api.create('categories', { name: 'Coats' }, [file])
  await api.update('products', '1', { version: '2', images: [{ uploadIndex: 0 }] }, [file])
  await api.remove('products', '1', '2')
  assert.equal(calls[0][1], '/admin/products')
  assert.deepEqual(calls[0][2].params, { page: 2, pageSize: 24 })
  assert.deepEqual(calls[1][2], { name: 'Press' })
  assert.equal(calls[2][2].get('data'), '{"name":"Coats"}')
  assert.equal(calls[2][2].getAll('images').length, 1)
  assert.deepEqual(JSON.parse(calls[3][2].get('data')).images, [{ uploadIndex: 0 }])
  assert.deepEqual(calls[4], ['delete', '/admin/products/1', { data: { version: '2' } }])
  assert.throws(() => apiModule.multipart(null, null))
})

test('catalog admin validation enforces exact currency, text, image, and discount bounds', () => {
  assert.equal(validation.priceToMinor('10.05'), 1005)
  assert.equal(validation.priceToMinor('0'), null)
  assert.equal(validation.priceToMinor('1.234'), null)
  assert.equal(validation.priceToMinor('90071992547409.92'), null)
  assert.equal(validation.minorToPrice(1005), '10.05')
  assert.equal(validation.validDiscount('100'), true)
  assert.equal(validation.validDiscount('100.01'), false)
  assert.equal(validation.validText('  ', 5), false)
  assert.equal(validation.fileError(new File(['x'], 'x.exe', { type: 'image/png' })), 'Use JPEG, PNG, or WebP images with matching file types.')
  assert.ok(validation.fileError(new File(['x'], 'x.png', { type: 'image/jpeg' })))
})

test('catalog admin list confirms deletion, sends version and reports reference conflict', async () => {
  const calls = []
  const api = fixture({ remove: async (...args) => { calls.push(args); throw Object.assign(new Error('in use'), { code: 'RESOURCE_IN_USE', status: 409 }) } })
  show(listModule.ResourceList, '/admin/categories', api, { kind: 'categories' })
  const user = userEvent.setup()
  await screen.findByRole('heading', { name: 'Coats' })
  const deleteButton = screen.getByRole('button', { name: /Delete Coats/ })
  await user.click(deleteButton)
  assert.equal(document.activeElement, screen.getByRole('heading', { name: 'Delete Coats?' }))
  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  assert.equal(document.activeElement, deleteButton)
  await user.click(deleteButton)
  assert.equal(calls.length, 0)
  await user.click(screen.getByRole('button', { name: 'Confirm delete' }))
  assert.ok(await screen.findByText(/used by a product/))
  assert.deepEqual(calls, [['categories', '2', '1']])
})

test('catalog admin lists display empty, retry and unauthorized states', async () => {
  let view = show(listModule.ResourceList, '/admin/products', fixture({ list: async () => envelope([]) }), { kind: 'products' })
  assert.ok(await screen.findByText('No products on this page'))
  view.unmount()
  view = show(listModule.ResourceList, '/admin/products', fixture({ list: async () => { throw Object.assign(new Error(), { code: 'FORBIDDEN', status: 403 }) } }), { kind: 'products' })
  assert.ok(await screen.findByText(/do not have permission/))
  view.unmount()
  view = show(listModule.ResourceList, '/admin/products', fixture({ list: async () => { throw Object.assign(new Error(), { code: 'AUTH_REQUIRED', status: 401 }) } }), { kind: 'products' })
  assert.ok(await screen.findByRole('link', { name: 'Admin sign in' }))
  view.unmount()
  show(listModule.ResourceList, '/admin/products', fixture({ list: async () => { throw new Error('offline') } }), { kind: 'products' })
  assert.ok(await screen.findByRole('button', { name: 'Try again' }))
})

test('catalog category creation validates inputs and submits a file', async () => {
  const calls = []
  const api = fixture({ create: async (...args) => { calls.push(args); return { data: { cleanupPending: false } } } })
  show(categoryModule.default, '/admin/categories/new', api)
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Add category' }))
  assert.ok(screen.getByText('Enter a name of up to 255 characters.'))
  assert.equal(document.activeElement.id, 'classification-name')
  await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Knitwear')
  await user.upload(screen.getByLabelText('Category image'), new File(['image'], 'knit.png', { type: 'image/png' }))
  await user.click(screen.getByRole('button', { name: 'Add category' }))
  await waitFor(() => assert.equal(calls.length, 1))
  assert.equal(calls[0][0], 'categories')
  assert.deepEqual(calls[0][1], { name: 'Knitwear' })
  assert.equal(calls[0][2][0].name, 'knit.png')
})

test('catalog category edit preserves user input on stale version and requests reconciliation', async () => {
  const calls = []
  const api = fixture({ update: async (...args) => { calls.push(args); throw Object.assign(new Error(), { code: 'EDIT_CONFLICT', status: 409 }) } })
  show(categoryModule.default, '/admin/categories/2/edit', api)
  const user = userEvent.setup()
  const name = await screen.findByRole('textbox', { name: 'Name' })
  await user.clear(name)
  await user.type(name, 'Changed name')
  await user.click(screen.getByRole('button', { name: 'Save changes' }))
  assert.ok(await screen.findByText(/changed since you opened it/))
  assert.ok(screen.getByRole('button', { name: 'Reload latest version' }))
  assert.equal(name.value, 'Changed name')
  assert.deepEqual(calls[0].slice(0, 3), ['categories', '2', { name: 'Changed name', version: '1' }])
  assert.equal(calls.length, 1)
})

test('catalog brand creation uses the image-free request contract', async () => {
  const calls = []
  show(brandModule.default, '/admin/brands/new', fixture({ create: async (...args) => { calls.push(args); return { data: { cleanupPending: false } } } }))
  const user = userEvent.setup()
  await user.type(screen.getByRole('textbox', { name: 'Name' }), 'New brand')
  await user.click(screen.getByRole('button', { name: 'Add brand' }))
  await waitFor(() => assert.equal(calls.length, 1))
  assert.deepEqual(calls[0], ['brands', { name: 'New brand' }, []])
  assert.ok(await screen.findByText('Brand saved.'))
})

test('catalog product and classification lists page without assuming the first page is complete', async () => {
  const calls = []
  const api = fixture({ list: async (kind, page) => { calls.push([kind, page]); return envelope(page === 1 ? [category] : [], page, 25) } })
  show(listModule.ResourceList, '/admin/categories', api, { kind: 'categories' })
  const user = userEvent.setup()
  await screen.findByRole('heading', { name: 'Coats' })
  await user.click(screen.getByRole('button', { name: 'Next' }))
  assert.ok(await screen.findByText('No categories on this page'))
  assert.deepEqual(calls, [['categories', 1], ['categories', 2]])
  await user.click(screen.getByRole('button', { name: 'Previous' }))
  assert.ok(await screen.findByRole('heading', { name: 'Coats' }))
})

test('catalog product edit preserves unavailable variants and sends ordered image manifest with version', async () => {
  const calls = []
  const api = fixture({ update: async (...args) => { calls.push(args); return { data: { cleanupPending: false } } } })
  show(productModule.default, '/admin/products/1/edit', api)
  const user = userEvent.setup()
  await screen.findByDisplayValue('Jacket')
  const variants = screen.getAllByRole('group', { name: /Variant/ })
  assert.equal(within(variants[1]).getByRole('checkbox', { name: 'Available' }).checked, false)
  await user.click(screen.getByRole('button', { name: 'Move image 2 earlier' }))
  await user.upload(screen.getByLabelText('Add images'), new File(['x'], 'front.jpg', { type: 'image/jpeg' }))
  await user.click(screen.getByRole('button', { name: 'Save changes' }))
  await waitFor(() => assert.equal(calls.length, 1))
  const [, id, body, files] = calls[0]
  assert.equal(id, '1')
  assert.equal(body.version, '4')
  assert.equal(body.priceMinor, 12000)
  assert.deepEqual(body.images, [{ imageId: '10' }, { imageId: '9' }, { uploadIndex: 0 }])
  assert.deepEqual(body.variants[1], { color: 'Red', size: 'S', isAvailable: false })
  assert.equal(files[0].name, 'front.jpg')
})

test('catalog product form validates images and duplicate variants before submitting', async () => {
  const calls = []
  show(productModule.default, '/admin/products/new', fixture({ create: async (...args) => { calls.push(args) } }))
  const user = userEvent.setup()
  await screen.findByRole('option', { name: 'Coats' })
  await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Shirt')
  await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Cotton')
  await user.selectOptions(screen.getByRole('combobox', { name: 'Category' }), '2')
  await user.selectOptions(screen.getByRole('combobox', { name: 'Brand' }), '3')
  await user.type(screen.getByRole('textbox', { name: 'Price (EGP)' }), '25')
  await user.click(screen.getByRole('button', { name: 'Add variant' }))
  await user.click(screen.getByRole('button', { name: 'Add variant' }))
  for (const input of screen.getAllByLabelText('Color')) await user.type(input, 'Black')
  for (const input of screen.getAllByLabelText('Size')) await user.type(input, 'M')
  await user.click(screen.getByRole('button', { name: 'Add product' }))
  assert.ok(screen.getByText(/one to four images/))
  assert.ok(screen.getByText(/unique nonempty/))
  assert.equal(calls.length, 0)
})

test('catalog product creation submits ordered uploads and canonical data', async () => {
  const calls = []
  show(productModule.default, '/admin/products/new', fixture({ create: async (...args) => { calls.push(args); return { data: { cleanupPending: false } } } }))
  const user = userEvent.setup()
  await screen.findByRole('option', { name: 'Coats' })
  await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Shirt')
  await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Cotton')
  await user.selectOptions(screen.getByRole('combobox', { name: 'Category' }), '2')
  await user.selectOptions(screen.getByRole('combobox', { name: 'Brand' }), '3')
  await user.type(screen.getByRole('textbox', { name: 'Price (EGP)' }), '25.40')
  await user.upload(screen.getByLabelText('Add images'), [new File(['a'], 'main.png', { type: 'image/png' }), new File(['b'], 'back.jpg', { type: 'image/jpeg' })])
  await user.click(screen.getByRole('button', { name: 'Add product' }))
  await waitFor(() => assert.equal(calls.length, 1))
  assert.equal(calls[0][0], 'products')
  assert.equal(calls[0][1].priceMinor, 2540)
  assert.deepEqual(calls[0][1].variants, [])
  assert.equal(Object.hasOwn(calls[0][1], 'images'), false)
  assert.deepEqual(calls[0][2].map((file) => file.name), ['main.png', 'back.jpg'])
})

test('catalog admin form accessibility markup has no axe violations excluding JSDOM contrast', async () => {
  show(productModule.default, '/admin/products/1/edit', fixture())
  await screen.findByDisplayValue('Jacket')
  await screen.findByRole('option', { name: 'Coats' })
  await screen.findByRole('option', { name: 'Press' })
  const result = await axeModule.default.run(document.body, { rules: { 'color-contrast': { enabled: false } } })
  assert.deepEqual(result.violations.map((entry) => entry.id), [])
})

test('catalog admin list accessibility markup has no axe violations excluding JSDOM contrast', async () => {
  show(listModule.ResourceList, '/admin/products', fixture(), { kind: 'products' })
  await screen.findByRole('heading', { name: 'Jacket' })
  const result = await axeModule.default.run(document.body, { rules: { 'color-contrast': { enabled: false } } })
  assert.deepEqual(result.violations.map((entry) => entry.id), [])
})
