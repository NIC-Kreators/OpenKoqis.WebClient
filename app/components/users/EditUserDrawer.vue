<template>
  <Teleport to="body">
    <Transition name="ok-drawer">
      <div
        v-if="open && user"
        class="drawer-backdrop"
        role="dialog"
        aria-modal="true"
        @click.self="handleClose"
      >
        <div class="drawer-panel" :class="[dark ? 'theme-dark' : 'theme-light']">
          <!-- Drawer Header -->
          <div class="drawer-head">
            <div class="drawer-user">
              <span
                class="avatar-md"
                :style="{ background: avatarTone.bg, color: avatarTone.ink }"
              >
                {{ getUserInitials(user.fullName) }}
              </span>
              <div class="drawer-user-meta">
                <div class="drawer-title-row">
                  <h3 class="drawer-title">{{ user.fullName }}</h3>
                  <span v-if="user.isRoot" class="badge-root">
                    {{ t('usersManagement.table.rootBadge') }}
                  </span>
                </div>
                <p class="drawer-sub">@{{ user.login }}</p>
              </div>
            </div>
            <button
              type="button"
              class="drawer-close"
              :aria-label="t('common.close')"
              :disabled="isSaving"
              @click="handleClose"
            >
              <X :size="17" />
            </button>
          </div>

          <!-- Drawer Tabs -->
          <div class="drawer-tabs">
            <button
              type="button"
              class="drawer-tab"
              :class="{ active: activeTab === 'profile' }"
              @click="activeTab = 'profile'"
            >
              <UserCog :size="15" />
              <span>{{ t('usersManagement.drawer.profileTab') }}</span>
            </button>
            <button
              type="button"
              class="drawer-tab"
              :class="{ active: activeTab === 'access' }"
              :disabled="!canEditAccess && !user.isRoot"
              @click="activeTab = 'access'"
            >
              <Shield :size="15" />
              <span>{{ t('usersManagement.drawer.accessTab') }}</span>
            </button>
          </div>

          <!-- Drawer Body -->
          <div class="drawer-body">
            <!-- PROFILE TAB -->
            <form
              v-if="activeTab === 'profile'"
              id="drawer-profile-form"
              class="form-stack"
              @submit.prevent="handleSaveProfile"
            >
              <AppInput
                :model-value="user.login"
                :label="t('usersManagement.addUser.login')"
                :hint="t('usersManagement.drawer.loginImmutable')"
                :dark="dark"
                disabled
              />
              <AppInput
                v-model="profileForm.fullName"
                :label="t('usersManagement.addUser.fullName')"
                autocomplete="name"
                :dark="dark"
                :error="fullNameErrors"
                :disabled="!canEditProfile"
                required
              />
              <AppInput
                v-model="profileForm.email"
                type="email"
                :label="t('usersManagement.addUser.email')"
                autocomplete="email"
                inputmode="email"
                :dark="dark"
                :error="emailErrors"
                :disabled="!canEditProfile"
              />
              <AppInput
                v-model="profileForm.phoneNumber"
                type="tel"
                :label="t('usersManagement.addUser.phone')"
                autocomplete="tel"
                inputmode="tel"
                :dark="dark"
                :error="phoneErrors"
                :disabled="!canEditProfile"
              />

              <div v-if="saveError" class="inline-error" role="alert">
                <div>{{ saveError }}</div>
                <ul v-if="unmappedErrors.length > 0" class="inline-error-list">
                  <li v-for="(msg, idx) in unmappedErrors" :key="idx">{{ msg }}</li>
                </ul>
              </div>
            </form>

            <!-- ACCESS TAB -->
            <div v-else class="form-stack">
              <div v-if="user.isRoot" class="root-notice">
                <ShieldCheck :size="18" class="root-notice-ico" />
                <span>{{ t('usersManagement.drawer.rootAccessNotice') }}</span>
              </div>

              <template v-else>
                <div class="select-field">
                  <label for="drawer-role-select" class="field-caption">
                    {{ t('usersManagement.drawer.roleLabel') }}
                  </label>
                  <select
                    id="drawer-role-select"
                    v-model="draftRoleId"
                    class="select-ctrl"
                    :disabled="!canEditAccess"
                  >
                    <option value="">{{ t('usersManagement.drawer.noRoleOption') }}</option>
                    <option v-for="role in roles" :key="role.id" :value="role.id">
                      {{ role.name }}
                    </option>
                  </select>
                </div>

                <div class="matrix-section">
                  <div class="matrix-head">
                    <span class="field-caption">{{ t('usersManagement.drawer.permissionsLabel') }}</span>
                    <div class="matrix-legend">
                      <span class="legend-item">
                        <span class="legend-dot is-role" />
                        <span>{{ t('usersManagement.drawer.legendRole') }}</span>
                      </span>
                      <span class="legend-item">
                        <span class="legend-dot is-ded" />
                        <span>{{ t('usersManagement.drawer.legendDedicated') }}</span>
                      </span>
                    </div>
                  </div>

                  <div class="perm-matrix">
                    <div v-for="res in resources" :key="res.name" class="perm-row">
                      <span class="perm-res">{{ formatResourceLabel(res.name) }}</span>
                      <div class="perm-chips">
                        <button
                          v-for="perm in res.permissions"
                          :key="`${res.name}:${perm}`"
                          type="button"
                          class="perm-chip"
                          :class="getChipClasses(res.name, perm)"
                          :disabled="isChipDisabled(res.name, perm)"
                          :title="getChipTooltip(res.name, perm)"
                          @click="toggleDedicated(res.name, perm)"
                        >
                          {{ formatPermLabel(perm) }}
                        </button>
                      </div>
                    </div>
                  </div>

                  <p class="matrix-hint">{{ t('usersManagement.drawer.actorScopeHint') }}</p>
                </div>

                <div v-if="saveError" class="inline-error" role="alert">
                  {{ saveError }}
                </div>
              </template>
            </div>
          </div>

          <!-- Drawer Footer -->
          <div class="drawer-foot">
            <button
              type="button"
              class="btn btn-secondary"
              :disabled="isSaving"
              @click="handleClose"
            >
              {{ t('common.cancel') }}
            </button>

            <button
              v-if="activeTab === 'profile' && canEditProfile"
              type="submit"
              form="drawer-profile-form"
              class="btn btn-primary"
              :disabled="isSaving || !isProfileDirty || hasProfileValidationError"
            >
              {{ isSaving ? t('usersManagement.actions.saving') : t('usersManagement.actions.save') }}
            </button>

            <button
              v-else-if="activeTab === 'access' && !user.isRoot && canEditAccess"
              type="button"
              class="btn btn-primary"
              :disabled="isSaving || !isAccessDirty"
              @click="handleSaveAccess"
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
import { ref, reactive, computed, watch } from 'vue'
import { Shield, ShieldCheck, UserCog, X } from 'lucide-vue-next'
import type { ResourceResponse, RoleSummaryResponse, UserResponse } from '~/api/types'
import { mapValidationErrors } from '~/api/http/HttpOpenKoqisApi'
import { useApi } from '~/composables/useApi'
import { useAuth } from '~/composables/useAuth'
import { useToast } from '~/composables/useToast'
import {
  getAvatarTone,
  getUserInitials,
  parseAccessSet,
  serializeAccessSet
} from '~/utils/access'

const props = defineProps<{
  open: boolean
  dark: boolean
  user: UserResponse | null
  initialTab: 'profile' | 'access'
  roles: RoleSummaryResponse[]
  resources: ResourceResponse[]
  canEditProfile: boolean
  canEditAccess: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'updated', user: UserResponse): void
}>()

const { t, te } = useI18n()
const api = useApi()
const toast = useToast()
const { hasAccess } = useAuth()

const activeTab = ref<'profile' | 'access'>('profile')
const isSaving = ref(false)
const saveError = ref<string | null>(null)
const unmappedErrors = ref<string[]>([])

const profileForm = reactive({
  fullName: '',
  email: '',
  phoneNumber: ''
})

const serverErrors = reactive<{
  fullName: string[]
  email: string[]
  phoneNumber: string[]
}>({
  fullName: [],
  email: [],
  phoneNumber: []
})

const draftRoleId = ref('')
const draftDedicated = ref<Set<string>>(new Set())

const avatarTone = computed(() =>
  getAvatarTone(props.user?.login || props.user?.fullName || 'u', props.dark)
)

const syncFromUser = () => {
  const u = props.user
  if (!u) return
  activeTab.value = props.initialTab === 'access' && !u.isRoot ? 'access' : 'profile'
  profileForm.fullName = u.fullName
  profileForm.email = u.email ?? ''
  profileForm.phoneNumber = u.phoneNumber ?? ''
  draftRoleId.value = u.roleId ?? ''
  draftDedicated.value = parseAccessSet(u.dedicatedAccess)
  saveError.value = null
  unmappedErrors.value = []
  serverErrors.fullName = []
  serverErrors.email = []
  serverErrors.phoneNumber = []
}

watch(
  () => [props.open, props.user?.id, props.initialTab] as const,
  ([isOpen]) => {
    if (isOpen && props.user) {
      syncFromUser()
    }
  }
)

watch(() => profileForm.fullName, () => {
  serverErrors.fullName = []
  saveError.value = null
})
watch(() => profileForm.email, () => {
  serverErrors.email = []
  saveError.value = null
})
watch(() => profileForm.phoneNumber, () => {
  serverErrors.phoneNumber = []
  saveError.value = null
})

// Profile validation
const isProfileDirty = computed(() => {
  if (!props.user) return false
  return (
    profileForm.fullName.trim() !== (props.user.fullName ?? '').trim() ||
    profileForm.email.trim() !== (props.user.email ?? '').trim() ||
    profileForm.phoneNumber.trim() !== (props.user.phoneNumber ?? '').trim()
  )
})

const clientFullNameError = computed(() =>
  profileForm.fullName.trim().length === 0
    ? t('usersManagement.addUser.validation.fullNameRequired')
    : ''
)

const clientEmailError = computed(() => {
  const email = profileForm.email.trim()
  if (!email) return ''
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ? ''
    : t('usersManagement.addUser.validation.emailInvalid')
})

const clientPhoneError = computed(() => {
  const phone = profileForm.phoneNumber.trim()
  if (!phone) return ''
  const validChars = /^\+?[\d\s\-()]+$/.test(phone)
  const digits = phone.replace(/\D/g, '').length
  return validChars && digits >= 7 && digits <= 15
    ? ''
    : t('usersManagement.addUser.validation.phoneInvalid')
})

const fullNameErrors = computed(() => {
  const list = [...serverErrors.fullName]
  if (clientFullNameError.value && !list.includes(clientFullNameError.value)) {
    list.unshift(clientFullNameError.value)
  }
  return list
})

const emailErrors = computed(() => {
  const list = [...serverErrors.email]
  if (clientEmailError.value && !list.includes(clientEmailError.value)) {
    list.unshift(clientEmailError.value)
  }
  return list
})

const phoneErrors = computed(() => {
  const list = [...serverErrors.phoneNumber]
  if (clientPhoneError.value && !list.includes(clientPhoneError.value)) {
    list.unshift(clientPhoneError.value)
  }
  return list
})

const hasProfileValidationError = computed(() =>
  Boolean(clientFullNameError.value || clientEmailError.value || clientPhoneError.value)
)

// Access matrix helpers
const selectedRole = computed(() =>
  props.roles.find(r => r.id === draftRoleId.value) ?? null
)

const roleAccessSet = computed(() =>
  parseAccessSet(selectedRole.value?.accesses ?? [])
)

const isAccessDirty = computed(() => {
  if (!props.user) return false
  if ((draftRoleId.value || null) !== (props.user.roleId ?? null)) return true
  const orig = parseAccessSet(props.user.dedicatedAccess)
  if (orig.size !== draftDedicated.value.size) return true
  for (const key of orig) {
    if (!draftDedicated.value.has(key)) return true
  }
  return false
})

const formatResourceLabel = (resName: string) => {
  const key = `usersManagement.resources.${resName.toLowerCase()}`
  return te(key) ? t(key) : resName
}

const formatPermLabel = (perm: string) => {
  const key = `usersManagement.permissions.${perm.toLowerCase()}`
  return te(key) ? t(key) : perm
}

const getChipClasses = (res: string, perm: string) => {
  const key = `${res}:${perm}`
  const fromRole = roleAccessSet.value.has(key)
  const isDed = !fromRole && draftDedicated.value.has(key)
  return {
    'from-role': fromRole,
    'is-dedicated': isDed
  }
}

const isChipDisabled = (res: string, perm: string) => {
  if (!props.canEditAccess) return true
  const key = `${res}:${perm}`
  if (roleAccessSet.value.has(key)) return true
  return !hasAccess(res, perm)
}

const getChipTooltip = (res: string, perm: string) => {
  const key = `${res}:${perm}`
  if (roleAccessSet.value.has(key)) {
    return t('usersManagement.drawer.legendInheritedTooltip')
  }
  if (!hasAccess(res, perm)) {
    return t('usersManagement.drawer.legendUnavailableTooltip')
  }
  return t('usersManagement.drawer.legendToggleTooltip')
}

const toggleDedicated = (res: string, perm: string) => {
  if (isChipDisabled(res, perm)) return
  const key = `${res}:${perm}`
  const next = new Set(draftDedicated.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  draftDedicated.value = next
}

const handleSaveProfile = async () => {
  if (!props.user || isSaving.value || !isProfileDirty.value || hasProfileValidationError.value) {
    return
  }
  isSaving.value = true
  saveError.value = null
  unmappedErrors.value = []
  serverErrors.fullName = []
  serverErrors.email = []
  serverErrors.phoneNumber = []

  try {
    const updated = await api.users.updateUserProfile(props.user.id, {
      fullName: profileForm.fullName.trim(),
      email: profileForm.email.trim() || null,
      phoneNumber: profileForm.phoneNumber.trim() || null
    })
    toast.push({
      tone: 'green',
      title: t('usersManagement.drawer.toasts.profileSaved'),
      autoHideMs: 3500
    })
    emit('updated', updated)
    emit('close')
  } catch (err: unknown) {
    const { fieldErrors, unmappedErrors: extra } = mapValidationErrors(
      err,
      ['fullName', 'email', 'phoneNumber'],
      {
        fullName: ['fullname', 'full_name', /name/i],
        email: ['email', 'e-mail', 'mail'],
        phoneNumber: ['phonenumber', 'phone_number', 'phone']
      }
    )
    serverErrors.fullName = fieldErrors.fullName ?? []
    serverErrors.email = fieldErrors.email ?? []
    serverErrors.phoneNumber = fieldErrors.phoneNumber ?? []
    unmappedErrors.value = extra
    saveError.value =
      err instanceof Error && err.message
        ? err.message
        : t('usersManagement.drawer.errors.profileSave')
  } finally {
    isSaving.value = false
  }
}

const handleSaveAccess = async () => {
  if (!props.user || isSaving.value || !isAccessDirty.value) return
  isSaving.value = true
  saveError.value = null

  try {
    // Strip any dedicated permissions that are already covered by the selected role
    const cleaned = new Set<string>()
    for (const key of draftDedicated.value) {
      if (!roleAccessSet.value.has(key)) {
        cleaned.add(key)
      }
    }
    const updated = await api.users.updateUserAccess(props.user.id, {
      roleId: draftRoleId.value || null,
      dedicatedAccess: serializeAccessSet(cleaned)
    })
    toast.push({
      tone: 'green',
      title: t('usersManagement.drawer.toasts.accessSaved'),
      autoHideMs: 3500
    })
    emit('updated', updated)
    emit('close')
  } catch (err: unknown) {
    saveError.value =
      err instanceof Error && err.message
        ? err.message
        : t('usersManagement.drawer.errors.accessSave')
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
.drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 90;
  background: rgba(5, 8, 6, 0.54);
  backdrop-filter: blur(5px);
  display: flex;
  justify-content: flex-end;
}

.drawer-panel {
  width: 100%;
  max-width: 520px;
  height: 100vh;
  display: flex;
  flex-direction: column;
  font-family: var(--font-sans);
}

.drawer-panel.theme-dark {
  background: #111613;
  border-left: 1px solid #263029;
  color: #F2F5F1;
  box-shadow: -20px 0 60px rgba(0, 0, 0, 0.58);
  --d-muted: #8F9990;
  --d-surface-2: #171D19;
  --d-border: #242D27;
  --d-input-bg: rgba(11, 13, 12, 0.9);
}

.drawer-panel.theme-light {
  background: #FFFFFF;
  border-left: 1px solid #E2E5EC;
  color: #111827;
  box-shadow: -16px 0 48px rgba(15, 23, 42, 0.14);
  --d-muted: #6B7280;
  --d-surface-2: #F8F9FB;
  --d-border: #E2E5EC;
  --d-input-bg: #FFFFFF;
}

.drawer-head {
  padding: 20px 24px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.drawer-user {
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
}

.avatar-md {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  flex: none;
}

.drawer-user-meta {
  min-width: 0;
}

.drawer-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.drawer-title {
  margin: 0;
  font-size: 16.5px;
  font-weight: 700;
  line-height: 1.25;
}

.drawer-sub {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--d-muted);
}

.badge-root {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(242, 169, 59, 0.16);
  color: #D97706;
}

.theme-dark .badge-root {
  color: #F2A93B;
}

.drawer-close {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: var(--d-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex: none;
}

.drawer-close:hover:not(:disabled) {
  color: inherit;
  background: rgba(128, 128, 128, 0.14);
}

.drawer-tabs {
  padding: 0 24px;
  border-bottom: 1px solid var(--d-border);
  display: flex;
  gap: 6px;
}

.drawer-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 10px 14px;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--d-muted);
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  margin-bottom: -1px;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.drawer-tab:hover:not(:disabled) {
  color: inherit;
}

.drawer-tab.active {
  color: #4CD137;
  border-bottom-color: #4CD137;
}

.drawer-tab:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 22px 24px;
}

.form-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.select-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-caption {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--d-muted);
}

.select-ctrl {
  height: 46px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1px solid var(--d-border);
  background: var(--d-input-bg);
  color: inherit;
  font-family: inherit;
  font-size: 14px;
  outline: none;
}

.select-ctrl:focus {
  border-color: #4CD137;
}

.root-notice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px 16px;
  border-radius: 14px;
  background: rgba(76, 209, 55, 0.1);
  border: 1px solid rgba(76, 209, 55, 0.25);
  font-size: 13.5px;
  line-height: 1.45;
}

.root-notice-ico {
  color: #4CD137;
  flex: none;
  margin-top: 1px;
}

.matrix-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.matrix-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.matrix-legend {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 11.5px;
  color: var(--d-muted);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.legend-dot.is-role {
  background: #9CA3AF;
}

.legend-dot.is-ded {
  background: #4CD137;
}

.perm-matrix {
  border: 1px solid var(--d-border);
  border-radius: 14px;
  overflow: hidden;
  background: var(--d-surface-2);
}

.perm-row {
  padding: 11px 14px;
  border-bottom: 1px solid var(--d-border);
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
  min-width: 110px;
}

.perm-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.perm-chip {
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid var(--d-border);
  background: transparent;
  color: var(--d-muted);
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

.perm-chip.from-role {
  background: rgba(156, 163, 175, 0.18);
  border-color: rgba(156, 163, 175, 0.35);
  color: inherit;
  opacity: 0.8;
  cursor: default;
}

.perm-chip.is-dedicated {
  background: rgba(76, 209, 55, 0.18);
  border-color: rgba(76, 209, 55, 0.45);
  color: #1F6E14;
  font-weight: 600;
}

.theme-dark .perm-chip.is-dedicated {
  color: #8CE868;
}

.perm-chip:disabled:not(.from-role) {
  opacity: 0.38;
  cursor: not-allowed;
}

.matrix-hint {
  margin: 0;
  font-size: 12px;
  color: var(--d-muted);
}

.inline-error {
  padding: 11px 14px;
  border-radius: 12px;
  background: rgba(224, 79, 64, 0.14);
  color: #E04F40;
  font-size: 13px;
  line-height: 1.4;
}

.theme-dark .inline-error {
  color: #FCA5A5;
}

.inline-error-list {
  margin: 6px 0 0;
  padding-left: 18px;
}

.drawer-foot {
  padding: 15px 24px 18px;
  border-top: 1px solid var(--d-border);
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
  border-color: var(--d-border);
  color: inherit;
}

.btn-secondary:hover:not(:disabled) {
  background: rgba(128, 128, 128, 0.1);
}

.ok-drawer-enter-active,
.ok-drawer-leave-active {
  transition: opacity 0.2s ease;
}
.ok-drawer-enter-active .drawer-panel,
.ok-drawer-leave-active .drawer-panel {
  transition: transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.ok-drawer-enter-from,
.ok-drawer-leave-to {
  opacity: 0;
}
.ok-drawer-enter-from .drawer-panel,
.ok-drawer-leave-to .drawer-panel {
  transform: translateX(100%);
}
</style>
