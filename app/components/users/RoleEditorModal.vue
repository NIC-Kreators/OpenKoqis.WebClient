<template>
  <Teleport to="body">
    <Transition name="ok-modal">
      <div
        v-if="open"
        class="modal-backdrop"
        role="dialog"
        aria-modal="true"
        @click.self="handleClose"
      >
        <div class="modal-card" :class="[dark ? 'theme-dark' : 'theme-light']">
          <div class="modal-head">
            <div>
              <h3 class="modal-title">
                {{
                  role
                    ? t('usersManagement.roleEditor.editTitle', { name: role.name })
                    : t('usersManagement.roleEditor.createTitle')
                }}
              </h3>
              <p class="modal-sub">
                {{
                  role
                    ? t('usersManagement.roleEditor.editSub')
                    : t('usersManagement.roleEditor.createSub')
                }}
              </p>
            </div>
            <button
              type="button"
              class="modal-close"
              :aria-label="t('common.close')"
              :disabled="isSaving"
              @click="handleClose"
            >
              <X :size="16" />
            </button>
          </div>

          <form id="role-editor-form" class="modal-body" @submit.prevent="handleSubmit">
            <AppInput
              v-model="draftName"
              :label="t('usersManagement.roleEditor.nameLabel')"
              :dark="dark"
              :error="nameErrors"
              required
            />

            <div class="perm-section">
              <div class="perm-head">
                <span class="field-caption">{{ t('usersManagement.roleEditor.permissionsLabel') }}</span>
                <div class="mode-switch">
                  <button
                    type="button"
                    class="mode-btn"
                    :class="{ active: mode === 'simple' }"
                    @click="mode = 'simple'"
                  >
                    {{ t('usersManagement.roleEditor.modeSimple') }}
                  </button>
                  <button
                    type="button"
                    class="mode-btn"
                    :class="{ active: mode === 'advanced' }"
                    @click="mode = 'advanced'"
                  >
                    {{ t('usersManagement.roleEditor.modeAdvanced') }}
                  </button>
                </div>
              </div>

              <!-- SIMPLE MODE -->
              <div v-if="mode === 'simple'" class="simple-box">
                <label class="check-row is-featured">
                  <input
                    type="checkbox"
                    class="check-input"
                    :checked="simpleState.readOnly"
                    @change="onToggleReadOnly"
                  />
                  <div>
                    <div class="check-title">{{ t('usersManagement.roleEditor.readOnly') }}</div>
                    <div class="check-hint">{{ t('usersManagement.roleEditor.readOnlyHint') }}</div>
                  </div>
                </label>

                <div class="simple-divider" />

                <div class="simple-group-title">
                  {{ t('usersManagement.roleEditor.domainsTitle') }}
                </div>

                <div class="domain-list">
                  <label
                    v-for="dom in SIMPLE_ROLE_DOMAINS"
                    :key="dom.id"
                    class="check-row"
                  >
                    <input
                      type="checkbox"
                      class="check-input"
                      :checked="simpleState.activeDomains.has(dom.id)"
                      @change="onToggleDomain(dom.id)"
                    />
                    <span class="check-title">{{ t(dom.labelKey) }}</span>
                  </label>
                </div>

                <div
                  v-if="!simpleState.isExactMatch && draftAccesses.size > 0"
                  class="custom-notice"
                >
                  <span>{{ t('usersManagement.roleEditor.customNotice') }}</span>
                  <button
                    type="button"
                    class="link-btn"
                    @click="mode = 'advanced'"
                  >
                    {{ t('usersManagement.roleEditor.openAdvanced') }} →
                  </button>
                </div>
              </div>

              <!-- ADVANCED MODE -->
              <div v-else class="advanced-wrap">
                <div class="perm-matrix">
                  <div v-for="res in resources" :key="res.name" class="perm-row">
                    <span class="perm-res">{{ formatResourceLabel(res.name) }}</span>
                    <div class="perm-chips">
                      <button
                        v-for="perm in res.permissions"
                        :key="`${res.name}:${perm}`"
                        type="button"
                        class="perm-chip"
                        :class="{ 'is-active': draftAccesses.has(`${res.name}:${perm}`) }"
                        :disabled="!hasAccess(res.name, perm)"
                        :title="
                          !hasAccess(res.name, perm)
                            ? t('usersManagement.drawer.legendUnavailableTooltip')
                            : undefined
                        "
                        @click="togglePermission(res.name, perm)"
                      >
                        {{ formatPermLabel(perm) }}
                      </button>
                    </div>
                  </div>
                </div>
                <p class="matrix-hint">{{ t('usersManagement.roleEditor.actorScopeHint') }}</p>
              </div>
            </div>

            <div v-if="formError" class="inline-error" role="alert">
              <div>{{ formError }}</div>
              <ul v-if="unmappedErrors.length > 0" class="inline-error-list">
                <li v-for="(msg, idx) in unmappedErrors" :key="idx">{{ msg }}</li>
              </ul>
            </div>
          </form>

          <div class="modal-foot">
            <button
              type="button"
              class="btn btn-secondary"
              :disabled="isSaving"
              @click="handleClose"
            >
              {{ t('common.cancel') }}
            </button>
            <button
              type="submit"
              form="role-editor-form"
              class="btn btn-primary"
              :disabled="isSaving || !draftName.trim()"
            >
              {{ isSaving ? t('usersManagement.actions.saving') : t('usersManagement.actions.save') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { X } from 'lucide-vue-next'
import type { ResourceResponse, RoleResponse, RoleSummaryResponse } from '~/api/types'
import { mapValidationErrors } from '~/api/http/HttpOpenKoqisApi'
import { useApi } from '~/composables/useApi'
import { useAuth } from '~/composables/useAuth'
import { useToast } from '~/composables/useToast'
import {
  SIMPLE_ROLE_DOMAINS,
  buildSimpleRoleAccessSet,
  inferSimpleRoleState,
  parseAccessSet,
  serializeAccessSet
} from '~/utils/access'

const props = defineProps<{
  open: boolean
  dark: boolean
  role: RoleSummaryResponse | null
  resources: ResourceResponse[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'saved', role: RoleResponse): void
}>()

const { t, te } = useI18n()
const api = useApi()
const toast = useToast()
const { hasAccess } = useAuth()

const draftName = ref('')
const draftAccesses = ref<Set<string>>(new Set())
const mode = ref<'simple' | 'advanced'>('simple')
const touchedName = ref(false)
const serverNameErrors = ref<string[]>([])
const formError = ref<string | null>(null)
const unmappedErrors = ref<string[]>([])
const isSaving = ref(false)

watch(
  () => [props.open, props.role?.id] as const,
  ([isOpen]) => {
    if (!isOpen) return
    draftName.value = props.role?.name ?? ''
    draftAccesses.value = parseAccessSet(props.role?.accesses ?? [])
    mode.value = 'simple'
    touchedName.value = false
    serverNameErrors.value = []
    formError.value = null
    unmappedErrors.value = []
  }
)

watch(draftName, () => {
  touchedName.value = true
  serverNameErrors.value = []
  formError.value = null
})

const clientNameError = computed(() => {
  if (!touchedName.value) return ''
  return draftName.value.trim().length === 0 ? t('usersManagement.roleEditor.nameRequired') : ''
})

const nameErrors = computed(() => {
  const list = [...serverNameErrors.value]
  if (clientNameError.value && !list.includes(clientNameError.value)) {
    list.unshift(clientNameError.value)
  }
  return list
})

const simpleState = computed(() =>
  inferSimpleRoleState(draftAccesses.value, props.resources, hasAccess)
)

const onToggleReadOnly = (e: Event) => {
  const checked = (e.target as HTMLInputElement).checked
  const domains = new Set(simpleState.value.activeDomains)
  draftAccesses.value = buildSimpleRoleAccessSet(domains, checked, props.resources, hasAccess)
}

const onToggleDomain = (domainId: string) => {
  const domains = new Set(simpleState.value.activeDomains)
  if (domains.has(domainId)) domains.delete(domainId)
  else domains.add(domainId)
  draftAccesses.value = buildSimpleRoleAccessSet(
    domains,
    simpleState.value.readOnly,
    props.resources,
    hasAccess
  )
}

const togglePermission = (res: string, perm: string) => {
  if (!hasAccess(res, perm)) return
  const key = `${res}:${perm}`
  const next = new Set(draftAccesses.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  draftAccesses.value = next
}

const formatResourceLabel = (resName: string) => {
  const key = `usersManagement.resources.${resName.toLowerCase()}`
  return te(key) ? t(key) : resName
}

const formatPermLabel = (perm: string) => {
  const key = `usersManagement.permissions.${perm.toLowerCase()}`
  return te(key) ? t(key) : perm
}

const handleSubmit = async () => {
  touchedName.value = true
  const name = draftName.value.trim()
  if (!name || isSaving.value) return

  isSaving.value = true
  serverNameErrors.value = []
  formError.value = null
  unmappedErrors.value = []

  try {
    const accesses = serializeAccessSet(draftAccesses.value)
    const saved = props.role
      ? await api.roles.updateRole(props.role.id, { name, accesses })
      : await api.roles.createRole({ name, accesses })

    toast.push({
      tone: 'green',
      title: props.role
        ? t('usersManagement.roleEditor.toasts.updated', { name: saved.name })
        : t('usersManagement.roleEditor.toasts.created', { name: saved.name }),
      autoHideMs: 3500
    })
    emit('saved', saved)
    emit('close')
  } catch (err: unknown) {
    const { fieldErrors, unmappedErrors: extra } = mapValidationErrors(err, ['name'], {
      name: ['name', 'rolename', 'role_name', /role/i]
    })
    serverNameErrors.value = fieldErrors.name ?? []
    unmappedErrors.value = extra
    formError.value =
      err instanceof Error && err.message ? err.message : t('usersManagement.roleEditor.error')
  } finally {
    isSaving.value = false
  }
}

const handleClose = () => {
  if (isSaving.value) return
  emit('close')
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 90;
  background: rgba(5, 8, 6, 0.62);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.modal-card {
  width: 100%;
  max-width: 600px;
  max-height: calc(100vh - 40px);
  border-radius: 22px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: var(--font-sans);
}

.modal-card.theme-dark {
  background: #131815;
  border: 1px solid #2A332D;
  color: #F2F5F1;
  box-shadow: 0 28px 72px rgba(0, 0, 0, 0.68);
  --r-muted: #8F9990;
  --r-surface-2: #18201B;
  --r-border: #263029;
}

.modal-card.theme-light {
  background: #FFFFFF;
  border: 1px solid #E2E5EC;
  color: #111827;
  box-shadow: 0 24px 64px rgba(15, 23, 42, 0.18);
  --r-muted: #6B7280;
  --r-surface-2: #F8F9FB;
  --r-border: #E2E5EC;
}

.modal-head {
  padding: 22px 24px 16px;
  border-bottom: 1px solid var(--r-border);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.modal-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.modal-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--r-muted);
}

.modal-close {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: var(--r-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex: none;
}

.modal-close:hover:not(:disabled) {
  color: inherit;
  background: rgba(128, 128, 128, 0.14);
}

.modal-body {
  padding: 20px 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.perm-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.perm-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.field-caption {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--r-muted);
}

.mode-switch {
  display: inline-flex;
  padding: 3px;
  border-radius: 10px;
  background: var(--r-surface-2);
  border: 1px solid var(--r-border);
  gap: 2px;
}

.mode-btn {
  border: none;
  background: transparent;
  color: var(--r-muted);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  padding: 5px 12px;
  border-radius: 7px;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.mode-btn.active {
  background: rgba(76, 209, 55, 0.18);
  color: #1F6E14;
}

.theme-dark .mode-btn.active {
  color: #8CE868;
}

.simple-box {
  padding: 16px;
  border-radius: 16px;
  border: 1px solid var(--r-border);
  background: var(--r-surface-2);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.simple-divider {
  height: 1px;
  background: var(--r-border);
}

.simple-group-title {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--r-muted);
}

.domain-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.check-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  cursor: pointer;
}

.check-input {
  width: 17px;
  height: 17px;
  margin-top: 2px;
  accent-color: #4CD137;
  cursor: pointer;
  flex: none;
}

.check-title {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.35;
}

.check-hint {
  margin-top: 2px;
  font-size: 12px;
  color: var(--r-muted);
  line-height: 1.4;
}

.custom-notice {
  padding: 11px 13px;
  border-radius: 11px;
  background: rgba(242, 169, 59, 0.13);
  border: 1px solid rgba(242, 169, 59, 0.3);
  font-size: 12.5px;
  line-height: 1.4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.link-btn {
  border: none;
  background: transparent;
  color: #4CD137;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
  white-space: nowrap;
}

.link-btn:hover {
  text-decoration: underline;
}

.advanced-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.perm-matrix {
  border: 1px solid var(--r-border);
  border-radius: 14px;
  overflow: hidden;
  background: var(--r-surface-2);
}

.perm-row {
  padding: 11px 14px;
  border-bottom: 1px solid var(--r-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.perm-row:last-child {
  border-bottom: none;
}

.perm-res {
  font-size: 13px;
  font-weight: 600;
  min-width: 120px;
}

.perm-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.perm-chip {
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid var(--r-border);
  background: transparent;
  color: var(--r-muted);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}

.perm-chip:hover:not(:disabled) {
  border-color: #4CD137;
  color: inherit;
}

.perm-chip.is-active {
  background: rgba(76, 209, 55, 0.18);
  border-color: rgba(76, 209, 55, 0.45);
  color: #1F6E14;
  font-weight: 600;
}

.theme-dark .perm-chip.is-active {
  color: #8CE868;
}

.perm-chip:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.matrix-hint {
  margin: 0;
  font-size: 12px;
  color: var(--r-muted);
}

.inline-error {
  padding: 11px 14px;
  border-radius: 12px;
  background: rgba(224, 79, 64, 0.14);
  color: #E04F40;
  font-size: 13px;
}

.theme-dark .inline-error {
  color: #FCA5A5;
}

.inline-error-list {
  margin: 6px 0 0;
  padding-left: 18px;
}

.modal-foot {
  padding: 15px 24px 18px;
  border-top: 1px solid var(--r-border);
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.btn {
  height: 40px;
  padding: 0 18px;
  border-radius: 11px;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  border: 1px solid transparent;
  cursor: pointer;
  transition: background 0.15s ease, opacity 0.15s ease;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.btn-primary {
  background: #4CD137;
  color: #071705;
}

.btn-primary:hover:not(:disabled) {
  background: #3DB82A;
}

.btn-secondary {
  background: transparent;
  border-color: var(--r-border);
  color: inherit;
}

.btn-secondary:hover:not(:disabled) {
  background: rgba(128, 128, 128, 0.1);
}

.ok-modal-enter-active,
.ok-modal-leave-active {
  transition: opacity 0.18s ease;
}
.ok-modal-enter-active .modal-card,
.ok-modal-leave-active .modal-card {
  transition: transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.18s ease;
}
.ok-modal-enter-from,
.ok-modal-leave-to {
  opacity: 0;
}
.ok-modal-enter-from .modal-card,
.ok-modal-leave-to .modal-card {
  transform: scale(0.96) translateY(8px);
  opacity: 0;
}
</style>
