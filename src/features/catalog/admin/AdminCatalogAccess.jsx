import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '../../../shared/ui/primitives/Button.jsx'
import { adminApi } from './admin-api.js'

const authManifests = import.meta.glob('../../auth/manifest.js', { eager: true })
const hasAdminLogin = Object.values(authManifests).some(({ feature }) =>
  feature?.routes?.some(({ path }) => path === '/admin/login'))

function accessFailure(error) {
  if (error?.status === 403 || error?.code === 'FORBIDDEN') return 'forbidden'
  if (error?.status === 401 || error?.code === 'AUTH_REQUIRED') return 'signed-out'
  return null
}

function AccessStatus({ status, retry, loginAvailable }) {
  const alert = useRef(null)

  useEffect(() => {
    alert.current?.focus()
  }, [status])

  return (
    <main id="main-content" className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-title font-extrabold">Catalog administration</h1>
      {status === 'loading' ? (
        <p role="status" className="mt-4 text-muted">Checking your admin session…</p>
      ) : (
        <div role="alert" ref={alert} tabIndex={-1} className="mt-6 grid justify-items-start gap-3 border-s-4 border-signal-red bg-surface p-5">
          {status === 'signed-out' && (
            <>
              <p>Sign in as an admin to continue.</p>
              {loginAvailable && <Link to="/admin/login" className="inline-flex min-h-11 items-center underline">Admin sign in</Link>}
            </>
          )}
          {status === 'forbidden' && <p>You do not have permission to access this page.</p>}
          {status === 'unavailable' && (
            <>
              <p>Could not verify your admin session.</p>
              <Button variant="quiet" onClick={retry}>Try again</Button>
            </>
          )}
        </div>
      )}
    </main>
  )
}

function AuthorizedCatalog({ api, children, onDenied }) {
  const parent = useQueryClient()
  // Private queries and mutation variables live only for this authorized page visit.
  const [client] = useState(() => new QueryClient({ defaultOptions: parent.getDefaultOptions() }))
  const active = useRef(true)

  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
      // React can immediately remount effects in development Strict Mode.
      queueMicrotask(() => {
        if (!active.current) client.clear()
      })
    }
  }, [client])

  const protectedApi = Object.fromEntries(['list', 'detail', 'create', 'update', 'remove'].map((method) => [
    method,
    async (...args) => {
      if (!active.current) throw new Error('Catalog access ended')
      try {
        const result = await api[method](...args)
        if (!active.current) throw new Error('Catalog access ended')
        return result
      } catch (error) {
        const denied = accessFailure(error)
        if (active.current && denied) {
          active.current = false
          onDenied(denied)
        }
        throw error
      }
    },
  ]))

  return <QueryClientProvider client={client}>{children(protectedApi)}</QueryClientProvider>
}

function CatalogSession({ api, entryKey, loginAvailable, children }) {
  const [denied, setDenied] = useState(null)
  const session = useQuery({
    queryKey: ['catalog-admin-session', entryKey],
    queryFn: async ({ signal }) => {
      const result = await api.session(signal)
      if (typeof result?.data?.admin?.adminId !== 'string' || !result.data.admin.adminId) {
        throw new Error('Invalid admin session response')
      }
      return true
    },
    retry: false,
    gcTime: 0,
    networkMode: 'always',
    refetchOnReconnect: false,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
  })

  const status = denied || (session.isFetching || session.isPending ? 'loading'
    : session.isError ? accessFailure(session.error) || 'unavailable' : null)

  if (status) return <AccessStatus status={status} loginAvailable={loginAvailable} retry={() => session.refetch()} />
  return <AuthorizedCatalog api={api} onDenied={setDenied}>{children}</AuthorizedCatalog>
}

export function AdminCatalogAccess({ api = adminApi, loginAvailable = hasAdminLogin, children }) {
  const { key } = useLocation()
  return <CatalogSession key={key} entryKey={key} api={api} loginAvailable={loginAvailable}>{children}</CatalogSession>
}
