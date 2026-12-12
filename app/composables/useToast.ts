import { ref } from 'vue'
import { isTimeoutError } from '~/api/http/HttpOpenKoqisApi'

export type ToastTone = 'danger' | 'amber' | 'green'

export interface ToastItem {
  id: number
  tone: ToastTone
  title: string
  message: string
  retryLabel?: string
  onRetry?: () => void | Promise<void>
}

export interface PushToastOptions {
  tone?: ToastTone
  title: string
  message: string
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
    const item: InternalToastItem = {
      id,
      tone: options.tone ?? 'danger',
      title: options.title,
      message: options.message,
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
        title: 'Сервер отвечает слишком долго',
        message:
          options?.message ||
          (options?.actionLabel
            ? `Не удалось выполнить «${options.actionLabel}» вовремя. Повторите попытку.`
            : 'Запрос не завершился вовремя. Повторите попытку.'),
        retryLabel: options?.onRetry ? (options.retryLabel ?? 'Повторить') : undefined,
        onRetry: options?.onRetry,
        autoHideMs: options?.onRetry ? 0 : 5000,
        dedupeKey: options?.actionLabel ? `net:${options.actionLabel}` : 'net:timeout'
      })
    }

    if (browserOffline) {
      return push({
        tone: 'amber',
        title: 'Нет подключения к сети',
        message:
          options?.message ||
          (options?.actionLabel
            ? `Не удалось выполнить «${options.actionLabel}». Проверьте подключение к интернету.`
            : 'Проверьте подключение к интернету и повторите попытку.'),
        retryLabel: options?.onRetry ? (options.retryLabel ?? 'Повторить') : undefined,
        onRetry: options?.onRetry,
        autoHideMs: options?.onRetry ? 0 : 5000,
        dedupeKey: options?.actionLabel ? `net:${options.actionLabel}` : 'net:offline'
      })
    }

    return push({
      tone: 'danger',
      title: 'Нет связи с сервером',
      message:
        options?.message ||
        (options?.actionLabel
          ? `Не удалось выполнить «${options.actionLabel}». Попробуйте снова чуть позже.`
          : 'Не удалось выполнить запрос. Попробуйте снова чуть позже.'),
      retryLabel: options?.onRetry ? (options.retryLabel ?? 'Повторить') : undefined,
      onRetry: options?.onRetry,
      autoHideMs: options?.onRetry ? 0 : 5000,
      dedupeKey: options?.actionLabel ? `net:${options.actionLabel}` : 'net:server-down'
    })
  }

  const showRestored = (message = 'Данные на странице обновлены.') => {
    return push({
      tone: 'green',
      title: 'Связь восстановлена',
      message,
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
