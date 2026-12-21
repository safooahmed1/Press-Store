import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { after, afterEach, test } from 'node:test'
import { JSDOM } from 'jsdom'
import { createServer } from 'vite'

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' })
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, FormData: dom.window.FormData, File: dom.window.File, MutationObserver: dom.window.MutationObserver, getComputedStyle: dom.window.getComputedStyle, IS_REACT_ACT_ENVIRONMENT: true })
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: dom.window.navigator })
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
window.HTMLCanvasElement.prototype.getContext = () => null
const vite = await createServer({ root: process.cwd(), logLevel: 'silent', server: { middlewareMode: true } })
const [React, testing, userModule, router, query, listModule, productModule, categoryModule, brandModule, apiModule, validation, axeModule, accessModule, productsModule] = await Promise.all([
  import('react'), import('@testing-library/react'), import('@testing-library/user-event'), import('react-router-dom'), import('@tanstack/react-query'),
  vite.ssrLoadModule('/src/features/catalog/admin/ResourceList.jsx'), vite.ssrLoadModule('/src/features/catalog/admin/ProductFormPage.jsx'),
  vite.ssrLoadModule('/src/features/catalog/admin/CategoriesPage.jsx'), vite.ssrLoadModule('/src/features/catalog/admin/BrandsPage.jsx'), vite.ssrLoadModule('/src/features/catalog/admin/admin-api.js'),
  vite.ssrLoadModule('/src/features/catalog/admin/admin-validation.js'), import('axe-core'),
  vite.ssrLoadModule('/src/features/catalog/admin/AdminCatalogAccess.jsx'),
  vite.ssrLoadModule('/src/features/catalog/admin/ProductsPage.jsx'),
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
  return { session: async () => ({ data: { admin: { adminId: '1' } } }),
    list: async (kind, page) => envelope(kind === 'products' ? [product] : kind === 'categories' ? [category] : [brand], page),
    detail: async (kind) => ({ data: kind === 'products' ? product : kind === 'categories' ? category : brand }),
    create: async () => ({ data: { cleanupPending: false } }), update: async () => ({ data: { cleanupPending: false } }), remove: async () => ({ data: { cleanupPending: false } }), ...overrides }
}
function show(Page, path, api, props = {}) {
  const client = new query.QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false, gcTime: 0 } } })
  const element = Page === listModule.ResourceList
    ? h(accessModule.AdminCatalogAccess, { api, loginAvailable: false }, (protectedApi) => h(Page, { ...props, api: protectedApi }))
    : h(Page, { api, ...props })
  return render(h(query.QueryClientProvider, { client }, h(router.MemoryRouter, { initialEntries: [path] }, h(router.Routes, null,
    ...['/admin/products', '/admin/products/new', '/admin/products/:id/edit', '/admin/categories', '/admin/categories/new', '/admin/categories/:id/edit', '/admin/brands', '/admin/brands/new', '/admin/brands/:id/edit'].map((route) => h(router.Route, { key: route, path: route, element })),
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
  const controller = new AbortController()
  await api.session(controller.signal)
  assert.deepEqual(calls[5], ['get', '/auth/admin/session', { signal: controller.signal }])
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
  assert.ok(await screen.findByText('Sign in as an admin to continue.'))
  assert.equal(screen.queryByRole('link', { name: 'Admin sign in' })?.getAttribute('href'), undefined)
  view.unmount()
  show(listModule.ResourceList, '/admin/products', fixture({ list: async () => { throw new Error('offline') } }), { kind: 'products' })
  assert.ok(await screen.findByRole('button', { name: 'Try again' }))
})

test('catalog category creation validates inputs and submits a file', async () => {
  const calls = []
  const api = fixture({ create: async (...args) => { calls.push(args); return { data: { cleanupPending: false } } } })
  show(categoryModule.default, '/admin/categories/new', api)
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Add category' }))
  assert.ok(screen.getByText('Enter a name of up to 255 characters.'))
  assert.equal(document.activeElement.id, 'classification-name')
  await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Knitwear')
  await user.upload(screen.getByLabelText('Category image'), new File(['image'], 'knit.png', { type: 'image/png' }))
  await user.click(await screen.findByRole('button', { name: 'Add category' }))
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
  await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'New brand')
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
  await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Shirt')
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
  await user.type(await screen.findByRole('textbox', { name: 'Name' }), 'Shirt')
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

const accessError = (status) => Object.assign(new Error('Access denied'), { status })

test('catalog protects all nine admin entry points before mounting catalog controls', async () => {
  for (const [path, Page] of [
    ['/admin/products', productsModule.default],
    ['/admin/products/new', productModule.default],
    ['/admin/products/1/edit', productModule.default],
    ['/admin/categories', categoryModule.default],
    ['/admin/categories/new', categoryModule.default],
    ['/admin/categories/2/edit', categoryModule.default],
    ['/admin/brands', brandModule.default],
    ['/admin/brands/new', brandModule.default],
    ['/admin/brands/3/edit', brandModule.default],
  ]) {
    let deny
    const requests = []
    const api = fixture({
      session: () => new Promise((resolve, reject) => { deny = reject }),
      list: async () => { requests.push('list'); return envelope([product]) },
      detail: async () => { requests.push('detail'); return { data: product } },
    })
    const view = show(Page, path, api)
    assert.match(screen.getByRole('status').textContent, /Checking your admin session/)
    assert.equal(screen.queryByRole('textbox'), null)
    assert.equal(screen.queryByRole('link'), null)
    await testing.act(async () => deny(accessError(403)))
    assert.match((await screen.findByRole('alert')).textContent, /do not have permission/)
    assert.equal(screen.queryByRole('button'), null)
    assert.deepEqual(requests, [])
    view.unmount()
  }
})

test('catalog retries a failed session check on request and requires a valid admin response', async () => {
  let calls = 0
  const api = fixture({
    session: async () => {
      calls += 1
      if (calls === 1) throw new Error('offline')
      return calls === 2 ? { data: {} } : { data: { admin: { adminId: '1' } } }
    },
  })
  show(brandModule.default, '/admin/brands/new', api)
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Try again' }))
  await user.click(await screen.findByRole('button', { name: 'Try again' }))
  assert.ok(await screen.findByRole('textbox', { name: /name/i }))
  assert.equal(calls, 3)
})

test('catalog signed-out recovery links to admin login when AUTH provides it', async () => {
  function Page({ api }) {
    return h(accessModule.AdminCatalogAccess, { api, loginAvailable: true }, () => h('p', null, 'Private'))
  }
  show(Page, '/admin/brands', fixture({ session: async () => { throw accessError(401) } }))
  assert.equal((await screen.findByRole('link', { name: 'Admin sign in' })).getAttribute('href'), '/admin/login')
  assert.equal(screen.queryByText('Private'), null)
})

test('catalog production page offers sign-in when the AUTH manifest is present', async () => {
  const authManifest = 'src/features/auth/manifest.js'
  const expected = existsSync(authManifest)
    ? (await vite.ssrLoadModule('/' + authManifest)).feature.routes.find(({ path }) => path === '/admin/login')?.path
    : undefined
  show(productsModule.default, '/admin/products', fixture({ session: async () => { throw accessError(401) } }))
  await screen.findByText('Sign in as an admin to continue.')
  assert.equal(screen.queryByRole('link', { name: 'Admin sign in' })?.getAttribute('href'), expected)
})

test('catalog hides the form and ignores late reads when a save returns 401', async () => {
  let completeRead
  let calls = 0
  const api = fixture({
    session: async () => ({ data: { admin: { adminId: '1' } } }),
    create: async () => { calls += 1; throw accessError(401) },
    list: async () => new Promise((resolve) => { completeRead = resolve }),
  })
  function Page({ api }) {
    return h(accessModule.AdminCatalogAccess, { api }, (protectedApi) => h(ConcurrentRequests, { api: protectedApi }))
  }
  function ConcurrentRequests({ api }) {
    const list = query.useQuery({ queryKey: ['admin-catalog', 'brands'], queryFn: () => api.list('brands') })
    const save = query.useMutation({ mutationFn: () => api.create('brands', { name: 'Coats' }),
      onSuccess: () => assert.fail('The denied save must not succeed') })
    return h('div', null, h('p', null, 'Private draft'), h('button', { onClick: () => save.mutate() }, 'Save'),
      list.data?.data.items.map((item) => item.name))
  }
  show(Page, '/admin/brands/new', api)
  await userEvent.setup().click(await screen.findByRole('button', { name: 'Save' }))
  assert.ok(await screen.findByText('Sign in as an admin to continue.'))
  await testing.act(async () => completeRead(envelope([brand])))
  assert.equal(calls, 1)
  assert.equal(screen.queryByText('Private draft'), null)
  assert.equal(screen.queryByText('Press'), null)
  assert.equal(screen.queryByRole('button'), null)
})

test('catalog removes the list and delete dialog after a forbidden delete', async () => {
  let calls = 0
  show(brandModule.default, '/admin/brands', fixture({
    remove: async () => { calls += 1; throw accessError(403) },
  }))
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: /Delete Press/ }))
  await user.click(screen.getByRole('button', { name: 'Confirm delete' }))
  assert.match((await screen.findByRole('alert')).textContent, /do not have permission/)
  assert.equal(screen.queryByText('Press'), null)
  assert.equal(screen.queryByRole('button'), null)
  assert.equal(calls, 1)
})

test('catalog rechecks the session on browser history navigation before showing cached content', async () => {
  let sessions = 0
  function Page({ api }) {
    const navigate = router.useNavigate()
    return h(React.Fragment, null,
      h('button', { onClick: () => navigate('/admin/brands/new') }, 'Next page'),
      h('button', { onClick: () => navigate(-1) }, 'Back in history'),
      h(brandModule.default, { api }))
  }
  show(Page, '/admin/brands', fixture({
    session: async () => {
      sessions += 1
      if (sessions === 3) throw accessError(401)
      return { data: { admin: { adminId: '1' } } }
    },
  }))
  const user = userEvent.setup()
  await screen.findByRole('heading', { name: 'Press' })
  await user.click(screen.getByRole('button', { name: 'Next page' }))
  await screen.findByRole('textbox', { name: /name/i })
  await user.click(screen.getByRole('button', { name: 'Back in history' }))
  const alert = await screen.findByRole('alert')
  assert.match(alert.textContent, /Sign in as an admin/)
  assert.equal(document.activeElement, alert)
  assert.equal(screen.queryByRole('heading', { name: 'Press' }), null)
  assert.equal(sessions, 3)
})


test('catalog detail loads through the session boundary in React Strict Mode', async () => {
  function Page({ api }) {
    return h(React.StrictMode, null, h(productModule.default, { api }))
  }
  show(Page, '/admin/products/1/edit', fixture())
  assert.equal((await screen.findByRole('textbox', { name: /name/i })).value, 'Jacket')
  assert.equal(screen.queryByRole('alert'), null)
})
