import type { IOpenKoqisApi } from '~/api/interface'
import { HttpOpenKoqisApi } from '~/api/http/HttpOpenKoqisApi'
import { MockOpenKoqisApi } from '~/api/mock/MockOpenKoqisApi'
import { useConnectivity } from '~/composables/useConnectivity'

let apiInstance: IOpenKoqisApi | null = null

export function useApi(): IOpenKoqisApi {
  if (apiInstance) {
    return apiInstance
  }

  const config = useRuntimeConfig()
  const useMock = Boolean(config.public.useMockApi)

  if (useMock) {
    apiInstance = new MockOpenKoqisApi({
      initialRootConfigured: Boolean(config.public.mockRootConfigured)
    })
  } else {
    apiInstance = new HttpOpenKoqisApi({
      baseUrl: String(config.public.apiBaseUrl),
      onOnline: () => {
        if (import.meta.client) {
          useConnectivity().markOnline()
        }
      },
      onOffline: reason => {
        if (import.meta.client) {
          useConnectivity().markOffline(reason)
        }
      }
    })
  }

  return apiInstance
}
