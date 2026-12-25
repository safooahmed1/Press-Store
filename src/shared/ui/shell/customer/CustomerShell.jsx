import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../../api/http-client.js'
import { shouldRetryQuery } from '../../../api/query-client.js'
import { CustomerFooter } from './CustomerFooter.jsx'
import { CustomerLayout } from './CustomerLayout.jsx'
import { CustomerNavbar } from './CustomerNavbar.jsx'

function PublicContactFooter() {
  const contact = useQuery({
    queryKey: ['settings', 'public-contact'],
    queryFn: async ({ signal }) => (await apiClient.get('/settings/public-contact', { signal })).data.data,
    retry: (count, error) => error?.code !== 'SETTINGS_UNAVAILABLE' && shouldRetryQuery(count, error),
    refetchOnWindowFocus: true,
  })

  return <CustomerFooter contact={contact.isSuccess ? contact.data : undefined}
    contactStatus={contact.isPending && contact.isFetching ? 'loading' : 'ready'} />
}

export function CustomerShell({ session, cartCount = 0, contact, contactStatus, children }) {
  const hasContactOverride = contact !== undefined || contactStatus !== undefined
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <CustomerNavbar session={session} cartCount={cartCount} />
      <main id="main-content" className="flex-1 py-8 sm:py-12" tabIndex="-1">
        <CustomerLayout>{children}</CustomerLayout>
      </main>
      {hasContactOverride ? <CustomerFooter contact={contact} contactStatus={contactStatus} /> : <PublicContactFooter />}
    </div>
  )
}
