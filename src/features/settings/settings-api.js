import { apiClient } from '../../shared/api/http-client.js'

const settingsPath = '/admin/settings'

export function createSettingsApi(client = apiClient) {
  return {
    load: async (signal) => (await client.get(settingsPath, { signal })).data.data.settings,
    save: async (settings) => (await client.put(settingsPath, settings)).data.data.settings,
  }
}

export const settingsApi = createSettingsApi()
