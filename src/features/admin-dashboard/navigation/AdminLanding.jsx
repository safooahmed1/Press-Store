import { Link, useNavigate } from 'react-router-dom'
import { useAdminLogout, useAdminSession } from '../../auth/hooks/use-auth.js'
import { Button } from '../../../shared/ui/primitives/index.js'
import { AsyncBoundary } from '../../../shared/ui/states/index.js'

export default function AdminLanding() {
  const session = useAdminSession({ refetchOnMount: 'always', refetchOnWindowFocus: 'always' })
  const logout = useAdminLogout()
  const navigate = useNavigate()
  const denied = session.error?.code === 'FORBIDDEN'
  const signedOut = session.error?.code === 'AUTH_REQUIRED'

  let content
  if (session.isFetching) {
    content = <AsyncBoundary status="loading" />
  } else if (denied || signedOut) {
    content = <>
      <p role="alert" className="text-muted">
        {denied ? 'This area is reserved for the store administrator.' : 'Sign in again to continue.'}
      </p>
      <Link className="w-fit font-semibold underline underline-offset-4" to="/admin/login">Go to admin sign in</Link>
    </>
  } else if (session.error || !session.data?.admin?.adminId) {
    content = <AsyncBoundary status="error" errorMessage="We couldn’t verify your admin session."
      requestId={session.error?.requestId} onRetry={() => session.refetch()} />
  } else {
    content = <>
      {logout.isError && <p role="alert" className="text-muted">Sign out failed. Try again.</p>}
      <Button className="w-fit" variant="quiet" pending={logout.isPending} pendingLabel="Signing out"
        onClick={() => logout.mutate(undefined, { onSuccess: () => navigate('/admin/login', { replace: true }) })}>
        Sign out
      </Button>
    </>
  }

  return <main className="min-h-screen bg-canvas px-[var(--press-gutter)] py-12 text-ink md:py-20">
    <section className="mx-auto grid w-full max-w-xl gap-6 border-t border-line pt-8">
      <h1 className="font-display text-title font-black tracking-[-0.065em]">Store administration</h1>
      {content}
    </section>
  </main>
}
