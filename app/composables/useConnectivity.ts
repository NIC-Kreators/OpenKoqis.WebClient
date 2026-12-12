import { computed } from 'vue'
import { useToast } from '~/composables/useToast'

export type ConnectivityStatus = 'online' | 'server-down' | 'no-internet' | 'checking'

let listenersBound = false

function getActiveIntlLocale(): string {
  try {
    const i18n = useNuxtApp().$i18n as {
      localeProperties?: { value?: { language?: string } }
    } | undefined
    return i18n?.localeProperties?.value?.language || 'ru-RU'
  } catch {
    return 'ru-RU'
  }
}

function formatTimeHM(date: Date): string {
  return date.toLocaleTimeString(getActiveIntlLocale(), { hour: '2-digit', minute: '2-digit' })
}

function formatTimeHMS(date: Date): string {
  return date.toLocaleTimeString(getActiveIntlLocale(), {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

export function useConnectivity() {
  const status = useState<ConnectivityStatus>('conn:status', () => 'online')
  const bootstrapOffline = useState<boolean>('conn:bootstrapOffline', () => false)
  const lastSyncedAt = useState<string | null>('conn:lastSyncedAt', () => null)
  const lastCheckedAt = useState<string | null>('conn:lastCheckedAt', () => null)

  const isOffline = computed(
    () => status.value === 'server-down' || status.value === 'no-internet'
  )

  const markOnline = (options?: { silent?: boolean; restoredMessage?: string }) => {
    const wasOffline = isOffline.value || status.value === 'checking'
    const wasBootstrap = bootstrapOffline.value

    status.value = 'online'
    const now = new Date()
    lastSyncedAt.value = formatTimeHM(now)
    lastCheckedAt.value = formatTimeHMS(now)

    if (wasOffline && !wasBootstrap && !options?.silent && import.meta.client) {
      useToast().showRestored(options?.restoredMessage)
    }
  }

  const markOffline = (reason?: 'server-down' | 'no-internet') => {
    const resolved: ConnectivityStatus =
      reason ??
      (import.meta.client && typeof navigator !== 'undefined' && navigator.onLine === false
        ? 'no-internet'
        : 'server-down')
    status.value = resolved
    lastCheckedAt.value = formatTimeHMS(new Date())
  }

  const markChecking = () => {
    status.value = 'checking'
    lastCheckedAt.value = formatTimeHMS(new Date())
  }

  const setBootstrapOffline = (value: boolean, reason?: 'server-down' | 'no-internet') => {
    bootstrapOffline.value = value
    if (value) {
      markOffline(reason)
    }
  }

  const initConnectivityListeners = () => {
    if (!import.meta.client || listenersBound) return
    listenersBound = true

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      markOffline('no-internet')
    }

    window.addEventListener('offline', () => {
      markOffline('no-internet')
    })

    window.addEventListener('online', () => {
      // Browser reports network is back; keep server-down until an API call confirms server reachability,
      // unless we were specifically in no-internet mode.
      if (status.value === 'no-internet') {
        status.value = 'server-down'
        lastCheckedAt.value = formatTimeHMS(new Date())
      }
    })
  }

  return {
    status,
    isOffline,
    bootstrapOffline,
    lastSyncedAt,
    lastCheckedAt,
    markOnline,
    markOffline,
    markChecking,
    setBootstrapOffline,
    initConnectivityListeners
  }
}
