<template>
  <div class="af-group" :class="[dark ? 'theme-dark' : 'theme-light', { 'has-error': errorList.length > 0, 'is-disabled': disabled }]">
    <div class="af-field">
      <input
        :id="inputId"
        ref="inputRef"
        :type="actualType"
        :value="modelValue"
        placeholder=" "
        :disabled="disabled"
        :required="required"
        :autocomplete="autocomplete"
        :inputmode="inputmode"
        :maxlength="maxlength"
        class="af-input"
        :class="{ 'has-right': type === 'password' }"
        @input="onInput"
      />
      <label v-if="label" :for="inputId" class="af-label">{{ label }}</label>

      <button
        v-if="type === 'password'"
        type="button"
        class="af-eye"
        :aria-label="isPasswordShown ? t('common.hidePassword') : t('common.showPassword')"
        @click="isPasswordShown = !isPasswordShown"
      >
        <svg v-if="isPasswordShown" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
        <svg v-else width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </button>
    </div>

    <div v-if="errorList.length === 1" class="af-error">{{ errorList[0] }}</div>
    <ul v-else-if="errorList.length > 1" class="af-error af-error-list">
      <li v-for="(msg, idx) in errorList" :key="idx">{{ msg }}</li>
    </ul>
    <div v-else-if="hint" class="af-hint">{{ hint }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, useId } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue?: string | number
    label?: string
    id?: string
    type?: string
    hint?: string
    error?: string | string[]
    disabled?: boolean
    required?: boolean
    dark?: boolean
    autocomplete?: string
    inputmode?: 'text' | 'email' | 'tel' | 'numeric' | 'url' | 'search' | 'none'
    maxlength?: number
  }>(),
  {
    modelValue: '',
    label: '',
    id: undefined,
    type: 'text',
    hint: '',
    error: '',
    disabled: false,
    required: false,
    dark: true,
    autocomplete: 'off',
    inputmode: undefined,
    maxlength: undefined
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', val: string): void
}>()

const { t } = useI18n()
const fallbackId = useId()
const inputId = computed(() => props.id || `af-${fallbackId}`)
const isPasswordShown = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)

const errorList = computed<string[]>(() => {
  if (!props.error) return []
  if (Array.isArray(props.error)) {
    return props.error.filter(msg => Boolean(msg && msg.trim()))
  }
  return props.error.trim() ? [props.error] : []
})

const actualType = computed(() => {
  if (props.type === 'password') {
    return isPasswordShown.value ? 'text' : 'password'
  }
  return props.type
})

const onInput = (event: Event) => {
  const target = event.target as HTMLInputElement
  emit('update:modelValue', target.value)
}

defineExpose({
  focus: () => inputRef.value?.focus()
})
</script>

<style scoped>
.af-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.af-field {
  position: relative;
  width: 100%;
}

.af-input {
  box-sizing: border-box;
  width: 100%;
  height: 56px;
  padding: 22px 16px 8px;
  border-radius: 12px;
  font: 400 16px/1.25 var(--font-sans);
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}

.af-input.has-right {
  padding-right: 52px;
}

.af-label {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 16px;
  font-weight: 400;
  pointer-events: none;
  transform-origin: left top;
  transition: top 0.14s ease, transform 0.14s ease, font-size 0.14s ease, color 0.14s ease;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: calc(100% - 32px);
}

.af-input:focus + .af-label,
.af-input:not(:placeholder-shown) + .af-label {
  top: 9px;
  transform: translateY(0);
  font-size: 11.5px;
  letter-spacing: 0.01em;
}

/* Dark Theme */
.theme-dark .af-input {
  background: rgba(11, 13, 12, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #F2F5F1;
}
.theme-dark .af-label {
  color: #8F9990;
}
.theme-dark .af-input:hover:not(:disabled):not(:focus) {
  border-color: rgba(255, 255, 255, 0.28);
}
.theme-dark .af-input:focus {
  border-color: #4CD137;
  box-shadow: 0 0 0 1px #4CD137;
}
.theme-dark .af-eye {
  color: #8F9990;
}
.theme-dark .af-eye:hover {
  color: #F2F5F1;
}

/* Light Theme */
.theme-light .af-input {
  background: #FFFFFF;
  border: 1px solid #C7CEC8;
  color: #111612;
}
.theme-light .af-label {
  color: #6E7770;
}
.theme-light .af-input:hover:not(:disabled):not(:focus) {
  border-color: #8E9890;
}
.theme-light .af-input:focus {
  border-color: #2A8C1E;
  box-shadow: 0 0 0 1px #2A8C1E;
}
.theme-light .af-eye {
  color: #6E7770;
}
.theme-light .af-eye:hover {
  color: #111612;
}

/* Error */
.has-error .af-input,
.has-error .af-input:focus {
  border-color: #E04F40;
  box-shadow: 0 0 0 1px #E04F40;
}
.theme-dark.has-error .af-input {
  background: rgba(224, 79, 64, 0.08);
}
.theme-light.has-error .af-input {
  background: #FEF2F2;
}
.theme-dark.has-error .af-label {
  color: #FF8A7E;
}
.theme-light.has-error .af-label {
  color: #C4382B;
}
.af-error {
  font-size: 12.5px;
  color: #FF8A7E;
  padding-left: 2px;
  line-height: 1.4;
}
.af-error-list {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.theme-light .af-error {
  color: #C4382B;
}

.af-hint {
  font-size: 12.5px;
  color: #8F9990;
  padding-left: 2px;
}
.theme-light .af-hint {
  color: #6E7770;
}

/* Disabled */
.is-disabled .af-input {
  opacity: 0.45;
  cursor: not-allowed;
}

/* Password Toggle */
.af-eye {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 44px;
  height: 44px;
  border: none;
  border-radius: 10px;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.15s ease;
}
</style>
