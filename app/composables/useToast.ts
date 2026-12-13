import { ref } from 'vue'
import { isTimeoutError } from '~/api/http/HttpOpenKoqisApi'

export type ToastTone = 'danger' | 'amber' | 'green'
export type ToastIcon = 'check' | 'clock' | 'alert' | 'wifi-off'

export interface ToastItem {
  id: number
  tone: ToastTone
  icon: ToastIcon
  title: string
  message: string
  retryLabel?: string
  onRetry?: () => void | Promise<void>
}

export interface PushToastOptions {
  tone?: ToastTone
  icon?: ToastIcon
  title: string
  message?: string
  retryLabel?: string
  onRetry?: () => void | Promise<void>
  autoHideMs?: number
  /** Deduplication key: replaces an existing toast with the same key instead of stacking duplicates. */
  dedupeKey?: string
}

interface InternalToastItem extends ToastItem {
  dedupeKey?: string
  timerId?: ReturnType<typeof setTimeout>
}

const MAX_TOASTS = 3
let nextToastId = 1
const toasts = ref<InternalToastItem[]>([])

export function useToast() {
  const dismiss = (id: number) => {
    const idx = toasts.value.findIndex(t => t.id === id)
    if (idx === -1) return
    const item = toasts.value[idx]
    if (item?.timerId) {
      clearTimeout(item.timerId)
    }
    toasts.value.splice(idx, 1)
  }

  const clear = () => {
    for (const item of toasts.value) {
      if (item.timerId) clearTimeout(item.timerId)
    }
    toasts.value = []
  }

  const push = (options: PushToastOptions): number => {
    if (options.dedupeKey) {
      const existing = toasts.value.find(t => t.dedupeKey === options.dedupeKey)
      if (existing) {
        dismiss(existing.id)
      }
    }

    while (toasts.value.length >= MAX_TOASTS) {
      const oldest = toasts.value[0]
      if (oldest) dismiss(oldest.id)
    }

    const id = nextToastId++
    const tone: ToastTone = options.tone ?? 'danger'
    const defaultIcon: ToastIcon =
      tone === 'green' ? 'check' : tone === 'amber' ? 'clock' : 'alert'
    const item: InternalToastItem = {
      id,
      tone,
      icon: options.icon ?? defaultIcon,
      title: options.title,
      message: options.message ?? '',
      retryLabel: options.retryLabel,
      onRetry: options.onRetry,
      dedupeKey: options.dedupeKey
    }

    if (options.autoHideMs && options.autoHideMs > 0) {
      item.timerId = setTimeout(() => {
        dismiss(id)
      }, options.autoHideMs)
    }

    toasts.value.push(item)
    return id
  }

  const tr = (key: string, params?: Record<string, unknown>): string => {
    try {
      const i18n = useNuxtApp().$i18n as {
        t?: (k: string, p?: Record<string, unknown>) => string
      } | undefined
      return i18n?.t ? i18n.t(key, params) : key
    } catch {
      return key
    }
  }

  const showNetworkError = (
    err: unknown,
    options?: {
      actionLabel?: string
      message?: string
      retryLabel?: string
      onRetry?: () => void | Promise<void>
    }
  ): number => {
    const timedOut = isTimeoutError(err)
    const browserOffline =
      import.meta.client && typeof navigator !== 'undefined' && navigator.onLine === false

    if (timedOut) {
      return push({
        tone: 'amber',
        title: tr('toast.timeoutTitle'),
        message:
          options?.message ||
          (options?.actionLabel
            ? tr('toast.timeoutWithAction', { action: options.actionLabel })
            : tr('toast.timeoutGeneric')),
        retryLabel: options?.onRetry ? (options.retryLabel ?? tr('common.retry')) : undefined,
        onRetry: options?.onRetry,
        autoHideMs: options?.onRetry ? 0 : 5000,
        dedupeKey: options?.actionLabel ? `net:${options.actionLabel}` : 'net:timeout'
      })
    }

    if (browserOffline) {
      return push({
        tone: 'amber',
        title: tr('toast.offlineTitle'),
        message:
          options?.message ||
          (options?.actionLabel
            ? tr('toast.offlineWithAction', { action: options.actionLabel })
            : tr('toast.offlineGeneric')),
        retryLabel: options?.onRetry ? (options.retryLabel ?? tr('common.retry')) : undefined,
        onRetry: options?.onRetry,
        autoHideMs: options?.onRetry ? 0 : 5000,
        dedupeKey: options?.actionLabel ? `net:${options.actionLabel}` : 'net:offline'
      })
    }

    return push({
      tone: 'danger',
      icon: 'wifi-off',
      title: tr('toast.serverDownTitle'),
      message:
        options?.message ||
        (options?.actionLabel
          ? tr('toast.serverDownWithAction', { action: options.actionLabel })
          : tr('toast.serverDownGeneric')),
      retryLabel: options?.onRetry ? (options.retryLabel ?? tr('common.retry')) : undefined,
      onRetry: options?.onRetry,
      autoHideMs: options?.onRetry ? 0 : 5000,
      dedupeKey: options?.actionLabel ? `net:${options.actionLabel}` : 'net:server-down'
    })
  }

  const showRestored = (message?: string) => {
    return push({
      tone: 'green',
      title: tr('toast.restoredTitle'),
      message: message ?? tr('toast.restoredDefault'),
      autoHideMs: 4000,
      dedupeKey: 'net:restored'
    })
  }

  return {
    toasts,
    push,
    dismiss,
    clear,
    showNetworkError,
    showRestored
  }
}
