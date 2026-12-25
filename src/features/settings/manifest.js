export const feature = {
  id: 'settings',
  routes: [{ path: '/admin/settings', load: () => import('./SettingsPage.jsx') }],
}
