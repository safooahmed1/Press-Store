import { apiClient } from '../../../shared/api/http-client.js'

const kinds = new Set(['products', 'categories', 'brands'])
function path(kind, id) {
  if (!kinds.has(kind)) throw new TypeError('Invalid catalog resource')
  return `/admin/${kind}${id === undefined ? '' : `/${encodeURIComponent(id)}`}`
}

export function multipart(data, files) {
  const body = new FormData()
  body.append('data', JSON.stringify(data))
  for (const file of files) body.append('images', file)
  return body
}

export function createAdminApi(client = apiClient) {
  return {
    session: async (signal) => (await client.get('/auth/admin/session', { signal })).data,
    list: async (kind, page = 1, signal) => (await client.get(path(kind), { params: { page, pageSize: 24 }, signal })).data,
    detail: async (kind, id, signal) => (await client.get(path(kind, id), { signal })).data,
    create: async (kind, data, files = []) => (await client.post(path(kind), files.length ? multipart(data, files) : data)).data,
    update: async (kind, id, data, files = []) => (await client.put(path(kind, id), files.length ? multipart(data, files) : data)).data,
    remove: async (kind, id, version) => (await client.delete(path(kind, id), { data: { version } })).data,
  }
}
export const adminApi = createAdminApi()
export function cleanupMessage(result) {
  return result?.data?.cleanupPending ? 'Saved, but old image cleanup is pending.' : ''
}
