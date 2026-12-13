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
                {{ createdInvite ? t('usersManagement.addUser.inviteCreatedTitle') : t('usersManagement.addUser.title') }}
              </h3>
              <p class="modal-sub">
                {{
                  createdInvite
                    ? t('usersManagement.addUser.inviteCreatedSub', { name: createdUserName })
                    : isDirectoryMode
                      ? t('usersManagement.addUser.subtitleDirectory')
                      : t('usersManagement.addUser.subtitleInvite')
                }}
              </p>
            </div>
            <button
              type="button"
              class="modal-close"
              :aria-label="t('common.close')"
              :disabled="isSubmitting"
              @click="handleClose"
            >
              <X :size="16" />
            </button>
          </div>

          <!-- INVITE GENERATED STATE -->
          <div v-if="createdInvite" class="modal-body">
            <div class="invite-panel">
              <div class="invite-block">
                <span class="invite-label">{{ t('usersManagement.addUser.inviteLinkLabel') }}</span>
                <div class="invite-link-row">
                  <code class="invite-link-val">{{ inviteUrl }}</code>
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    @click="copyText(inviteUrl, t('usersManagement.addUser.toasts.linkCopied'))"
                  >
                    <Copy :size="14" />
                    <span>{{ t('usersManagement.actions.copyLink') }}</span>
                  </button>
                </div>
              </div>

              <div class="invite-code-row">
                <div>
                  <div class="invite-label">{{ t('usersManagement.addUser.inviteCodeLabel') }}</div>
                  <button
                    type="button"
                    class="invite-code-pill"
                    :title="t('usersManagement.actions.copyCode')"
                    @click="copyText(createdInvite.code, t('usersManagement.addUser.toasts.codeCopied'))"
                  >
                    <span>{{ formattedInviteCode }}</span>
                    <Copy :size="13" />
                  </button>
                </div>

                <span v-if="formattedExpiresAt" class="invite-exp-badge">
                  {{ t('usersManagement.addUser.inviteExpires', { date: formattedExpiresAt }) }}
                </span>
              </div>
            </div>

            <p class="helper-note">
              <ShieldCheck :size="15" class="helper-note-ico" />
              <span>{{ t('usersManagement.addUser.inviteNote') }}</span>
            </p>
          </div>

          <!-- CREATE USER FORM -->
          <form v-else id="add-user-form" class="modal-body" @submit.prevent="handleSubmit">
            <!-- External Directory Account Picker (SSO-only mode) -->
            <div v-if="isDirectoryMode" class="dir-section">
              <label class="field-caption">{{ t('usersManagement.addUser.directoryLabel') }} *</label>
              <div class="dir-picker">
                <div class="dir-search">
                  <Search :size="15" class="dir-search-ico" />
                  <input
                    v-model="directoryTerm"
                    type="text"
                    class="dir-search-input"
                    :placeholder="t('usersManagement.addUser.directorySearch')"
                  />
                </div>
                <div class="dir-list">
                  <div v-if="isLoadingIdentities" class="dir-empty">
                    <AppLoader size="sm" />
                  </div>
                  <div v-else-if="identities.length === 0" class="dir-empty">
                    {{ t('usersManagement.addUser.directoryEmpty') }}
                  </div>
                  <button
                    v-for="item in identities"
                    v-else
                    :key="item.id"
                    type="button"
                    class="dir-row"
                    :class="{
                      'is-selected': selectedIdentityLogin === item.login,
                      'is-disabled': item.isLinked || !item.isEnabled
                    }"
                    :disabled="item.isLinked || !item.isEnabled"
                    @click="selectIdentity(item)"
                  >
                    <span class="dir-row-login">@{{ item.login }}</span>
                    <span
                      class="dir-status-badge"
                      :class="
                        item.isLinked
                          ? 'is-muted'
                          : !item.isEnabled
                            ? 'is-danger'
                            : 'is-green'
                      "
                    >
                      {{
                        item.isLinked
                          ? t('usersManagement.addUser.statusLinked')
                          : !item.isEnabled
                            ? t('usersManagement.addUser.statusDisabled')
                            : t('usersManagement.addUser.statusFree')
                      }}
                    </span>
                  </button>
                </div>
              </div>
              <div v-if="directoryError" class="field-err">{{ directoryError }}</div>
            </div>

            <div class="field-row">
              <AppInput
                v-if="!isDirectoryMode"
                v-model="form.login"
                :label="t('usersManagement.addUser.login')"
                autocomplete="username"
                :dark="dark"
                :error="loginErrors"
                required
              />
              <AppInput
                v-model="form.fullName"
                :label="t('usersManagement.addUser.fullName')"
                autocomplete="name"
                :dark="dark"
                :error="fullNameErrors"
                required
              />
            </div>

            <div class="field-row">
              <AppInput
                v-model="form.email"
                type="email"
                :label="t('usersManagement.addUser.email')"
                autocomplete="email"
                inputmode="email"
                :dark="dark"
                :error="emailErrors"
              />
              <AppInput
                v-model="form.phoneNumber"
                type="tel"
                :label="t('usersManagement.addUser.phone')"
                autocomplete="tel"
                inputmode="tel"
                :dark="dark"
                :error="phoneErrors"
              />
            </div>

            <div class="select-field">
              <label for="add-user-role" class="field-caption">
                {{ t('usersManagement.addUser.role') }}
              </label>
              <select id="add-user-role" v-model="form.roleId" class="select-ctrl">
                <option value="">{{ t('usersManagement.addUser.noRoleOption') }}</option>
                <option v-for="role in roles" :key="role.id" :value="role.id">
                  {{ role.name }}
                </option>
              </select>
            </div>

            <p class="helper-note">
              <Info :size="15" class="helper-note-ico" />
              <span>
                {{
                  isDirectoryMode
                    ? t('usersManagement.addUser.directoryHint')
                    : t('usersManagement.addUser.inviteHint')
                }}
              </span>
            </p>

            <div v-if="formError" class="inline-error" role="alert">
              <div>{{ formError }}</div>
              <ul v-if="unmappedErrors.length > 0" class="inline-error-list">
                <li v-for="(msg, idx) in unmappedErrors" :key="idx">{{ msg }}</li>
              </ul>
            </div>
          </form>

          <div class="modal-foot">
            <template v-if="createdInvite">
              <button type="button" class="btn btn-primary" @click="handleClose">
                {{ t('usersManagement.actions.done') }}
              </button>
            </template>
            <template v-else>
              <button
                type="button"
                class="btn btn-secondary"
                :disabled="isSubmitting"
                @click="handleClose"
              >
                {{ t('common.cancel') }}
              </button>
              <button
                type="submit"
                form="add-user-form"
                class="btn btn-primary"
                :disabled="isSubmitting || hasValidationErrors"
              >
                {{
                  isSubmitting
                    ? t('usersManagement.actions.creating')
                    : isDirectoryMode
                      ? t('usersManagement.addUser.submitDirectory')
                      : t('usersManagement.addUser.submitInvite')
                }}
              </button>
            </template>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { Copy, Info, Search, ShieldCheck, X } from 'lucide-vue-next'
import type {
  IdentityResponse,
  InviteResponse,
  RoleSummaryResponse,
  UserResponse
} from '~/api/types'
import { mapValidationErrors } from '~/api/http/HttpOpenKoqisApi'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

const props = defineProps<{
  open: boolean
  dark: boolean
  roles: RoleSummaryResponse[]
  isDirectoryMode: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'created', user: UserResponse): void
}>()

const { t, localeProperties } = useI18n()
const api = useApi()
const toast = useToast()

const form = reactive({
  login: '',
  fullName: '',
  email: '',
  phoneNumber: '',
  roleId: ''
})

const touched = reactive({
  login: false,
  fullName: false,
  email: false,
  phoneNumber: false
})

const serverErrors = reactive<{
  login: string[]
  fullName: string[]
  email: string[]
  phoneNumber: string[]
}>({
  login: [],
  fullName: [],
  email: [],
  phoneNumber: []
})

const formError = ref<string | null>(null)
const unmappedErrors = ref<string[]>([])
const isSubmitting = ref(false)
const createdInvite = ref<InviteResponse | null>(null)
const createdUserName = ref('')

// External directory state
const directoryTerm = ref('')
const identities = ref<IdentityResponse[]>([])
const isLoadingIdentities = ref(false)
const selectedIdentityLogin = ref('')
const directoryError = ref('')
let searchTimer: ReturnType<typeof setTimeout> | null = null

const resetState = () => {
  form.login = ''
  form.fullName = ''
  form.email = ''
  form.phoneNumber = ''
  form.roleId = props.roles[0]?.id ?? ''
  touched.login = false
  touched.fullName = false
  touched.email = false
  touched.phoneNumber = false
  serverErrors.login = []
  serverErrors.fullName = []
  serverErrors.email = []
  serverErrors.phoneNumber = []
  formError.value = null
  unmappedErrors.value = []
  createdInvite.value = null
  createdUserName.value = ''
  directoryTerm.value = ''
  selectedIdentityLogin.value = ''
  directoryError.value = ''
}

const loadIdentities = async (term = '') => {
  if (!props.isDirectoryMode) return
  isLoadingIdentities.value = true
  try {
    identities.value = await api.identities.getIdentities(term.trim() ? { term: term.trim() } : undefined)
    if (!selectedIdentityLogin.value) {
      const firstFree = identities.value.find(i => i.isEnabled && !i.isLinked)
      if (firstFree) {
        selectedIdentityLogin.value = firstFree.login
      }
    }
  } catch {
    identities.value = []
  } finally {
    isLoadingIdentities.value = false
  }
}

watch(
  () => props.open,
  isOpen => {
    if (isOpen) {
      resetState()
      if (props.isDirectoryMode) {
        void loadIdentities()
      }
    }
  }
)

watch(directoryTerm, val => {
  if (!props.open || !props.isDirectoryMode) return
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    void loadIdentities(val)
  }, 240)
})

watch(
  () => form.login,
  () => {
    touched.login = true
    serverErrors.login = []
    formError.value = null
  }
)
watch(
  () => form.fullName,
  () => {
    touched.fullName = true
    serverErrors.fullName = []
    formError.value = null
  }
)
watch(
  () => form.email,
  () => {
    touched.email = true
    serverErrors.email = []
    formError.value = null
  }
)
watch(
  () => form.phoneNumber,
  () => {
    touched.phoneNumber = true
    serverErrors.phoneNumber = []
    formError.value = null
  }
)

const selectIdentity = (item: IdentityResponse) => {
  if (item.isLinked || !item.isEnabled) return
  selectedIdentityLogin.value = item.login
  directoryError.value = ''
}

// Client-side validation
const clientLoginError = computed(() => {
  if (props.isDirectoryMode) return ''
  const val = form.login.trim()
  if (!val) return touched.login ? t('usersManagement.addUser.validation.loginRequired') : ''
  if (!/^[a-zA-Z0-9._-]{2,64}$/.test(val)) {
    return t('usersManagement.addUser.validation.loginInvalid')
  }
  return ''
})

const clientFullNameError = computed(() => {
  if (!touched.fullName) return ''
  return form.fullName.trim().length === 0
    ? t('usersManagement.addUser.validation.fullNameRequired')
    : ''
})

const clientEmailError = computed(() => {
  const email = form.email.trim()
  if (!email) return ''
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ? ''
    : t('usersManagement.addUser.validation.emailInvalid')
})

const clientPhoneError = computed(() => {
  const phone = form.phoneNumber.trim()
  if (!phone) return ''
  const validChars = /^\+?[\d\s\-()]+$/.test(phone)
  const digits = phone.replace(/\D/g, '').length
  return validChars && digits >= 7 && digits <= 15
    ? ''
    : t('usersManagement.addUser.validation.phoneInvalid')
})

const loginErrors = computed(() => {
  const list = [...serverErrors.login]
  if (clientLoginError.value && !list.includes(clientLoginError.value)) {
    list.unshift(clientLoginError.value)
  }
  return list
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

const hasValidationErrors = computed(() => {
  const effectiveLogin = props.isDirectoryMode ? selectedIdentityLogin.value : form.login.trim()
  if (!effectiveLogin || !form.fullName.trim()) return true
  if (clientLoginError.value || clientFullNameError.value || clientEmailError.value || clientPhoneError.value) {
    return true
  }
  return false
})

const inviteUrl = computed(() => {
  if (!createdInvite.value) return ''
  const origin = import.meta.client ? window.location.origin : ''
  return `${origin}/invite/${createdInvite.value.flowId}`
})

const formattedInviteCode = computed(() => {
  const raw = createdInvite.value?.code ?? ''
  if (raw.length === 6) {
    return `${raw.slice(0, 3)} ${raw.slice(3)}`
  }
  return raw
})

const formattedExpiresAt = computed(() => {
  const iso = createdInvite.value?.expiresAt
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString(localeProperties.value.language || 'ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })
})

const copyText = async (value: string, toastTitle: string) => {
  if (!import.meta.client || !value) return
  try {
    await navigator.clipboard.writeText(value)
    toast.push({ tone: 'green', title: toastTitle, autoHideMs: 2800 })
  } catch {
    // Fallback ignored silently
  }
}

const handleSubmit = async () => {
  touched.login = true
  touched.fullName = true
  if (props.isDirectoryMode && !selectedIdentityLogin.value) {
    directoryError.value = t('usersManagement.addUser.validation.directoryRequired')
    return
  }
  if (isSubmitting.value || hasValidationErrors.value) return

  isSubmitting.value = true
  formError.value = null
  unmappedErrors.value = []
  serverErrors.login = []
  serverErrors.fullName = []
  serverErrors.email = []
  serverErrors.phoneNumber = []

  try {
    const res = await api.users.createUser({
      login: props.isDirectoryMode ? selectedIdentityLogin.value : form.login.trim(),
      fullName: form.fullName.trim(),
      email: form.email.trim() || null,
      phoneNumber: form.phoneNumber.trim() || null,
      roleId: form.roleId || null
    })

    emit('created', res.user)
    createdUserName.value = res.user.fullName

    if (res.invite && !props.isDirectoryMode) {
      createdInvite.value = res.invite
    } else {
      toast.push({
        tone: 'green',
        title: t('usersManagement.addUser.toasts.created', { name: res.user.fullName }),
        autoHideMs: 3500
      })
      emit('close')
    }
  } catch (err: unknown) {
    const { fieldErrors, unmappedErrors: extra } = mapValidationErrors(
      err,
      ['login', 'fullName', 'email', 'phoneNumber'],
      {
        login: ['login', 'username', 'identity'],
        fullName: ['fullname', 'full_name', /name/i],
        email: ['email', 'e-mail', 'mail'],
        phoneNumber: ['phonenumber', 'phone_number', 'phone']
      }
    )
    serverErrors.login = fieldErrors.login ?? []
    serverErrors.fullName = fieldErrors.fullName ?? []
    serverErrors.email = fieldErrors.email ?? []
    serverErrors.phoneNumber = fieldErrors.phoneNumber ?? []
    unmappedErrors.value = extra
    formError.value =
      err instanceof Error && err.message ? err.message : t('usersManagement.addUser.error')
  } finally {
    isSubmitting.value = false
  }
}

const handleClose = () => {
  if (isSubmitting.value) return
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
  max-width: 560px;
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
  --m-muted: #8F9990;
  --m-surface-2: #18201B;
  --m-border: #263029;
  --m-input-bg: rgba(11, 13, 12, 0.9);
}

.modal-card.theme-light {
  background: #FFFFFF;
  border: 1px solid #E2E5EC;
  color: #111827;
  box-shadow: 0 24px 64px rgba(15, 23, 42, 0.18);
  --m-muted: #6B7280;
  --m-surface-2: #F8F9FB;
  --m-border: #E2E5EC;
  --m-input-bg: #FFFFFF;
}

.modal-head {
  padding: 22px 24px 16px;
  border-bottom: 1px solid var(--m-border);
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
  color: var(--m-muted);
  line-height: 1.45;
}

.modal-close {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: var(--m-muted);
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
  gap: 16px;
}

.field-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.select-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-caption {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--m-muted);
}

.select-ctrl {
  height: 46px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1px solid var(--m-border);
  background: var(--m-input-bg);
  color: inherit;
  font-family: inherit;
  font-size: 14px;
  outline: none;
  transition: border-color 0.15s ease;
}

.select-ctrl:focus {
  border-color: #4CD137;
}

.helper-note {
  margin: 0;
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 11px 13px;
  border-radius: 12px;
  background: var(--m-surface-2);
  border: 1px solid var(--m-border);
  font-size: 12.5px;
  color: var(--m-muted);
  line-height: 1.45;
}

.helper-note-ico {
  flex: none;
  margin-top: 1px;
  color: #4CD137;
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

/* Directory Picker */
.dir-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.dir-picker {
  border: 1px solid var(--m-border);
  border-radius: 14px;
  overflow: hidden;
  background: var(--m-surface-2);
}

.dir-search {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--m-border);
  background: var(--m-input-bg);
}

.dir-search-ico {
  color: var(--m-muted);
  flex: none;
}

.dir-search-input {
  flex: 1;
  border: none;
  background: transparent;
  color: inherit;
  font-family: inherit;
  font-size: 13.5px;
  outline: none;
}

.dir-list {
  max-height: 168px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.dir-empty {
  padding: 20px;
  text-align: center;
  font-size: 13px;
  color: var(--m-muted);
  display: flex;
  justify-content: center;
}

.dir-row {
  width: 100%;
  border: none;
  border-bottom: 1px solid var(--m-border);
  background: transparent;
  color: inherit;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
  font-family: inherit;
  text-align: left;
  transition: background 0.12s ease;
}

.dir-row:last-child {
  border-bottom: none;
}

.dir-row:hover:not(:disabled) {
  background: rgba(76, 209, 55, 0.08);
}

.dir-row.is-selected {
  background: rgba(76, 209, 55, 0.15);
}

.dir-row.is-disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.dir-row-login {
  font-size: 13.5px;
  font-weight: 600;
}

.dir-status-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 999px;
}

.dir-status-badge.is-green {
  background: rgba(76, 209, 55, 0.16);
  color: #2E8A1E;
}

.theme-dark .dir-status-badge.is-green {
  color: #8CE868;
}

.dir-status-badge.is-muted {
  background: rgba(128, 128, 128, 0.16);
  color: var(--m-muted);
}

.dir-status-badge.is-danger {
  background: rgba(224, 79, 64, 0.16);
  color: #E04F40;
}

.field-err {
  font-size: 12px;
  color: #E04F40;
}

/* Invite Panel */
.invite-panel {
  border-radius: 16px;
  padding: 18px;
  background:
    radial-gradient(360px 140px at 0% 0%, rgba(76, 209, 55, 0.12) 0%, rgba(76, 209, 55, 0) 70%),
    var(--m-surface-2);
  border: 1px solid rgba(76, 209, 55, 0.32);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.invite-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.invite-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--m-muted);
}

.invite-link-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.invite-link-val {
  flex: 1;
  min-width: 0;
  padding: 9px 12px;
  border-radius: 10px;
  background: var(--m-input-bg);
  border: 1px solid var(--m-border);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.invite-code-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.invite-code-pill {
  margin-top: 5px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  border-radius: 10px;
  border: 1px solid var(--m-border);
  background: var(--m-input-bg);
  color: inherit;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.08em;
  cursor: pointer;
}

.invite-code-pill:hover {
  border-color: #4CD137;
}

.invite-exp-badge {
  font-size: 12px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 999px;
  background: rgba(128, 128, 128, 0.14);
  color: var(--m-muted);
}

.modal-foot {
  padding: 15px 24px 18px;
  border-top: 1px solid var(--m-border);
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
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  cursor: pointer;
  transition: background 0.15s ease, opacity 0.15s ease;
}

.btn-sm {
  height: 35px;
  padding: 0 13px;
  font-size: 12.5px;
  border-radius: 9px;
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
  border-color: var(--m-border);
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

@media (max-width: 580px) {
  .field-row {
    grid-template-columns: 1fr;
  }
}
</style>
