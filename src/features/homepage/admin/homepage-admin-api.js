import { adminApi, multipart } from '../../catalog/admin/admin-api.js'
import { apiClient } from '../../../shared/api/http-client.js'

const base = '/admin/homepage'
const hero = base + '/hero-slides'

export function createHomepageAdminApi(client = apiClient, catalog = adminApi) {
  return {
    load: async (page, signal) => (await client.get(base, { params: { page, pageSize: 12 }, signal })).data,
    products: (page, signal) => catalog.list('products', page, signal),
    createSlide: async (values, image) => (await client.post(hero, multipart(values, [image]))).data.data,
    updateSlide: async (id, values, image) => (await client.put(`${hero}/${encodeURIComponent(id)}`,
      image ? multipart(values, [image]) : values)).data.data,
    deleteSlide: async (id, version) => (await client.delete(`${hero}/${encodeURIComponent(id)}`, { data: { version } })).data.data,
    saveBanner: async (placement, values) => (await client.put(`${base}/banners/${placement}`, values)).data.data,
    saveSelection: async (kind, values) => (await client.put(`${base}/curation/${kind}`, values)).data.data,
  }
}

export const homepageAdminApi = createHomepageAdminApi()
