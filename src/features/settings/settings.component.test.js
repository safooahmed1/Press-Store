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
window.HTMLCanvasElement.prototype.getContext = () => null

const vite = await createServer({ root: process.cwd(), logLevel: 'silent', server: { middlewareMode: true } })
const [{ createElement: h }, { MemoryRouter }, { QueryClient, QueryClientProvider }, testing, user, page, axeModule] = await Promise.all([
  import('react'), import('react-router-dom'), import('@tanstack/react-query'),
  import('@testing-library/react'), import('@testing-library/user-event'),
  vite.ssrLoadModule('/src/features/settings/SettingsPage.jsx'), import('axe-core'),
])
const { render, screen, waitFor, cleanup } = testing
afterEach(cleanup)
after(async () => { cleanup(); await vite.close(); dom.window.close() })

const saved = {
  storeName: 'Press Store', storePhone: '+201012345678', whatsappPhone: '+201112345678',
  walletEgNumber: '+201212345678', instaPayNumber: '+201512345678',
  socialLinks: { instagram: 'https://www.instagram.com/press' }, version: 4,
}
const failure = (status, code) => Object.assign(new Error(code), { status, code })
function show(api) {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: 0, retry: false } } })
  return render(h(QueryClientProvider, { client }, h(MemoryRouter, { initialEntries: ['/admin/settings'] }, h(page.default, { api }))))
}

test('settings validates fields, sends the loaded version and displays the saved values', async () => {
  let sent
  show({ load: async () => saved, save: async (input) => {
    sent = input
    return { ...input, walletEgNumber: '+201012345678', version: 5 }
  } })
  const actions = user.default.setup()
  const wallet = await screen.findByLabelText(/Wallet EG number/)
  await actions.clear(wallet)
  await actions.click(screen.getByRole('button', { name: 'Save changes' }))
  assert.equal(sent, undefined)
  assert.equal(document.activeElement, wallet)
  assert.equal(wallet.getAttribute('aria-invalid'), 'true')
  await actions.type(wallet, '01012345678')
  await actions.clear(screen.getByLabelText('Instagram'))
  await actions.click(screen.getByRole('button', { name: 'Save changes' }))
  await screen.findByText('Settings saved.')
  assert.equal(sent.version, 4)
  assert.equal(sent.instaPayNumber, saved.instaPayNumber)
  assert.deepEqual(sent.socialLinks, {})
  assert.equal(wallet.value, '+201012345678')
})

test('settings explicitly offers setup after a 503 and submits version zero on initial save', async () => {
  let sent
  show({ load: async () => { throw failure(503, 'SETTINGS_UNAVAILABLE') }, save: async (input) => {
    sent = input
    return { ...input, version: 1 }
  } })
  const actions = user.default.setup()
  assert.ok(await screen.findByText('Store settings are currently unavailable.'))
  assert.equal(screen.queryByLabelText(/Store name/), null)
  await actions.click(screen.getByRole('button', { name: 'Set up store settings' }))
  await actions.type(screen.getByLabelText(/Store name/), saved.storeName)
  for (const label of ['Store phone', 'WhatsApp phone', 'Wallet EG number', 'InstaPay number']) {
    await actions.type(screen.getByLabelText(new RegExp(label)), '01012345678')
  }
  await actions.click(screen.getByRole('button', { name: 'Create settings' }))
  await screen.findByText('Settings saved.')
  assert.equal(sent.version, 0)
})

test('settings conflict keeps edits and reloads changes to untouched fields before resubmission', async () => {
  let reads = 0
  const requests = []
  const latest = { ...saved, version: 5, whatsappPhone: '+201212345678', storeName: 'Other editor' }
  show({ load: async () => ++reads === 1 ? saved : latest, save: async (input) => {
    requests.push(input)
    if (requests.length === 1) throw failure(409, 'EDIT_CONFLICT')
    return { ...input, version: 6 }
  } })
  const actions = user.default.setup()
  const name = await screen.findByLabelText(/Store name/)
  await actions.clear(name)
  await actions.type(name, 'My edit')
  await actions.click(screen.getByRole('button', { name: 'Save changes' }))
  await screen.findByText(/Settings changed since/)
  assert.equal(name.value, 'My edit')
  assert.ok(screen.getByRole('button', { name: 'Save changes' }).disabled)
  await actions.click(screen.getByRole('button', { name: 'Reload latest settings' }))
  await screen.findByText('Saved value: Other editor')
  assert.equal(name.value, 'My edit')
  assert.equal(screen.getByLabelText(/WhatsApp phone/).value, latest.whatsappPhone)
  await actions.click(screen.getByRole('button', { name: 'Save changes' }))
  await screen.findByText('Settings saved.')
  assert.equal(requests[1].version, 5)
})

test('settings hides private values on denied reads or expired saves', async () => {
  const view = show({ load: async () => { throw failure(403, 'FORBIDDEN') } })
  await screen.findByRole('alert')
  assert.equal(screen.queryByLabelText(/Wallet EG number/), null)
  view.unmount()
  show({ load: async () => saved, save: async () => { throw failure(401, 'AUTH_REQUIRED') } })
  const actions = user.default.setup()
  await actions.click(await screen.findByRole('button', { name: 'Save changes' }))
  assert.equal((await screen.findByRole('link', { name: 'Admin sign in' })).getAttribute('href'), '/admin/login')
  assert.equal(screen.queryByLabelText(/Wallet EG number/), null)
})

test('settings form labels and regions pass automated accessibility checks', async () => {
  show({ load: async () => saved })
  await waitFor(() => assert.equal(screen.getByLabelText(/Store name/).value, saved.storeName))
  const axe = axeModule.default
  const result = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })
  assert.deepEqual(result.violations.map(({ id }) => id), [])
})
