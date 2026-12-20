import { useId, useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Button } from '../../../shared/ui/primitives/Button.jsx'
import { Field } from '../../../shared/ui/primitives/Field.jsx'
import { inputToMinor, minorToInput, validFilterText } from './shop-filters.js'

function nextPage(lastPage) {
  const { page, pageSize, total } = lastPage.meta
  return page * pageSize < total ? page + 1 : undefined
}

function Classification({ label, id, value, onChange, query, idKey }) {
  const items = query.data?.pages.flatMap((page) => page.data.items) ?? []
  const selectedOutsidePage = value && !items.some((item) => item[idKey] === value)
  return (
    <div className="grid gap-2">
      <Field as="select" id={id} label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">All {label.toLowerCase()}</option>
        {selectedOutsidePage ? <option value={value}>Selected {label.toLowerCase().slice(0, -1)}</option> : null}
        {items.map((item) => <option key={item[idKey]} value={item[idKey]}>{item.name}</option>)}
      </Field>
      {query.isPending ? <p className="text-sm text-muted" role="status">Loading {label.toLowerCase()}…</p> : null}
      {query.isError ? <p className="text-sm text-signal-red" role="alert">Could not load {label.toLowerCase()}. <button type="button" className="font-semibold underline" onClick={() => query.refetch()}>Try again</button></p> : null}
      {query.hasNextPage ? <button type="button" className="w-fit text-sm font-semibold underline underline-offset-4" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>{query.isFetchingNextPage ? 'Loading…' : `Load more ${label.toLowerCase()}`}</button> : null}
    </div>
  )
}

export function ShopFilters({ api, initial, onApply, onReset }) {
  const id = useId().replaceAll(':', '')
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState(() => ({
    categoryId: initial.categoryId ?? '', brandId: initial.brandId ?? '',
    minPrice: minorToInput(initial.minPriceMinor), maxPrice: minorToInput(initial.maxPriceMinor),
    size: initial.size ?? '', color: initial.color ?? '',
  }))
  const [errors, setErrors] = useState({})
  const categories = useInfiniteQuery({
    queryKey: ['catalog', 'categories'], initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => api.categories(pageParam, signal), getNextPageParam: nextPage,
  })
  const brands = useInfiniteQuery({
    queryKey: ['catalog', 'brands'], initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => api.brands(pageParam, signal), getNextPageParam: nextPage,
  })

  function update(key, value) {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function submit(event) {
    event.preventDefault()
    const min = inputToMinor(values.minPrice)
    const max = inputToMinor(values.maxPrice)
    const nextErrors = {}
    if (min === null) nextErrors.minPrice = 'Enter a valid EGP amount with up to two decimal places.'
    if (max === null) nextErrors.maxPrice = 'Enter a valid EGP amount with up to two decimal places.'
    if (min !== null && max !== null && min !== '' && max !== '' && BigInt(min) > BigInt(max)) {
      nextErrors.maxPrice = 'Maximum price must be at least the minimum price.'
    }
    for (const key of ['size', 'color']) {
      if (values[key].trim() && !validFilterText(values[key].trim())) nextErrors[key] = 'Enter a valid value of at most 100 characters.'
    }
    setErrors(nextErrors)
    const firstError = Object.keys(nextErrors)[0]
    if (firstError) {
      document.getElementById(`${id}-${firstError}`)?.focus()
      return
    }
    const next = new URLSearchParams()
    for (const [key, value] of Object.entries({
      categoryId: values.categoryId, brandId: values.brandId, minPriceMinor: min, maxPriceMinor: max,
      size: values.size.trim(), color: values.color.trim(), pageSize: initial.pageSize ?? '',
    })) if (value) next.set(key, value)
    onApply(next)
    setOpen(false)
  }

  return (
    <section className="min-w-0" aria-label="Product filters">
      <button type="button" className="flex min-h-12 w-full items-center justify-between border-y border-line py-3 text-left font-semibold lg:hidden" aria-expanded={open} aria-controls={`${id}-filters`} onClick={() => setOpen((current) => !current)}>
        <span>Filter products</span><span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      <div id={`${id}-filters`} className={`${open ? 'block' : 'hidden'} lg:block`}>
        <div className="hidden border-b border-line pb-4 lg:block"><h2 className="text-lg font-bold">Filter products</h2></div>
        <form className="grid gap-5 py-5" onSubmit={submit} noValidate>
          <Classification label="Categories" id={`${id}-category`} value={values.categoryId} onChange={(value) => update('categoryId', value)} query={categories} idKey="categoryId" />
          <Classification label="Brands" id={`${id}-brand`} value={values.brandId} onChange={(value) => update('brandId', value)} query={brands} idKey="brandId" />
          <fieldset className="grid gap-3 border-0 p-0">
            <legend className="mb-2 text-sm font-semibold">Price in EGP</legend>
            <div className="grid grid-cols-2 gap-3">
              <Field id={`${id}-minPrice`} label="Minimum" inputMode="decimal" placeholder="0" value={values.minPrice} error={errors.minPrice} onChange={(event) => update('minPrice', event.target.value)} />
              <Field id={`${id}-maxPrice`} label="Maximum" inputMode="decimal" placeholder="Any" value={values.maxPrice} error={errors.maxPrice} onChange={(event) => update('maxPrice', event.target.value)} />
            </div>
          </fieldset>
          <Field id={`${id}-size`} label="Size" placeholder="e.g. M" maxLength={100} value={values.size} error={errors.size} onChange={(event) => update('size', event.target.value)} />
          <Field id={`${id}-color`} label="Color" placeholder="e.g. Black" maxLength={100} value={values.color} error={errors.color} onChange={(event) => update('color', event.target.value)} />
          <div className="flex flex-wrap gap-3 pt-1">
            <Button type="submit" variant="secondary">Apply filters</Button>
            <Button variant="quiet" onClick={() => { setValues({ categoryId: '', brandId: '', minPrice: '', maxPrice: '', size: '', color: '' }); setErrors({}); onReset(); setOpen(false) }}>Clear filters</Button>
          </div>
        </form>
      </div>
    </section>
  )
}
