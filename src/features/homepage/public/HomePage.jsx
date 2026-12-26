import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ProductPrice } from '../../catalog/shop/ProductPrice.jsx'
import { CustomerShell } from '../../../shared/ui/shell/customer/CustomerShell.jsx'
import { Image } from '../../../shared/ui/primitives/Image.jsx'
import { CollectionState } from '../../../shared/ui/states/CollectionState.jsx'
import { HomeHero } from './HomeHero.jsx'
import { loadHomepage } from './homepage-api.js'

function CuratedProducts({ id, title, products }) {
  return (
    <section aria-labelledby={id}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-4">
        <h2 id={id} className="font-display text-title font-extrabold tracking-[-0.055em]">{title}</h2>
        <Link to="/products" aria-label={`See More in ${title}`} className="flex min-h-11 items-center text-sm font-bold underline underline-offset-4 hover:text-signal-red">
          See More
        </Link>
      </div>
      {products.length ? (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
          {products.map((product) => (
            <li key={product.productId} className="min-w-0">
              <Link to={`/products/${product.productId}`} className="group block no-underline">
                <div aria-hidden="true"><Image src={product.mainImageUrl} alt="" className="bg-surface" /></div>
                <h3 className="mb-1 mt-3 font-semibold wrap-anywhere group-hover:underline">{product.name}</h3>
                <ProductPrice product={product} className="text-sm" />
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">Nothing featured here yet.</p>}
    </section>
  )
}

function Categories({ categories }) {
  return (
    <section aria-labelledby="home-categories">
      <h2 id="home-categories" className="mb-5 border-b border-line pb-4 font-display text-title font-extrabold tracking-[-0.055em]">Categories</h2>
      {categories.length ? (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
          {categories.map((category) => (
            <li key={category.categoryId} className="min-w-0">
              <Link to={`/products?categoryId=${category.categoryId}`} aria-label={category.name} className="group block no-underline">
                <div aria-hidden="true"><Image src={category.imageUrl} alt="" aspectRatio="4 / 3" className="bg-surface" /></div>
                <span className="mt-3 block font-semibold wrap-anywhere group-hover:underline">{category.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">No categories to browse yet.</p>}
    </section>
  )
}

function Banner({ banner }) {
  return banner && (
    <p className="bg-signal-red px-5 py-9 text-center font-display text-xl font-extrabold leading-tight text-canvas wrap-anywhere sm:px-10 sm:py-12 sm:text-3xl">
      {banner.text}
    </p>
  )
}

export default function HomePage({ load = loadHomepage }) {
  const homepage = useQuery({
    queryKey: ['homepage'],
    queryFn: ({ signal }) => load(signal),
    gcTime: 0,
  })

  const state = homepage.isPending ? 'loading' : homepage.isError ? 'error' : 'success'
  const home = homepage.data

  return (
    <CustomerShell>
      <h1 className="sr-only">Press Store Home</h1>
      <CollectionState status={state} onRetry={() => homepage.refetch()}>
        {home && (
          <div className="grid min-w-0 gap-12 sm:gap-16">
            <HomeHero key={home.heroSlides.map((slide) => slide.slideId).join(',')} slides={home.heroSlides} />
            <CuratedProducts id="home-best-sellers" title="Best Sellers" products={home.bestSellers} />
            <Banner banner={home.banner1} />
            <Categories categories={home.categories} />
            <Banner banner={home.banner2} />
            <CuratedProducts id="home-new-arrivals" title="New Arrivals" products={home.newArrivals} />
          </div>
        )}
      </CollectionState>
    </CustomerShell>
  )
}
