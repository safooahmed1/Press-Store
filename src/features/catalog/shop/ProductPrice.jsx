import { Price } from '../../../shared/ui/primitives/Price.jsx'

export function ProductPrice({ product, className = '' }) {
  return (
    <div className={`flex flex-wrap items-baseline gap-x-3 gap-y-1 ${className}`}>
      <span><span className="sr-only">Current price: </span><Price amountMinor={product.finalPriceMinor} /></span>
      {product.discountPercent > 0 ? <del className="text-sm text-muted"><span className="sr-only">Original price: </span><Price amountMinor={product.priceMinor} /></del> : null}
    </div>
  )
}
