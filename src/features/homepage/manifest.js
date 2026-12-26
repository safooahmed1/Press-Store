export const feature = {
  id: 'homepage',
  routes: [
    { path: '/admin/homepage', load: () => import('./admin/AdminHomepagePage.jsx') },
    { path: '/', load: () => import('./public/HomePage.jsx') },
  ],
}
