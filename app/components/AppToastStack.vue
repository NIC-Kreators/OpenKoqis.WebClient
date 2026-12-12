<template>
  <div
    v-if="toasts.length > 0"
    class="toast-stack"
    :class="{ 'is-light': !effectiveDark }"
    aria-live="polite"
  >
    <div
      v-for="item in toasts"
      :key="item.id"
      class="toast"
      :class="`is-${item.tone}`"
      role="status"
    >
      <span class="toast-ico">
        <Check v-if="item.tone === 'green'" :size="16" />
        <Clock v-else-if="item.tone === 'amber'" :size="16" />
        <WifiOff v-else :size="16" />
      </span>

      <div class="toast-body">
        <div class="toast-title">{{ item.title }}</div>
        <div class="toast-msg">{{ item.message }}</div>
        <div v-if="item.retryLabel && item.onRetry" class="toast-actions">
          <button
            type="button"
            class="toast-btn"
            @click="handleRetry(item)"
          >
            {{ item.retryLabel }}
          </button>
        </div>
      </div>

      <button
        type="button"
        class="toast-close"
        aria-label="Закрыть"
        @click="dismiss(item.id)"
      >
        <X :size="15" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Check, Clock, WifiOff, X } from 'lucide-vue-next'
import { useToast, type ToastItem } from '~/composables/useToast'
import { useTheme } from '~/composables/useTheme'

const route = useRoute()
const { toasts, dismiss } = useToast()
const { isDark } = useTheme()

const DARK_ONLY_PREFIXES = ['/login', '/setup', '/invite']

const effectiveDark = computed(() => {
  if (route.path === '/' || DARK_ONLY_PREFIXES.some(p => route.path.startsWith(p))) {
    return true
  }
  return isDark.value
})

const handleRetry = (item: ToastItem) => {
  dismiss(item.id)
  void item.onRetry?.()
}
</script>

<style scoped>
.toast-stack {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: min(390px, calc(100vw - 40px));
  pointer-events: none;
  font-family: var(--font-sans);
}

.toast {
  pointer-events: auto;
  padding: 13px 14px;
  border-radius: 14px;
  background: rgba(18, 22, 19, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(14px);
  color: #F2F5F1;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  animation: toastIn 0.22s ease-out;
}

.toast-stack.is-light .toast {
  background: #FFFFFF;
  border-color: #DDE2DE;
  box-shadow: 0 12px 30px rgba(17, 22, 18, 0.12);
  color: #111612;
}

.toast.is-danger {
  border-left: 3px solid #E04F40;
}

.toast.is-amber {
  border-left: 3px solid #F2A93B;
}

.toast.is-green {
  border-left: 3px solid #4CD137;
}

.toast-ico {
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 1px;
}

.toast.is-danger .toast-ico {
  background: rgba(224, 79, 64, 0.16);
  color: #FF8A7E;
}

.toast.is-amber .toast-ico {
  background: rgba(242, 169, 59, 0.16);
  color: #FCD34D;
}

.toast.is-green .toast-ico {
  background: rgba(76, 209, 55, 0.16);
  color: #7FE06C;
}

.toast-stack.is-light .toast.is-danger .toast-ico {
  background: #FEF2F2;
  color: #C83728;
}

.toast-stack.is-light .toast.is-amber .toast-ico {
  background: #FFFBEB;
  color: #B45309;
}

.toast-stack.is-light .toast.is-green .toast-ico {
  background: #ECFDF5;
  color: #1E7A14;
}

.toast-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.toast-title {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.3;
}

.toast-msg {
  font-size: 12.5px;
  line-height: 1.42;
  color: #C3CBC4;
}

.toast-stack.is-light .toast-msg {
  color: #566058;
}

.toast-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}

.toast-btn {
  padding: 4px 10px;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.06);
  color: #F2F5F1;
  font: 600 12px var(--font-sans);
  cursor: pointer;
}

.toast-btn:hover {
  background: rgba(255, 255, 255, 0.12);
}

.toast-stack.is-light .toast-btn {
  background: #F4F6F4;
  border-color: #D2D8D3;
  color: #111612;
}

.toast-stack.is-light .toast-btn:hover {
  background: #E9EDE9;
}

.toast-close {
  border: none;
  background: transparent;
  color: #8F9990;
  cursor: pointer;
  padding: 2px;
  line-height: 1;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.toast-close:hover {
  color: #F2F5F1;
}

.toast-stack.is-light .toast-close:hover {
  color: #111612;
}

@keyframes toastIn {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
</style>
