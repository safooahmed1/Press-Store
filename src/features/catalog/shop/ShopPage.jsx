import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { CustomerShell } from '../../../shared/ui/shell/customer/CustomerShell.jsx'
import { CollectionState } from '../../../shared/ui/states/CollectionState.jsx'
import { Button } from '../../../shared/ui/primitives/Button.jsx'
import { catalogApi } from './catalog-api.js'
import { CatalogImage } from './CatalogImage.jsx'
import { ProductPrice } from './ProductPrice.jsx'
import { ShopFilters } from './ShopFilters.jsx'
import { readShopQuery } from './shop-filters.js'

function ProductCard({ product }) {
  return (
    <article className="min-w-0">
      <Link to={`/products/${encodeURIComponent(product.productId)}`} className="group block text-ink no-underline">
        <div className="relative overflow-hidden bg-surface">
          <CatalogImage src={product.mainImageUrl} alt={product.name} className="transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transform-none" />
          {product.discountPercent > 0 ? <span className="absolute left-3 top-3 bg-canvas px-2 py-1 text-xs font-bold text-ink">{product.discountPercent}% off</span> : null}
        </div>
        <div className="grid gap-1 py-3">
          <h2 className="break-words text-base font-semibold group-hover:underline group-hover:underline-offset-4">{product.name}</h2>
          <ProductPrice product={product} className="text-sm" />
        </div>
      </Link>
    </article>
  )
}

export default function ShopPage({ api = catalogApi }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = readShopQuery(searchParams)
  const products = useQuery({
    queryKey: ['catalog', 'products', query],
    queryFn: ({ signal }) => api.products(query, signal),
    enabled: query !== null,
  })

  function reset() { setSearchParams(new URLSearchParams()) }
  function goToPage(page) {
    const next = new URLSearchParams(searchParams)
    if (page === 1) next.delete('page')
    else next.set('page', String(page))
    setSearchParams(next)
  }

  const result = products.data
  const page = result?.meta.page ?? Number(query?.page ?? 1)
  const pages = result ? Math.ceil(result.meta.total / result.meta.pageSize) : 0
  const state = products.isPending ? 'loading' : products.isError
    ? (products.error?.status === 401 || products.error?.status === 403 ? 'unauthorized' : 'error')
    : result.data.items.length ? 'success' : 'empty'

  return (
    <CustomerShell>
      <div className="grid gap-8 sm:gap-10">
        <header className="border-b border-line pb-6 sm:pb-8">
          <p className="mb-3 text-sm font-semibold text-muted">Press Store / Shop</p>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><h1 className="font-display text-title font-extrabold tracking-[-0.05em]">Shop</h1><p className="mt-3 max-w-xl text-muted">Find your next everyday piece.</p></div>
            {query && !products.isPending && !products.isError ? <p className="text-sm text-muted" role="status">{result.meta.total} {result.meta.total === 1 ? 'product' : 'products'}</p> : null}
          </div>
        </header>
        {query === null ? (
          <div className="grid justify-items-start gap-3 border-s-4 border-signal-red bg-surface p-5" role="alert">
            <h2 className="font-bold">This filter link is invalid.</h2><p className="text-sm text-muted">Clear the filters to browse the shop.</p><Button variant="quiet" onClick={reset}>Clear filters</Button>
          </div>
        ) : (
          <div className="grid items-start gap-7 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
            <ShopFilters key={searchParams.toString()} api={api} initial={query} onApply={setSearchParams} onReset={reset} />
            <div className="min-w-0">
              {products.error?.status === 422 ? <div role="alert" className="mb-4 grid justify-items-start gap-3 border-s-4 border-signal-red bg-surface p-5"><p>These filters could not be accepted.</p><Button variant="quiet" onClick={reset}>Clear filters</Button></div> : null}
              <CollectionState status={state} onRetry={() => products.refetch()} emptyTitle="No products found" emptyDescription="Try different filters or clear them to see more." emptyAction={<Button variant="quiet" onClick={reset}>Clear filters</Button>}>
                <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-3 xl:grid-cols-4">
                  {result?.data.items.map((product) => <ProductCard key={product.productId} product={product} />)}
                </div>
              </CollectionState>
              {result && !products.isError && (pages > 1 || page > 1) ? (
                <nav className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5" aria-label="Product pages">
                  <Button variant="quiet" disabled={page <= 1} onClick={() => goToPage(page - 1)}>Previous</Button>
                  <span className="text-sm text-muted" aria-live="polite">Page {page} of {Math.max(pages, 1)}</span>
                  <Button variant="quiet" disabled={page >= pages} onClick={() => goToPage(page + 1)}>Next</Button>
                </nav>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </CustomerShell>
  )
}
