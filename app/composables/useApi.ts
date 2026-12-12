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
      getLocale: () => {
        try {
          const i18n = useNuxtApp().$i18n as { locale?: { value?: string } } | undefined
          return i18n?.locale?.value || 'ru'
        } catch {
          return 'ru'
        }
      },
      translate: (key: string) => {
        try {
          const i18n = useNuxtApp().$i18n as { t?: (k: string) => string } | undefined
          return i18n?.t ? i18n.t(key) : key
        } catch {
          return key
        }
      },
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
