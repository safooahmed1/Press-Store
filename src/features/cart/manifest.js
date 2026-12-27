export const feature = {
  id: 'cart',
  routes: [{ path: '/cart', load: () => import('./CartPage.jsx') }],
}

// FND owns mounting this registration at the app composition boundary.
export { CartActionRegistration as FeatureActionRegistration } from './add-to-cart.js'
