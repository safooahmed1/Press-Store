export const feature = {
  id: 'catalog',
  routes: [
    { path: '/products', load: () => import('./shop/ShopPage.jsx') },
    { path: '/products/:id', load: () => import('./product/ProductPage.jsx') },
    { path: '/shop', load: () => import('./shop/ShopRedirect.jsx') },
  ],
}
