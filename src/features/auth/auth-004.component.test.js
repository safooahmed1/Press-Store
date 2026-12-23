import assert from 'node:assert/strict'
import { after, afterEach, test } from 'node:test'
import { JSDOM } from 'jsdom'
import { createServer } from 'vite'

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' })
Object.assign(globalThis, {
  window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement,
  Node: dom.window.Node, MutationObserver: dom.window.MutationObserver, getComputedStyle: dom.window.getComputedStyle,
  IS_REACT_ACT_ENVIRONMENT: true,
})
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: dom.window.navigator })
window.HTMLCanvasElement.prototype.getContext = () => null

const vite = await createServer({ root: process.cwd(), logLevel: 'silent', server: { middlewareMode: true } })
const [react, query, router, testing, userEventModule, pages, hooks, fixtures, axeModule, landing] = await Promise.all([
  import('react'), import('@tanstack/react-query'), import('react-router-dom'), import('@testing-library/react'),
  import('@testing-library/user-event'), vite.ssrLoadModule('/src/features/auth/pages/AuthPages.jsx'),
  vite.ssrLoadModule('/src/features/auth/hooks/use-auth.js'), vite.ssrLoadModule('/src/features/auth/tests/fixtures/auth-fixtures.js'), import('axe-core'),
  vite.ssrLoadModule('/src/features/admin-dashboard/navigation/AdminLanding.jsx'),
])
const { createElement } = react
const { QueryClient, QueryClientProvider } = query
const { MemoryRouter } = router
const { cleanup, fireEvent, render, screen, waitFor } = testing
const userEvent = userEventModule.default
const axe = axeModule.default?.run ? axeModule.default : axeModule

function renderPage(Page, api, initialEntries = ['/login']) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { gcTime: 0 } } })
  return render(createElement(QueryClientProvider, { client }, createElement(hooks.AuthApiProvider, { api },
    createElement(MemoryRouter, { initialEntries }, createElement(Page)),
  )))
}

afterEach(() => cleanup())
after(async () => { cleanup(); await vite.close(); dom.window.close() })

test('AUTH-004 validates Egyptian phone input and moves focus to the first invalid field', async () => {
  renderPage(pages.RegisterPage, fixtures.createAuthFixtureApi())
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  assert.equal(document.activeElement, screen.getByLabelText(/First name/))
  assert.equal(screen.getByText('Enter your first name.').getAttribute('role'), 'alert')
  await user.type(screen.getByLabelText(/First name/), 'Amina')
  await user.type(screen.getByLabelText(/Last name/), 'Ali')
  await user.type(screen.getByLabelText(/Phone number/), '+971501234567')
  await user.type(screen.getByLabelText(/Password/), fixtures.fixturePassword)
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  assert.equal(document.activeElement, screen.getByLabelText(/Phone number/))
})

test('AUTH-004 keeps credentials safe, reports failures, and exposes accessible auth markup', async () => {
  renderPage(pages.CustomerLoginPage, fixtures.createAuthFixtureApi())
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/Phone number/), '01012345678')
  await user.type(screen.getByLabelText(/Password/), 'incorrect-password')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  assert.match((await screen.findByRole('alert')).textContent, /incorrect/)
  assert.equal(screen.getByLabelText(/Phone number/).value, '01012345678')
  const results = await axe.run(document.body)
  assert.deepEqual(results.violations, [])
})

test('AUTH-004 shows a safe account sign-in action when the session is absent', async () => {
  renderPage(pages.AccountPage, fixtures.createAuthFixtureApi(), ['/account'])
  assert.equal((await screen.findByRole('link', { name: 'Go to sign in' })).getAttribute('href'), '/login')
})

for (const [name, page, method] of [
  ['registration', pages.RegisterPage, 'registerCustomer'],
  ['customer login', pages.CustomerLoginPage, 'loginCustomer'],
  ['admin login', pages.AdminLoginPage, 'loginAdmin'],
]) {
  test(`AUTH-004 ${name} rejects invalid passwords and submits valid Unicode input unchanged`, async () => {
    const api = fixtures.createAuthFixtureApi()
    const submitted = []
    api[method] = async (payload) => { submitted.push(payload); return {} }

    renderPage(page, api)
    const user = userEvent.setup()
    if (method === 'registerCustomer') {
      await user.type(screen.getByLabelText(/First name/), 'Amina')
      await user.type(screen.getByLabelText(/Last name/), 'Ali')
    }
    await user.type(screen.getByLabelText(/Phone number/), '01012345678')
    const password = screen.getByLabelText(/Password/)
    const submit = screen.getByRole('button', { name: method === 'registerCustomer' ? 'Create account' : 'Sign in' })
    for (const invalid of ['a'.repeat(14), '😀'.repeat(129), 'a'.repeat(15) + '\uD800']) {
      fireEvent.change(password, { target: { value: invalid } })
      await user.click(submit)
      const alert = screen.getByText('Use a password between 15 and 128 characters.')
      assert.equal(alert.getAttribute('role'), 'alert')
      assert.equal(document.activeElement, password)
      assert.ok(password.getAttribute('aria-describedby').split(' ').includes(alert.id))
      assert.equal(submitted.length, 0)
    }

    const original = method === 'registerCustomer' ? ' ' + '😀'.repeat(126) + ' ' : ' ' + 'e\u0301'.repeat(6) + '😀 '
    fireEvent.change(password, { target: { value: original } })
    await user.click(submit)
    await waitFor(() => assert.equal(submitted.length, 1))
    assert.equal(submitted[0].password, original)
  })
}


test('AUTH-005 admin landing requires a fresh admin session and offers sign-in after denial', async () => {
  const api = { getAdminSession: async () => { throw Object.assign(new Error('Expired'), { code: 'AUTH_REQUIRED' }) } }
  renderPage(landing.default, api, ['/admin'])
  assert.equal((await screen.findByRole('link', { name: 'Go to admin sign in' })).getAttribute('href'), '/admin/login')
  assert.equal(screen.queryByRole('button', { name: 'Sign out' }), null)
})

test('AUTH-005 admin landing retries session verification and keeps sign-out retry available after failure', async () => {
  let reads = 0
  let logsOut = 0
  const api = {
    getAdminSession: async () => {
      if (++reads === 1) throw new Error('Session temporarily unavailable')
      return { admin: { adminId: '1' } }
    },
    logoutAdmin: async () => {
      logsOut++
      throw new Error('Logout temporarily unavailable')
    },
  }
  renderPage(landing.default, api, ['/admin'])
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Try again' }))
  await user.click(await screen.findByRole('button', { name: 'Sign out' }))
  assert.match((await screen.findByRole('alert')).textContent, /Sign out failed/)
  assert.ok(screen.getByRole('button', { name: 'Sign out' }))
  assert.equal(screen.queryByRole('link', { name: 'Go to admin sign in' }), null)
  assert.equal(logsOut, 1)
})
