import { apiClient } from '../../shared/api/http-client.js'

export const cartQueryKey = ['cart']

export function createCartApi(client = apiClient) {
  const cart = async (request) => (await request).data.data
  const itemPath = (id) => `/cart/items/${encodeURIComponent(id)}`

  return Object.freeze({
    read: (signal) => cart(client.get('/cart', { signal })),
    add: (variantId, quantity, expectedCartVersion) =>
      cart(client.post('/cart/items', { variantId, quantity, expectedCartVersion })),
    update: (id, quantity, expectedCartVersion) =>
      cart(client.patch(itemPath(id), { quantity, expectedCartVersion })),
    remove: (id, expectedCartVersion) =>
      cart(client.delete(itemPath(id), { data: { expectedCartVersion } })),
    clear: (expectedCartVersion) =>
      cart(client.delete('/cart', { data: { expectedCartVersion } })),
  })
}

export const cartApi = createCartApi()
