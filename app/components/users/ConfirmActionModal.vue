<template>
  <Teleport to="body">
    <Transition name="ok-modal">
      <div
        v-if="open"
        class="ok-modal-backdrop"
        role="dialog"
        aria-modal="true"
        @click.self="handleClose"
      >
        <div class="ok-modal-box" :class="[dark ? 'theme-dark' : 'theme-light']">
          <div class="ok-modal-head">
            <div class="ok-modal-title-wrap">
              <span v-if="tone === 'danger'" class="ok-modal-ico is-danger">
                <AlertTriangle :size="18" />
              </span>
              <div>
                <h3 class="ok-modal-title">{{ title }}</h3>
                <p v-if="subtitle" class="ok-modal-sub">{{ subtitle }}</p>
              </div>
            </div>
            <button
              type="button"
              class="ok-modal-close"
              :aria-label="t('common.close')"
              :disabled="loading"
              @click="handleClose"
            >
              <X :size="16" />
            </button>
          </div>

          <div class="ok-modal-body">
            <div v-if="warningBadge" class="ok-warn-pill">
              <AlertTriangle :size="14" />
              <span>{{ warningBadge }}</span>
            </div>
            <p class="ok-modal-desc">{{ description }}</p>
            <div v-if="error" class="ok-inline-error" role="alert">
              {{ error }}
            </div>
          </div>

          <div class="ok-modal-foot">
            <button
              type="button"
              class="ok-btn ok-btn-secondary"
              :disabled="loading"
              @click="handleClose"
            >
              {{ t('common.cancel') }}
            </button>
            <button
              type="button"
              class="ok-btn"
              :class="tone === 'danger' ? 'ok-btn-danger' : 'ok-btn-primary'"
              :disabled="loading"
              @click="emit('confirm')"
            >
              {{ loading ? loadingLabel : confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { AlertTriangle, X } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    open: boolean
    dark: boolean
    title: string
    subtitle?: string
    description: string
    warningBadge?: string
    confirmLabel: string
    loadingLabel?: string
    loading?: boolean
    error?: string | null
    tone?: 'danger' | 'primary'
  }>(),
  {
    subtitle: '',
    warningBadge: '',
    loadingLabel: '…',
    loading: false,
    error: null,
    tone: 'danger'
  }
)

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm'): void
}>()

const { t } = useI18n()

const handleClose = () => {
  if (props.loading) return
  emit('close')
}
</script>

<style scoped>
.ok-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 95;
  background: rgba(5, 8, 6, 0.62);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.ok-modal-box {
  width: 100%;
  max-width: 440px;
  border-radius: 20px;
  overflow: hidden;
  font-family: var(--font-sans);
}

.ok-modal-box.theme-dark {
  background: #131815;
  border: 1px solid #2A332D;
  color: #F2F5F1;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
}

.ok-modal-box.theme-light {
  background: #FFFFFF;
  border: 1px solid #E2E5EC;
  color: #111827;
  box-shadow: 0 24px 64px rgba(15, 23, 42, 0.18);
}

.ok-modal-head {
  padding: 20px 22px 14px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.ok-modal-title-wrap {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}

.ok-modal-ico {
  width: 36px;
  height: 36px;
  border-radius: 11px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.ok-modal-ico.is-danger {
  background: rgba(224, 79, 64, 0.15);
  color: #E04F40;
}

.ok-modal-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.3;
}

.ok-modal-sub {
  margin: 3px 0 0;
  font-size: 12.5px;
  opacity: 0.72;
}

.ok-modal-close {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.65;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex: none;
}

.ok-modal-close:hover:not(:disabled) {
  opacity: 1;
  background: rgba(128, 128, 128, 0.14);
}

.ok-modal-body {
  padding: 2px 22px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ok-warn-pill {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: rgba(242, 169, 59, 0.16);
  color: #D97706;
}

.theme-dark .ok-warn-pill {
  color: #FCD34D;
}

.ok-modal-desc {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.5;
  opacity: 0.85;
}

.ok-inline-error {
  padding: 10px 13px;
  border-radius: 10px;
  background: rgba(224, 79, 64, 0.14);
  color: #E04F40;
  font-size: 13px;
  line-height: 1.4;
}

.theme-dark .ok-inline-error {
  color: #FCA5A5;
}

.ok-modal-foot {
  padding: 14px 22px 18px;
  border-top: 1px solid rgba(128, 128, 128, 0.16);
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.ok-btn {
  height: 38px;
  padding: 0 16px;
  border-radius: 10px;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  border: 1px solid transparent;
  cursor: pointer;
  transition: background 0.15s ease, opacity 0.15s ease;
}

.ok-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.ok-btn-secondary {
  background: transparent;
  border-color: rgba(128, 128, 128, 0.3);
  color: inherit;
}

.ok-btn-secondary:hover:not(:disabled) {
  background: rgba(128, 128, 128, 0.1);
}

.ok-btn-danger {
  background: #E04F40;
  color: #FFFFFF;
}

.ok-btn-danger:hover:not(:disabled) {
  background: #C93E30;
}

.ok-btn-primary {
  background: #4CD137;
  color: #071705;
}

.ok-btn-primary:hover:not(:disabled) {
  background: #3DB82A;
}

.ok-modal-enter-active,
.ok-modal-leave-active {
  transition: opacity 0.18s ease;
}
.ok-modal-enter-active .ok-modal-box,
.ok-modal-leave-active .ok-modal-box {
  transition: transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.18s ease;
}
.ok-modal-enter-from,
.ok-modal-leave-to {
  opacity: 0;
}
.ok-modal-enter-from .ok-modal-box,
.ok-modal-leave-to .ok-modal-box {
  transform: scale(0.96) translateY(8px);
  opacity: 0;
}
</style>
