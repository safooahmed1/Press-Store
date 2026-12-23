import { apiClient } from '../../../shared/api/http-client.js'

// Production always uses HTTP-FND-001. Tests may inject a contract fixture adapter.
export function createCatalogApi(client = apiClient) {
  async function get(path, params, signal) {
    const response = await client.get(path, { params, signal })
    return response.data
  }

  return Object.freeze({
    products: (params, signal) => get('/products', params, signal),
    product: (id, signal) => get(`/products/${encodeURIComponent(id)}`, undefined, signal),
    categories: (page, signal) => get('/categories', { page, pageSize: 48 }, signal),
    brands: (page, signal) => get('/brands', { page, pageSize: 48 }, signal),
  })
}

export const catalogApi = createCatalogApi()
