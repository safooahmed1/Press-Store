export const feature = {
  id: 'admin-dashboard',
  routes: [{ path: '/admin', load: () => import('./navigation/AdminLanding.jsx') }],
}
