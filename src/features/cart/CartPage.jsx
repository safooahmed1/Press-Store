import { useId, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { shouldRetryQuery } from '../../shared/api/query-client.js'
import { CustomerShell } from '../../shared/ui/shell/customer/CustomerShell.jsx'
import { AsyncBoundary } from '../../shared/ui/states/AsyncBoundary.jsx'
import { Button } from '../../shared/ui/primitives/Button.jsx'
import { Dialog } from '../../shared/ui/primitives/Dialog.jsx'
import { Price } from '../../shared/ui/primitives/Price.jsx'
import { cartApi, cartQueryKey } from './cart-api.js'
import { CartLine } from './CartLine.jsx'

const orders = import.meta.glob('../orders/manifest.js', { eager: true, import: 'feature' })
const checkoutRegistered = orders['../orders/manifest.js']?.routes.some(({ path }) => path === '/checkout') ?? false
const textLink = 'inline-flex min-h-11 w-fit items-center font-semibold underline underline-offset-4'

function lineLabel(item) {
  return `${item.color}, size ${item.size}`
}

function isUnauthorized(error) {
  return error?.status === 401 || error?.status === 403
}

function mutationMessage(error) {
  switch (error.code) {
    case 'CART_CONFLICT': return 'Your cart changed. Review the refreshed cart and try again.'
    case 'VARIANT_UNAVAILABLE': return 'This option is unavailable. Review your cart before continuing.'
    case 'VALIDATION_FAILED': return error.fieldErrors?.quantity
      ? 'Check the quantity. Enter a whole number from 1 to 99.'
      : 'Your cart could not accept this change. Review the items and quantities.'
    case 'NOT_FOUND': return 'This item is no longer in your cart.'
    default: return 'We couldn’t confirm the change. Check your cart before trying again.'
  }
}

export default function CartPage({ api = cartApi, checkoutAvailable = checkoutRegistered }) {
  // Private cart data is isolated to this visit and discarded when leaving the page.
  const visit = useId()
  const queryKey = [...cartQueryKey, visit]
  const queryClient = useQueryClient()
  const heading = useRef(null)
  const mutationLock = useRef(false)
  const [confirmation, setConfirmation] = useState(null)
  const [notice, setNotice] = useState(null)
  const cart = useQuery({
    queryKey, gcTime: 0, refetchOnWindowFocus: true, retry: shouldRetryQuery,
    queryFn: ({ signal }) => api.read(signal),
  })
  const mutation = useMutation({
    retry: false,
    mutationFn: async ({ action, itemId, quantity, version }) => {
      await queryClient.cancelQueries({ queryKey, exact: true })
      if (action === 'update') return api.update(itemId, quantity, version)
      if (action === 'remove') return api.remove(itemId, version)
      return api.clear(version)
    },
    onSuccess: (next, { action }) => {
      queryClient.setQueryData(queryKey, next)
      heading.current?.focus()
      setNotice({ text: action === 'update' ? 'Quantity updated.' : action === 'remove' ? 'Item removed.' : 'Cart cleared.' })
    },
    onError: async (error) => {
      if (isUnauthorized(error)) return
      setNotice({ error: true, text: mutationMessage(error) })
      if (error.code !== 'VALIDATION_FAILED') await cart.refetch()
    },
    onSettled: () => { mutationLock.current = false },
  })
  const unauthorized = isUnauthorized(cart.error) || isUnauthorized(mutation.error)
  const data = !unauthorized && !cart.isError ? cart.data : null
  const busy = cart.isFetching || mutation.isPending
  const unavailable = data?.items.some((item) => !item.isAvailable)
  const itemCount = data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0

  function change(action, itemId, quantity) {
    if (!data || busy || mutationLock.current) return
    mutationLock.current = true
    setNotice(null)
    mutation.mutate({ action, itemId, quantity, version: data.version })
  }

  function confirm() {
    setConfirmation(null)
    change(confirmation.action, confirmation.item?.cartItemId)
  }

  return <CustomerShell session={{ status: data ? 'signed-in' : 'signed-out' }} cartCount={itemCount}>
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-ink pb-4">
        <h1 ref={heading} tabIndex={-1} className="font-display text-title font-extrabold tracking-[-0.05em]">Your cart</h1>
        <Link className={textLink} to="/products">Continue shopping</Link>
      </header>
      {unauthorized ? <div className="grid gap-2">
        <AsyncBoundary status="unauthorized" />
        <Link className={textLink} to="/login">Sign in</Link>
      </div> : <AsyncBoundary status={cart.isPending ? 'loading' : cart.isError ? 'error' : 'success'}
        errorMessage="We couldn’t refresh your cart. Try again to see your latest items."
        onRetry={() => cart.refetch()}>
        {notice && <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'text-signal-red' : 'text-muted'}>{notice.text}</p>}
        {data?.items.length === 0 && <section className="border-b border-line py-8">
          <h2 className="font-display text-2xl font-bold">Your cart is empty</h2>
        </section>}
        {data?.items.length > 0 && <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,0.42fr)] lg:gap-10">
          <section aria-label="Cart items" className="min-w-0">
            <ul aria-label="Items in your cart">
              {data.items.map((item) => <CartLine key={`${data.cartId}-${item.cartItemId}-${item.quantity}`} item={item} label={lineLabel(item)} busy={busy}
                saving={mutation.isPending && mutation.variables.itemId === item.cartItemId && mutation.variables.action === 'update'}
                onUpdate={(id, quantity) => change('update', id, quantity)}
                onRemove={(selected) => setConfirmation({ action: 'remove', item: selected })} />)}
            </ul>
            <Button variant="quiet" className="mt-4" disabled={busy} onClick={() => setConfirmation({ action: 'clear' })}>Clear cart</Button>
          </section>
          <section aria-labelledby="cart-summary" className="grid min-w-0 gap-4 border-t-4 border-ink bg-surface p-5 sm:p-6">
            <h2 id="cart-summary" className="font-display text-xl font-extrabold">Order summary</h2>
            <p className="flex flex-wrap items-baseline justify-between gap-2 border-t border-line pt-4">
              <span className="font-semibold">Cart total</span>
              <Price amountMinor={data.totalMinor} className="break-all text-lg" />
            </p>
            {checkoutAvailable && !unavailable && !busy
              ? <Link className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-signal-red px-5 py-3 text-sm font-semibold text-canvas hover:bg-ink" to="/checkout">Continue to checkout</Link>
              : <Button disabled>Continue to checkout</Button>}
            {unavailable ? <p className="text-sm text-muted">Remove unavailable items to continue.</p>
              : !checkoutAvailable && <p className="text-sm text-muted">Checkout is currently unavailable.</p>}
          </section>
        </div>}
      </AsyncBoundary>}
    </div>
    <Dialog open={Boolean(confirmation)} onClose={() => setConfirmation(null)}
      title={confirmation?.item ? 'Remove item?' : 'Clear cart?'}
      description={confirmation?.item ? `Remove ${lineLabel(confirmation.item)} from your cart.` : 'Remove all items from your cart.'}
      actions={<><Button variant="quiet" autoFocus onClick={() => setConfirmation(null)}>Cancel</Button>
        <Button disabled={!confirmation || busy} onClick={confirm}>{confirmation?.item ? 'Remove item' : 'Clear cart'}</Button></>} />
  </CustomerShell>
}
