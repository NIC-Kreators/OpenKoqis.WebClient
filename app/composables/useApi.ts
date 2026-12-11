import type { IOpenKoqisApi } from '~/api/interface'
import { HttpOpenKoqisApi } from '~/api/http/HttpOpenKoqisApi'
import { MockOpenKoqisApi } from '~/api/mock/MockOpenKoqisApi'

const ACCESS_TOKEN_KEY = 'openkoqis_access_token'

let apiInstance: IOpenKoqisApi | null = null

export function useApi(): IOpenKoqisApi {
  if (apiInstance) {
    return apiInstance
  }

  const config = useRuntimeConfig()
  const useMock = Boolean(config.public.useMockApi)

  if (useMock) {
    const mode = config.public.mockRootMode === 'LinkExternal' ? 'LinkExternal' : 'CreateLocal'
    apiInstance = new MockOpenKoqisApi({
      initialRootConfigured: Boolean(config.public.mockRootConfigured),
      rootAdminMode: mode
    })
  } else {
    apiInstance = new HttpOpenKoqisApi({
      baseUrl: String(config.public.apiBaseUrl),
      getAccessToken: () => (import.meta.client ? localStorage.getItem(ACCESS_TOKEN_KEY) : null)
    })
  }

  return apiInstance
}
