export const feature = {
  id: 'homepage',
  routes: [
    { path: '/', load: () => import('./public/HomePage.jsx') },
  ],
}
