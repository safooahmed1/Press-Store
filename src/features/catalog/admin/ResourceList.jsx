import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '../../../shared/ui/primitives/Button.jsx'
import { Price } from '../../../shared/ui/primitives/Price.jsx'
import { CatalogImage } from '../shop/CatalogImage.jsx'
import { adminApi, cleanupMessage } from './admin-api.js'
import { CatalogLayout, Heading, QueryState, ErrorNotice, Pager } from './AdminCommon.jsx'

const config = {
  products: { title: 'Products', singular: 'product', key: 'productId' },
  categories: { title: 'Categories', singular: 'category', key: 'categoryId' },
  brands: { title: 'Brands', singular: 'brand', key: 'brandId' },
}

export function ResourceList({ kind, api = adminApi }) {
  const info = config[kind]
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const location = useLocation()
  const [notice, setNotice] = useState(location.state?.notice ?? '')
  const confirmHeading = useRef(null)
  const deleteButton = useRef(null)
  const client = useQueryClient()
  const items = useQuery({ queryKey: ['admin-catalog', kind, page], queryFn: ({ signal }) => api.list(kind, page, signal), retry: false })
  const remove = useMutation({ mutationFn: (item) => api.remove(kind, item[info.key], item.version), retry: false,
    onSuccess: (result) => { setSelected(null); setNotice(cleanupMessage(result) || `${info.singular[0].toUpperCase()}${info.singular.slice(1)} deleted.`); client.invalidateQueries({ queryKey: ['admin-catalog', kind] }) } })

  useEffect(() => { if (selected) confirmHeading.current?.focus() }, [selected])
  function select(item, event) { deleteButton.current = event.currentTarget; remove.reset(); setNotice(''); setSelected(item) }
  function cancel() { setSelected(null); deleteButton.current?.focus() }
  return <CatalogLayout kind={kind} title={info.title}>
    <Heading title={info.title} description={`Manage your ${kind} and keep the catalog up to date.`} action={`Add ${info.singular}`} href={`/admin/${kind}/new`} />
    {notice && <p role="status" className="border-s-4 border-ink bg-surface p-4">{notice}</p>}
    <QueryState query={items}>
      {items.data?.data.items.length === 0 ? <div className="grid justify-items-start gap-3 border-y border-line py-10"><h2 className="text-xl font-bold">No {kind} on this page</h2><p className="text-muted">Add a {info.singular} or browse another page.</p><Link className="underline" to={`/admin/${kind}/new`}>Add {info.singular}</Link></div> :
        <ul className="divide-y divide-line border-y border-line">{items.data?.data.items.map((item) => <li key={item[info.key]} className="flex flex-wrap items-center gap-4 py-4">
          {(item.mainImageUrl || item.imageUrl) && <CatalogImage src={item.mainImageUrl ?? item.imageUrl} alt="" className="h-20 w-16 object-cover" />}
          <div className="min-w-0 flex-1"><h2 className="break-words font-semibold">{item.name}</h2>{kind === 'products' && <p className="mt-1 text-sm text-muted">{item.category.name} / {item.brand.name} · <Price amountMinor={item.finalPriceMinor} /></p>}{kind === 'products' && (item.bestSeller || item.newArrival) && <p className="mt-1 text-sm">{[item.bestSeller && 'Best seller', item.newArrival && 'New arrival'].filter(Boolean).join(' / ')}</p>}</div>
          <div className="flex flex-wrap gap-2"><Link className="inline-flex min-h-11 items-center border border-line px-4 text-sm font-semibold hover:bg-surface" to={`/admin/${kind}/${item[info.key]}/edit`}>Edit <span className="sr-only">{item.name}</span></Link><Button variant="quiet" onClick={(event) => select(item, event)}>Delete <span className="sr-only">{item.name}</span></Button></div>
        </li>)}</ul>}
      {items.data?.meta && <Pager meta={items.data.meta} onPage={setPage} />}
    </QueryState>
    {selected && <section aria-labelledby="delete-heading" className="grid justify-items-start gap-4 border-s-4 border-signal-red bg-surface p-5"><h2 ref={confirmHeading} tabIndex={-1} id="delete-heading" className="font-bold">Delete {selected.name}?</h2><p>{kind === 'products' ? 'The product will be removed from sale; order history remains.' : 'Items referenced by products cannot be deleted.'}</p><ErrorNotice error={remove.error} onReload={() => { setSelected(null); items.refetch() }} /><div className="flex flex-wrap gap-2"><Button pending={remove.isPending} pendingLabel="Deleting" onClick={() => remove.mutate(selected)}>Confirm delete</Button><Button variant="quiet" disabled={remove.isPending} onClick={cancel}>Cancel</Button></div></section>}
  </CatalogLayout>
}
