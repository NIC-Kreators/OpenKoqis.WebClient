<template>
  <Teleport to="body">
    <Transition name="ok-modal">
      <div v-if="open" class="auth-modal-backdrop" role="dialog" aria-modal="true" @click.self="emit('close')">
        <div class="auth-modal-box" :class="[dark ? 'theme-dark' : 'theme-light']">
          <h3 class="auth-modal-title">{{ title }}</h3>

          <ul class="auth-modal-list">
            <li v-for="(item, idx) in bullets" :key="idx">{{ item }}</li>
          </ul>

          <label class="shame-check">
            <input v-model="acknowledged" type="checkbox" />
            <span>{{ checkboxLabel }}</span>
          </label>

          <div class="auth-modal-actions">
            <button type="button" class="btn-primary full" @click="emit('use-passkey')">
              {{ resolvedPrimaryLabel }}
            </button>
            <button
              type="button"
              class="shame-link"
              :disabled="!acknowledged"
              @click="emit('proceed')"
            >
              {{ resolvedProceedLabel }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    bullets: string[]
    checkboxLabel: string
    primaryLabel?: string
    proceedLabel?: string
    dark?: boolean
  }>(),
  {
    primaryLabel: '',
    proceedLabel: '',
    dark: true
  }
)

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'use-passkey'): void
  (e: 'proceed'): void
}>()

const { t } = useI18n()
const resolvedPrimaryLabel = computed(() => props.primaryLabel || t('password.modalDefaultPrimary'))
const resolvedProceedLabel = computed(() => props.proceedLabel || t('password.modalDefaultProceed'))

const acknowledged = ref(false)

watch(
  () => props.open,
  isOpen => {
    if (isOpen) acknowledged.value = false
  }
)
</script>

<style scoped>
.auth-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(5, 6, 5, 0.78);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.auth-modal-box {
  width: 100%;
  max-width: 440px;
  border-radius: 20px;
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  font-family: var(--font-sans);
}

.auth-modal-box.theme-dark {
  background: #101411;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #F2F5F1;
  box-shadow: 0 24px 56px rgba(0, 0, 0, 0.65);
}

.auth-modal-box.theme-light {
  background: #FFFFFF;
  border: 1px solid rgba(17, 22, 18, 0.12);
  color: #111612;
  box-shadow: 0 24px 56px rgba(17, 22, 18, 0.22);
}

.auth-modal-title {
  margin: 0;
  font-family: var(--font-brand);
  font-size: 18px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: 0.02em;
}

.auth-modal-list {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 14px;
  line-height: 1.5;
  color: #B4BDB5;
}

.theme-light .auth-modal-list {
  color: #4A544C;
}

.shame-check {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 13.5px;
  line-height: 1.45;
  cursor: pointer;
  background: rgba(242, 169, 59, 0.08);
  border: 1px solid rgba(242, 169, 59, 0.28);
  color: #F2D7A5;
}

.theme-light .shame-check {
  background: #FFF8EC;
  border-color: #F1D3A0;
  color: #7D5310;
}

.shame-check input {
  margin-top: 2px;
  accent-color: #4CD137;
  cursor: pointer;
}

.auth-modal-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 4px;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 20px;
  border: none;
  border-radius: 12px;
  background: #4CD137;
  color: #071209;
  font: 600 15px var(--font-sans);
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.btn-primary:hover {
  background: #3DB82A;
}

.btn-primary.full {
  width: 100%;
}

.shame-link {
  width: 100%;
  padding: 10px 12px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: #8F9990;
  font: 500 13.5px var(--font-sans);
  cursor: pointer;
  transition: color 0.15s ease, opacity 0.15s ease;
}

.shame-link:hover:not(:disabled) {
  color: #F2F5F1;
}

.theme-light .shame-link:hover:not(:disabled) {
  color: #111612;
}

.shame-link:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}
</style>
