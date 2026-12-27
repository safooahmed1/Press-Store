import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../shared/ui/primitives/Button.jsx'
import { Field } from '../../shared/ui/primitives/Field.jsx'
import { Price } from '../../shared/ui/primitives/Price.jsx'

export function CartLine({ item, label, busy, saving, onUpdate, onRemove }) {
  const [quantity, setQuantity] = useState(String(item.quantity))
  const [error, setError] = useState('')

  function save(event) {
    event.preventDefault()
    if (!/^[1-9][0-9]?$/.test(quantity)) {
      setError('Enter a whole quantity from 1 to 99.')
      return
    }
    if (!busy) onUpdate(item.cartItemId, Number(quantity))
  }

  return <li className="grid min-w-0 gap-4 border-b border-line py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
    <div className="min-w-0">
      <h2 className="break-words text-lg font-bold">
        {item.isAvailable ? <Link className="underline decoration-line underline-offset-4 hover:decoration-current" to={`/products/${item.productId}`}>{label}</Link> : label}
      </h2>
      <p className="mt-1 text-sm"><Price amountMinor={item.currentUnitPriceMinor} /> <span className="text-muted">each</span></p>
      {!item.isAvailable && <p className="mt-2 text-sm font-semibold text-signal-red">Unavailable · remove to check out</p>}
    </div>
    <div className="grid justify-items-start gap-3 sm:justify-items-end">
      {item.isAvailable
        ? <form onSubmit={save} noValidate className="flex max-w-full flex-wrap items-start gap-2">
          <Field className="w-24" label="Quantity" aria-label={`Quantity for ${label}`} type="number" min="1" max="99" step="1"
            inputMode="numeric" value={quantity} disabled={busy} error={error}
            onChange={(event) => { setQuantity(event.target.value); setError('') }} />
          <Button className="mt-[calc(1.25rem+0.25rem)]" type="submit" variant="quiet" aria-label={`Update quantity for ${label}`}
            disabled={busy || quantity === String(item.quantity)} pending={saving} pendingLabel="Saving…">Update</Button>
        </form>
        : <p className="text-sm text-muted">Quantity {item.quantity}</p>}
      <button type="button" disabled={busy} onClick={() => onRemove(item)}
        aria-label={`Remove ${label}`} className="min-h-11 px-2 text-sm font-semibold underline underline-offset-4 disabled:opacity-55">Remove</button>
    </div>
  </li>
}
