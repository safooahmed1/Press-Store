import { useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { useFeatureAction } from '../../../app/feature-actions.js'
import { Button } from '../../../shared/ui/primitives/Button.jsx'
import { Field } from '../../../shared/ui/primitives/Field.jsx'
import { CustomerShell } from '../../../shared/ui/shell/customer/CustomerShell.jsx'
import { AsyncBoundary } from '../../../shared/ui/states/AsyncBoundary.jsx'
import { catalogApi } from '../shop/catalog-api.js'
import { CatalogImage } from '../shop/CatalogImage.jsx'
import { ProductPrice } from '../shop/ProductPrice.jsx'

function ProductDetail({ product }) {
  const id = useId().replaceAll(':', '')
  const [image, setImage] = useState(0)
  const [color, setColor] = useState('')
  const [size, setSize] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [errors, setErrors] = useState({})
  const [feedback, setFeedback] = useState(null)
  const action = useFeatureAction('catalog-add-to-cart')
  const colors = [...new Set(product.availableVariants.map((variant) => variant.color))]
  const sizes = [...new Set(product.availableVariants.filter((variant) => variant.color === color).map((variant) => variant.size))]
  const selected = product.availableVariants.find((variant) => variant.color === color && variant.size === size)
  const mainImage = product.images[image] ?? product.images[0]

  async function addToCart(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!color) nextErrors.color = 'Choose a color.'
    if (!selected) nextErrors.size = 'Choose an available size.'
    if (!/^(?:[1-9]|[1-9][0-9])$/.test(quantity)) nextErrors.quantity = 'Enter a whole quantity from 1 to 99.'
    setErrors(nextErrors)
    const first = Object.keys(nextErrors)[0]
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus()
      return
    }
    setFeedback(null)
    try {
      await action.dispatch({ variantId: selected.variantId, quantity: Number(quantity) })
      setFeedback({ type: 'success' })
    } catch (error) {
      setFeedback({ type: 'error', code: error?.code, status: error?.status })
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)] lg:gap-14">
      <section aria-label="Product images" className="min-w-0">
        <CatalogImage src={mainImage?.imageUrl} alt={`${product.name}, image ${image + 1} of ${product.images.length}`} loading="eager" />
        {product.images.length > 1 ? <div className="mt-3 flex gap-3 overflow-x-auto" aria-label="Choose product image">
          {product.images.map((item, index) => <button key={`${item.role}-${item.order}`} type="button" aria-label={`Show image ${index + 1} of ${product.images.length}`} aria-pressed={image === index} onClick={() => setImage(index)} className={`w-20 shrink-0 border-2 p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-red ${image === index ? 'border-ink' : 'border-transparent'}`}><CatalogImage src={item.imageUrl} alt="" /></button>)}
        </div> : null}
      </section>
      <section className="min-w-0 lg:pt-2">
        <p className="text-sm font-semibold text-muted">{product.brand.name}</p>
        <h1 className="mt-2 break-words font-display text-title font-extrabold tracking-[-0.05em]">{product.name}</h1>
        <ProductPrice product={product} className="mt-5 text-lg" />
        {product.discountPercent > 0 ? <p className="mt-2 text-sm font-semibold text-signal-red">{product.discountPercent}% off</p> : null}
        <p className="mt-6 whitespace-pre-line break-words text-muted">{product.description}</p>
        <form className="mt-8 grid gap-5 border-t border-line pt-6" onSubmit={addToCart} noValidate>
          {colors.length === 0 ? <p role="status">No options are currently available for purchase.</p> : <>
            <Field as="select" id={`${id}-color`} label="Color" value={color} error={errors.color} onChange={(event) => { setColor(event.target.value); setSize(''); setErrors({}); setFeedback(null) }}>
              <option value="">Choose a color</option>{colors.map((option) => <option key={option} value={option}>{option}</option>)}
            </Field>
            <Field as="select" id={`${id}-size`} label="Size" value={size} error={errors.size} onChange={(event) => { setSize(event.target.value); setErrors({}); setFeedback(null) }}>
              <option value="">{color ? 'Choose a size' : 'Choose a color first'}</option>{sizes.map((option) => <option key={option} value={option}>{option}</option>)}
            </Field>
            <Field id={`${id}-quantity`} label="Quantity" type="number" min="1" max="99" step="1" inputMode="numeric" value={quantity} error={errors.quantity} onChange={(event) => { setQuantity(event.target.value); setFeedback(null) }} />
          </>}
          <Button type="submit" disabled={!colors.length} pending={action.status === 'pending'} pendingLabel="Adding to cart…" className="w-full">Add to cart</Button>
          {action.status === 'unavailable' && !feedback ? <p role="status" className="text-sm text-muted">Adding to cart is currently unavailable. <Link className="underline" to="/cart">Visit cart</Link></p> : null}
          {feedback?.type === 'success' ? <p role="status" className="text-sm">Added to cart. <Link className="font-semibold underline" to="/cart">View cart</Link></p> : null}
          {feedback?.type === 'error' ? <p role="alert" className="text-sm text-signal-red">{feedback.status === 401 || feedback.code === 'UNAUTHENTICATED' ? <>Please <Link className="font-semibold underline" to="/login">sign in</Link> to add items.</> : feedback.code === 'ACTION_UNAVAILABLE' ? <>Adding to cart is currently unavailable. <Link className="font-semibold underline" to="/cart">Visit cart</Link></> : <>Could not add this item. Check your selection and try again, or <Link className="font-semibold underline" to="/cart">visit cart</Link>.</>}</p> : null}
        </form>
      </section>
    </div>
  )
}

export default function ProductPage({ api = catalogApi }) {
  const { id } = useParams()
  const product = useQuery({ queryKey: ['catalog', 'product', id], queryFn: ({ signal }) => api.product(id, signal) })
  const notFound = product.error?.status === 404 || product.error?.code === 'PRODUCT_NOT_FOUND'
  const status = product.isPending ? 'loading' : product.isError ? (product.error?.status === 401 || product.error?.status === 403 ? 'unauthorized' : 'error') : 'success'
  return <CustomerShell><div className="grid gap-6">
    <Link to="/products" className="w-fit text-sm font-semibold underline underline-offset-4">← Back to shop</Link>
    {notFound ? <div role="status" className="grid justify-items-start gap-3 border-y border-line py-10"><h1 className="text-2xl font-bold">Product not found</h1><p className="text-muted">This product is no longer available.</p><Link to="/products" className="font-semibold underline">Browse the shop</Link></div> :
      <AsyncBoundary status={status} onRetry={() => product.refetch()}><ProductDetail key={id} product={product.data?.data} /></AsyncBoundary>}
  </div></CustomerShell>
}
