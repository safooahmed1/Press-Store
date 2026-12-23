export const feature = {
  id: 'catalog',
  routes: [
    { path: '/products', load: () => import('./shop/ShopPage.jsx') },
    { path: '/products/:id', load: () => import('./product/ProductPage.jsx') },
    { path: '/shop', load: () => import('./shop/ShopRedirect.jsx') },
    { path: '/admin/products', load: () => import('./admin/ProductsPage.jsx') },
    { path: '/admin/products/new', load: () => import('./admin/ProductFormPage.jsx') },
    { path: '/admin/products/:id/edit', load: () => import('./admin/ProductFormPage.jsx') },
    { path: '/admin/categories', load: () => import('./admin/CategoriesPage.jsx') },
    { path: '/admin/categories/new', load: () => import('./admin/CategoriesPage.jsx') },
    { path: '/admin/categories/:id/edit', load: () => import('./admin/CategoriesPage.jsx') },
    { path: '/admin/brands', load: () => import('./admin/BrandsPage.jsx') },
    { path: '/admin/brands/new', load: () => import('./admin/BrandsPage.jsx') },
    { path: '/admin/brands/:id/edit', load: () => import('./admin/BrandsPage.jsx') },
  ],
}
