import { AdminCatalogAccess } from './AdminCatalogAccess.jsx'
import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../../shared/ui/primitives/Button.jsx'
import { Field } from '../../../shared/ui/primitives/Field.jsx'
import { CatalogImage } from '../shop/CatalogImage.jsx'
import { cleanupMessage } from './admin-api.js'
import { CatalogLayout, Heading, QueryState, ErrorNotice } from './AdminCommon.jsx'
import { fileError, minorToPrice, priceToMinor, validDiscount, validText } from './admin-validation.js'

function ClassificationSelect({ kind, value, name, onChange, error, api }) {
  const [page, setPage] = useState(1)
  const [selectedName, setSelectedName] = useState(name ?? '')
  const singular = kind === 'categories' ? 'Category' : 'Brand'
  const key = kind === 'categories' ? 'categoryId' : 'brandId'
  const query = useQuery({ queryKey: ['admin-catalog', kind, page], queryFn: ({ signal }) => api.list(kind, page, signal), retry: false })
  return <QueryState query={query}><div className="grid gap-2"><Field as="select" id={kind} label={singular} required value={value} onChange={(e) => { setSelectedName(e.target.selectedOptions[0]?.textContent ?? ''); onChange(e.target.value) }} error={error}><option value="">Choose {singular.toLowerCase()}</option>{value && !query.data?.data.items.some((item) => item[key] === value) && <option value={value}>{selectedName || `Selected ${singular.toLowerCase()}`}</option>}{query.data?.data.items.map((item) => <option key={item[key]} value={item[key]}>{item.name}</option>)}</Field>{query.data?.meta && (page > 1 || query.data.meta.total > query.data.meta.pageSize) && <div className="flex flex-wrap items-center gap-3 text-sm"><Button variant="quiet" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous {kind}</Button><span>Page {page}</span><Button variant="quiet" disabled={page * query.data.meta.pageSize >= query.data.meta.total} onClick={() => setPage(page + 1)}>Next {kind}</Button></div>}<Link className="text-sm underline" to={`/admin/${kind}/new`}>Add {singular.toLowerCase()}</Link></div></QueryState>
}

function ProductForm({ initial, api }) {
  const navigate = useNavigate()
  const client = useQueryClient()
  const imageRef = useRef(null)
  const [values, setValues] = useState(() => ({ name: initial?.name ?? '', description: initial?.description ?? '', categoryId: initial?.categoryId ?? '', brandId: initial?.brandId ?? '', price: initial ? minorToPrice(initial.priceMinor) : '', discount: String(initial?.discountPercent ?? 0), bestSeller: initial?.bestSeller ?? false, newArrival: initial?.newArrival ?? false }))
  const [variants, setVariants] = useState(() => initial?.variants.map(({ color, size, isAvailable }) => ({ color, size, isAvailable })) ?? [])
  const [images, setImages] = useState(() => initial?.images.map((image) => ({ imageId: image.imageId, imageUrl: image.imageUrl })) ?? [])
  const [imagesChanged, setImagesChanged] = useState(false)
  const [errors, setErrors] = useState({})
  const mutation = useMutation({ retry: false, mutationFn: ({ body, files }) => initial ? api.update('products', initial.productId, body, files) : api.create('products', body, files),
    onSuccess: (result) => { client.invalidateQueries({ queryKey: ['admin-catalog', 'products'] }); navigate('/admin/products', { state: { notice: cleanupMessage(result) || 'Product saved.' } }) } })
  function set(key, value) { setValues((current) => ({ ...current, [key]: value })) }
  function changeVariant(index, key, value) { setVariants((current) => current.map((item, i) => i === index ? { ...item, [key]: value } : item)) }
  function move(index, direction) { setImages((current) => { const next = [...current]; const target = index + direction; if (target < 0 || target >= next.length) return current; [next[index], next[target]] = [next[target], next[index]]; return next }); setImagesChanged(true) }
  function addImages(event) { const files = Array.from(event.target.files ?? []); setImages((current) => [...current, ...files.map((file) => ({ file }))]); setImagesChanged(true); event.target.value = '' }
  function submit(event) {
    event.preventDefault()
    const next = {}
    if (!validText(values.name, 255)) next.name = 'Enter a name of up to 255 characters.'
    if (!validText(values.description, 10000)) next.description = 'Enter a description of up to 10,000 characters.'
    if (!values.categoryId) next.categoryId = 'Choose a category.'
    if (!values.brandId) next.brandId = 'Choose a brand.'
    const priceMinor = priceToMinor(values.price)
    if (priceMinor === null) next.price = 'Enter a positive EGP price with up to two decimal places.'
    if (!validDiscount(values.discount)) next.discount = 'Enter a discount from 0 to 100 with up to two decimals.'
    if (images.length < 1 || images.length > 4) next.images = 'Choose one to four images; the first is the main image.'
    else next.images = images.map((image) => fileError(image.file)).find(Boolean)
    if (!next.images) delete next.images
    const pairs = new Set()
    for (const variant of variants) {
      const pair = JSON.stringify([variant.color.trim(), variant.size.trim()])
      if (!validText(variant.color, 100) || !validText(variant.size, 100) || pairs.has(pair)) next.variants = 'Enter unique nonempty color and size pairs (up to 100 characters each).'
      pairs.add(pair)
    }
    if (variants.length > 1000) next.variants = 'Use at most 1000 variants.'
    setErrors(next)
    if (Object.keys(next).length) { const first = Object.keys(next)[0]; (first === 'images' ? imageRef.current : document.getElementById(({ categoryId: 'categories', brandId: 'brands', variants: 'add-variant' })[first] ?? first))?.focus(); return }
    const files = images.filter((image) => image.file).map((image) => image.file)
    const body = { name: values.name.trim(), description: values.description.trim(), categoryId: values.categoryId, brandId: values.brandId, priceMinor, discountPercent: values.discount, bestSeller: values.bestSeller, newArrival: values.newArrival, variants: variants.map(({ color, size, isAvailable }) => ({ color: color.trim(), size: size.trim(), isAvailable })) }
    if (initial) {
      body.version = initial.version
      if (imagesChanged) { let uploadIndex = 0; body.images = images.map((image) => image.file ? { uploadIndex: uploadIndex++ } : { imageId: image.imageId }) }
    }
    mutation.mutate({ body, files })
  }
  return <form noValidate onSubmit={submit} className="grid max-w-4xl gap-8">
    <section className="grid gap-5"><h2 className="border-b border-line pb-3 text-xl font-bold">Product details</h2><Field id="name" label="Name" required value={values.name} onChange={(e) => set('name', e.target.value)} error={errors.name} /><Field id="description" as="textarea" label="Description" required value={values.description} onChange={(e) => set('description', e.target.value)} error={errors.description} /><div className="grid gap-5 md:grid-cols-2"><ClassificationSelect kind="categories" value={values.categoryId} name={initial?.category?.name} onChange={(value) => set('categoryId', value)} error={errors.categoryId} api={api} /><ClassificationSelect kind="brands" value={values.brandId} name={initial?.brand?.name} onChange={(value) => set('brandId', value)} error={errors.brandId} api={api} /><Field id="price" label="Price (EGP)" required inputMode="decimal" value={values.price} onChange={(e) => set('price', e.target.value)} error={errors.price} /><Field id="discount" label="Discount (%)" inputMode="decimal" value={values.discount} onChange={(e) => set('discount', e.target.value)} error={errors.discount} /></div></section>
    <section className="grid gap-4"><div><h2 className="border-b border-line pb-3 text-xl font-bold">Images</h2><p className="mt-3 text-sm text-muted">Choose one to four JPEG, PNG or WebP images, up to 5 MiB each. The first image is the main image.</p></div><label htmlFor="product-images" className="text-sm font-semibold">Add images</label><input ref={imageRef} id="product-images" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addImages} aria-invalid={!!errors.images} aria-describedby={errors.images ? 'images-error' : undefined} />{errors.images && <p role="alert" id="images-error" className="text-signal-red">{errors.images}</p>}<ol className="grid gap-3">{images.map((image, index) => <li key={image.imageId ?? `${image.file.name}-${image.file.lastModified}-${index}`} className="flex flex-wrap items-center gap-3 border border-line p-3">{image.imageUrl && <CatalogImage src={image.imageUrl} alt="" className="h-20 w-16 object-cover" />}<span className="min-w-40 flex-1 break-words">{index === 0 ? 'Main: ' : `Image ${index + 1}: `}{image.file?.name ?? 'Existing image'}</span><Button variant="quiet" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move image ${index + 1} earlier`}>Up</Button><Button variant="quiet" disabled={index === images.length - 1} onClick={() => move(index, 1)} aria-label={`Move image ${index + 1} later`}>Down</Button><Button variant="quiet" onClick={() => { setImages((current) => current.filter((_, i) => i !== index)); setImagesChanged(true) }} aria-label={`Remove image ${index + 1}`}>Remove</Button></li>)}</ol></section>
    <section className="grid gap-4"><div><h2 className="border-b border-line pb-3 text-xl font-bold">Variants</h2><p className="mt-3 text-sm text-muted">Add color and size combinations. Unavailable or removed combinations cannot be purchased.</p></div>{variants.map((variant, index) => <fieldset key={index} className="grid gap-3 border border-line p-4 md:grid-cols-[1fr_1fr_auto_auto]"><legend className="px-1 font-semibold">Variant {index + 1}</legend><Field label="Color" value={variant.color} onChange={(e) => changeVariant(index, 'color', e.target.value)} /><Field label="Size" value={variant.size} onChange={(e) => changeVariant(index, 'size', e.target.value)} /><label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={variant.isAvailable} onChange={(e) => changeVariant(index, 'isAvailable', e.target.checked)} /> Available</label><Button variant="quiet" onClick={() => setVariants((current) => current.filter((_, i) => i !== index))}>Remove variant {index + 1}</Button></fieldset>)}{errors.variants && <p role="alert" className="text-signal-red">{errors.variants}</p>}<div><Button id="add-variant" variant="quiet" onClick={() => setVariants((current) => [...current, { color: '', size: '', isAvailable: true }])}>Add variant</Button></div></section>
    <section className="grid gap-3"><h2 className="border-b border-line pb-3 text-xl font-bold">Merchandising</h2><p className="text-sm text-muted">Each selection is limited to eight products.</p><label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={values.bestSeller} onChange={(e) => set('bestSeller', e.target.checked)} /> Best seller</label><label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={values.newArrival} onChange={(e) => set('newArrival', e.target.checked)} /> New arrival</label></section>
    <ErrorNotice error={mutation.error} onReload={() => window.location.reload()} /><div className="flex flex-wrap items-center gap-4"><Button type="submit" pending={mutation.isPending} pendingLabel="Saving">{initial ? 'Save changes' : 'Add product'}</Button><Link to="/admin/products" className="underline">Cancel</Link></div>
  </form>
}

function ProductFormContent({ api }) {
  const { id } = useParams()
  const query = useQuery({ queryKey: ['admin-catalog', 'products', id], queryFn: ({ signal }) => api.detail('products', id, signal), enabled: Boolean(id), retry: false })
  return <CatalogLayout kind="products" title={id ? 'Edit product' : 'Add product'}><Heading title={id ? 'Edit product' : 'Add product'} description="Manage product details, images and available combinations." />{id ? <QueryState query={query}>{query.data && <ProductForm key={`${id}-${query.data.data.version}`} initial={query.data.data} api={api} />}</QueryState> : <ProductForm api={api} />}</CatalogLayout>
}

export default function ProductFormPage({ api }) {
  return <AdminCatalogAccess api={api}>{(protectedApi) => <ProductFormContent api={protectedApi} />}</AdminCatalogAccess>
}
