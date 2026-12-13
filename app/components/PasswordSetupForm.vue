<template>
  <form class="pw-setup-form" :class="dark ? 'theme-dark' : 'theme-light'" @submit.prevent="onSubmit">
    <div v-if="warningText" class="shame-alert">
      {{ warningText }}
    </div>

    <div class="pw-block">
      <AppInput
        v-model="password"
        type="password"
        :label="t('password.newPassword')"
        autocomplete="new-password"
        :dark="dark"
        required
      />

      <div class="strength-bar-wrap">
        <div class="strength-bars" aria-hidden="true">
          <span
            v-for="idx in 4"
            :key="idx"
            class="s-bar"
            :class="idx <= score ? barClass : ''"
          />
        </div>
        <span class="strength-label">{{ strengthLabel }}</span>
      </div>

      <ul class="pw-rules">
        <li class="pw-rule" :class="{ met: checks.len }">
          {{ checks.len ? '✓' : '○' }} {{ t('password.ruleLength') }}
        </li>
        <li class="pw-rule" :class="{ met: checks.case }">
          {{ checks.case ? '✓' : '○' }} {{ t('password.ruleCase') }}
        </li>
        <li class="pw-rule" :class="{ met: checks.num }">
          {{ checks.num ? '✓' : '○' }} {{ t('password.ruleNumber') }}
        </li>
        <li class="pw-rule" :class="{ met: checks.sym }">
          {{ checks.sym ? '✓' : '○' }} {{ t('password.ruleSymbol') }}
        </li>
      </ul>
    </div>

    <div class="pw-block">
      <AppInput
        v-model="confirmPassword"
        type="password"
        :label="t('password.confirmPassword')"
        autocomplete="new-password"
        :dark="dark"
        required
      />
      <span v-if="confirmPassword && matched" class="pw-match-ok">{{ t('password.matchOk') }}</span>
      <span v-else-if="confirmPassword && !matched" class="pw-match-err">{{ t('password.matchErr') }}</span>
    </div>

    <div class="pw-actions" :class="{ 'is-row': showBack }">
      <button
        v-if="showBack"
        type="button"
        class="btn-secondary"
        :disabled="loading"
        @click="emit('back')"
      >
        {{ t('common.back') }}
      </button>
      <button
        type="submit"
        :class="[submitVariant === 'primary' ? 'btn-primary' : 'btn-secondary', { full: !showBack }]"
        :disabled="loading || !canSubmit"
      >
        {{ loading ? resolvedLoadingLabel : resolvedSubmitLabel }}
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

const props = withDefaults(
  defineProps<{
    warningText?: string
    submitLabel?: string
    loadingLabel?: string
    submitVariant?: 'primary' | 'secondary'
    showBack?: boolean
    loading?: boolean
    dark?: boolean
  }>(),
  {
    warningText: '',
    submitLabel: '',
    loadingLabel: '',
    submitVariant: 'secondary',
    showBack: false,
    loading: false,
    dark: true
  }
)

const emit = defineEmits<{
  (e: 'submit', password: string): void
  (e: 'back'): void
}>()

const { t } = useI18n()
const resolvedSubmitLabel = computed(() => props.submitLabel || t('password.savePassword'))
const resolvedLoadingLabel = computed(() => props.loadingLabel || t('password.saving'))

const password = ref('')
const confirmPassword = ref('')

const checks = computed(() => {
  const v = password.value
  return {
    len: v.length >= 8,
    case: /[A-ZА-ЯЁ]/.test(v) && /[a-zа-яё]/.test(v),
    num: /\d/.test(v),
    sym: /[^A-Za-zА-Яа-яЁё0-9]/.test(v)
  }
})

const score = computed(() => Object.values(checks.value).filter(Boolean).length)

const barClass = computed(() => {
  if (score.value <= 1) return 'bad'
  if (score.value <= 3) return 'warn'
  return 'ok'
})

const strengthLabel = computed(() => {
  if (!password.value) return t('password.strengthEmpty')
  if (score.value <= 1) return t('password.strengthVeryWeak')
  if (score.value === 2) return t('password.strengthWeak')
  if (score.value === 3) return t('password.strengthAlmost')
  return t('password.strengthStrong')
})

const matched = computed(() => password.value.length > 0 && password.value === confirmPassword.value)
const canSubmit = computed(() => score.value === 4 && matched.value)

const onSubmit = () => {
  if (!canSubmit.value || props.loading) return
  emit('submit', password.value)
}
</script>

<style scoped>
.pw-setup-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.shame-alert {
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(242, 169, 59, 0.1);
  border: 1px solid rgba(242, 169, 59, 0.3);
  color: #F2C97D;
  font-size: 13px;
  line-height: 1.45;
}

.pw-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.strength-bar-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 2px;
}

.strength-bars {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}

.s-bar {
  height: 3px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.1);
  transition: background-color 0.2s ease;
}

.s-bar.bad {
  background: #E04F40;
}

.s-bar.warn {
  background: #F2A93B;
}

.s-bar.ok {
  background: #4CD137;
}

.strength-label {
  font-size: 12.5px;
  color: #8F9990;
}

.pw-rules {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 12px;
  font-size: 12.5px;
  color: #8F9990;
}

.pw-rule.met {
  color: #7FE06C;
}

.pw-match-ok {
  font-size: 12.5px;
  color: #7FE06C;
  padding-left: 2px;
}

.pw-match-err {
  font-size: 12.5px;
  color: #FF8A7E;
  padding-left: 2px;
}

.pw-actions {
  display: flex;
  gap: 10px;
  margin-top: 4px;
}

.pw-actions.is-row {
  flex-wrap: wrap;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 22px;
  border: none;
  border-radius: 12px;
  background: #4CD137;
  color: #071209;
  font: 600 15px var(--font-sans);
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.btn-primary:hover:not(:disabled) {
  background: #3DB82A;
}

.btn-primary:disabled,
.btn-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 20px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: transparent;
  color: #F2F5F1;
  font: 500 14.5px var(--font-sans);
  cursor: pointer;
  transition: all 0.15s ease;
}

.btn-secondary:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(255, 255, 255, 0.28);
}

.theme-light .shame-alert {
  background: #FFFBEB;
  border-color: rgba(242, 169, 59, 0.45);
  color: #92400E;
}

.theme-light .s-bar {
  background: rgba(15, 23, 42, 0.1);
}

.theme-light .strength-label,
.theme-light .pw-rules {
  color: #6B7280;
}

.theme-light .pw-rule.met,
.theme-light .pw-match-ok {
  color: #166534;
}

.theme-light .pw-match-err {
  color: #B91C1C;
}

.theme-light .btn-secondary {
  border-color: #D1D5DB;
  color: #111827;
}

.theme-light .btn-secondary:hover:not(:disabled) {
  background: rgba(15, 23, 42, 0.05);
  border-color: #9CA3AF;
}

.full {
  width: 100%;
}
</style>
