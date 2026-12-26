import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '../../../shared/ui/primitives/index.js'
import { AsyncBoundary } from '../../../shared/ui/states/AsyncBoundary.jsx'
import { FormActions } from './HomepageForms.jsx'

export function Pagination({ page, pages, setPage, label, disabled }) {
  if (pages <= 1 && page <= 1) return null
  return <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
    <Button variant="quiet" disabled={disabled || page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
    <span className="text-sm text-muted">Page {page} of {Math.max(pages, 1)}</span>
    <Button variant="quiet" disabled={disabled || page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
  </nav>
}

export function CuratedSelection({ kind, title, savedIds, version, api, run, busy, disabled, onClose, onDenied }) {
  const [selected, setSelected] = useState(() => new Map(savedIds.map((id) => [id, null])))
  const [page, setPage] = useState(1)
  const products = useQuery({
    queryKey: ['homepage-admin-products', page],
    queryFn: async ({ signal }) => {
      try { return await api.products(page, signal) } catch (error) {
        onDenied(error)
        throw error
      }
    },
    retry: false,
    gcTime: 0,
  })
  const visible = products.data?.data.items ?? []
  const meta = products.data?.meta

  function toggle(id, name) {
    setSelected((previous) => {
      const next = new Map(previous)
      if (next.has(id)) next.delete(id)
      else if (next.size < 8) next.set(id, name)
      return next
    })
  }

  return (
    <form aria-label={`Edit ${title}`} onSubmit={(event) => {
      event.preventDefault()
      void run(() => api.saveSelection(kind, { productIds: [...selected.keys()], version }), `${title} saved.`)
    }}>
      <fieldset disabled={busy || disabled} className="grid min-w-0 gap-4">
        <div aria-live="polite" className="text-sm font-semibold">{selected.size} of 8 selected</div>
        {selected.size > 0 && <ul aria-label="Selected products" className="flex flex-wrap gap-2">
          {[...selected].map(([id, name]) => {
            const label = name ?? visible.find((product) => product.productId === id)?.name ?? `Product #${id}`
            return <li key={id} className="min-w-0">
              <Button variant="quiet" className="max-w-full wrap-anywhere" aria-label={`Remove ${label}`} onClick={() => toggle(id)}>{label} ×</Button>
            </li>
          })}
        </ul>}
        <AsyncBoundary status={products.isPending ? 'loading' : products.isError ? 'error' : 'success'}
          errorMessage="Could not load the catalog." onRetry={() => products.refetch()}>
          {visible.length ? (
            <ul className="grid gap-px border border-line bg-line sm:grid-cols-2">
              {visible.map((product) => (
                <li key={product.productId} className="min-w-0 bg-canvas">
                  <label className="flex min-h-11 items-center gap-3 px-3 py-2 text-sm">
                    <input type="checkbox" checked={selected.has(product.productId)}
                      disabled={selected.size >= 8 && !selected.has(product.productId)}
                      onChange={() => toggle(product.productId, product.name)} />
                    <span className="wrap-anywhere">{product.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">No products on this page.</p>}
        </AsyncBoundary>
        {meta && <Pagination page={page} pages={Math.ceil(meta.total / meta.pageSize)} setPage={setPage} label="Catalog product pages" disabled={busy} />}
        <FormActions label={`Save ${title}`} busy={busy} onClose={onClose} />
      </fieldset>
    </form>
  )
}
