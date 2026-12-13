<template>
  <div class="account-page">
    <!-- Page Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('account.title') }}</h1>
        <p class="page-subtitle">{{ t('account.subtitle') }}</p>
      </div>

      <NuxtLink to="/dashboard" class="btn btn-secondary btn-sm">
        <ArrowLeft :size="15" />
        <span>{{ t('account.backToDashboard') }}</span>
      </NuxtLink>
    </div>

    <!-- 2-Column Layout: Main Content + Sticky Summary Rail -->
    <div class="account-grid">
      <!-- MAIN COLUMN -->
      <div class="account-main">
        <!-- PERSONAL PROFILE CARD -->
        <section id="profile" ref="profileSectionRef" class="sec-card">
          <div class="sec-card-head">
            <div>
              <h2 class="sec-card-title">{{ t('account.profile.sectionTitle') }}</h2>
              <p class="sec-card-desc">{{ t('account.profile.sectionDesc') }}</p>
            </div>
          </div>

          <form class="profile-form" @submit.prevent="handleSaveProfile">
            <div class="field-row">
              <AppInput
                v-model="profileForm.fullName"
                :label="t('account.profile.fullName')"
                autocomplete="name"
                :dark="isDark"
                :error="fullNameErrors"
                required
              />
              <AppInput
                :model-value="currentUser?.login ?? ''"
                :label="t('account.profile.login')"
                :hint="t('account.profile.loginImmutable')"
                :dark="isDark"
                disabled
              />
            </div>

            <div class="field-row">
              <AppInput
                v-model="profileForm.email"
                type="email"
                :label="t('account.profile.email')"
                autocomplete="email"
                inputmode="email"
                :dark="isDark"
                :error="emailErrors"
              />
              <AppInput
                v-model="profileForm.phoneNumber"
                type="tel"
                :label="t('account.profile.phone')"
                autocomplete="tel"
                inputmode="tel"
                :dark="isDark"
                :error="phoneNumberErrors"
              />
            </div>

            <div v-if="profileError" class="inline-error" role="alert">
              <div>{{ profileError }}</div>
              <ul v-if="unmappedProfileErrors.length > 0" class="inline-error-list">
                <li v-for="(msg, idx) in unmappedProfileErrors" :key="idx">{{ msg }}</li>
              </ul>
            </div>

            <div class="card-actions">
              <button
                v-if="isProfileDirty"
                type="button"
                class="btn btn-secondary"
                :disabled="isSavingProfile"
                @click="resetProfileForm"
              >
                {{ t('common.cancel') }}
              </button>
              <button
                type="submit"
                class="btn btn-primary"
                :disabled="isSavingProfile || !isProfileDirty || hasProfileValidationError"
              >
                {{ isSavingProfile ? t('account.profile.saving') : t('account.profile.save') }}
              </button>
            </div>
          </form>
        </section>

        <!-- SIGN-IN & SECURITY SECTION -->
        <section id="security" ref="securitySectionRef" class="security-stack">
          <div v-if="isLoadingCredentials && !userCredentials" class="sec-card sec-loader">
            <AppLoader size="sm" />
          </div>

          <template v-else>
            <!-- SSO-ONLY DEPLOYMENT -->
            <div v-if="isSsoOnly" class="sec-card sec-card-featured">
              <div class="sec-card-head">
                <div>
                  <h2 class="sec-card-title">
                    <span>{{ t('account.security.ssoTitle') }}</span>
                    <span class="badge badge-blue">{{ t('account.security.ssoActive') }}</span>
                  </h2>
                  <p class="sec-card-desc">{{ t('account.security.ssoDesc') }}</p>
                </div>
              </div>

              <div class="cred-list">
                <div
                  v-for="provider in authMethods.oidcProviders"
                  :key="provider.id"
                  class="cred-row"
                >
                  <div class="cred-info">
                    <span class="cred-ico cred-ico-blue">
                      <OidcProviderIcon :provider-id="provider.id" :size="18" />
                    </span>
                    <div>
                      <div class="cred-name">{{ provider.label }}</div>
                      <div class="cred-meta">
                        {{ t('account.security.ssoLinkedTo', { login: currentUser?.login ?? '' }) }}
                      </div>
                    </div>
                  </div>
                  <span class="badge badge-role">{{ t('account.security.ssoConnected') }}</span>
                </div>
              </div>
            </div>

            <template v-else>
              <!-- PASSKEYS CARD -->
              <div v-if="authMethods.passkey" class="sec-card sec-card-featured">
                <div class="sec-card-head">
                  <div>
                    <h2 class="sec-card-title">
                      <span>{{ t('account.security.passkeysTitle') }}</span>
                      <span class="badge badge-role">{{ t('account.security.recommended') }}</span>
                    </h2>
                    <p class="sec-card-desc">{{ t('account.security.passkeysDesc') }}</p>
                  </div>
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    :disabled="isAddingPasskey"
                    @click="handleAddPasskey"
                  >
                    <Plus :size="15" />
                    <span>
                      {{
                        isAddingPasskey
                          ? t('account.security.addingPasskey')
                          : t('account.security.addPasskey')
                      }}
                    </span>
                  </button>
                </div>

                <div v-if="passkeys.length === 0" class="empty-cred-box">
                  {{ t('account.security.noPasskeys') }}
                </div>

                <div v-else class="cred-list">
                  <div v-for="pk in passkeys" :key="pk.id" class="cred-row">
                    <div class="cred-info">
                      <span class="cred-ico">
                        <KeyRound :size="17" />
                      </span>
                      <div>
                        <div class="cred-name">{{ pk.displayName || 'Passkey' }}</div>
                        <div v-if="pk.addedAt" class="cred-meta">
                          {{ t('account.security.addedAt', { date: formatDate(pk.addedAt) }) }}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      class="btn btn-ghost-danger btn-sm"
                      :disabled="!canRemovePasskey || removingPasskeyId === pk.id"
                      :title="!canRemovePasskey ? t('account.security.cannotRemoveLastMethod') : undefined"
                      @click="handleRemovePasskey(pk.id)"
                    >
                      {{
                        removingPasskeyId === pk.id
                          ? t('account.security.removing')
                          : t('account.security.remove')
                      }}
                    </button>
                  </div>
                </div>
              </div>

              <!-- PASSWORD CARD -->
              <div
                v-if="authMethods.password"
                class="sec-card"
                :class="{ 'warn-border': !isPasswordOnly && hasPassword }"
              >
                <!-- Password-only deployment -->
                <template v-if="isPasswordOnly">
                  <div class="sec-card-head">
                    <div>
                      <h2 class="sec-card-title">{{ t('account.security.passwordTitle') }}</h2>
                      <p class="sec-card-desc">{{ t('account.security.passwordOnlyDesc') }}</p>
                    </div>
                  </div>
                  <PasswordSetupForm
                    :dark="isDark"
                    submit-variant="primary"
                    :submit-label="t('account.security.updatePassword')"
                    :loading="isSavingPassword"
                    @submit="handleSavePassword"
                  />
                </template>

                <!-- Has password (with passkey/other methods available) -->
                <template v-else-if="hasPassword">
                  <div class="sec-card-head">
                    <div>
                      <h2 class="sec-card-title">
                        <span>{{ t('account.security.passwordTitle') }}</span>
                        <span class="badge badge-danger">{{ t('account.security.notRecommended') }}</span>
                      </h2>
                      <p class="sec-card-desc">{{ t('account.security.passwordActiveDesc') }}</p>
                    </div>
                    <button
                      type="button"
                      class="btn btn-primary btn-sm"
                      :disabled="!canRemovePassword || isRemovingPassword"
                      :title="!canRemovePassword ? t('account.security.addPasskeyFirst') : undefined"
                      @click="handleRemovePassword"
                    >
                      {{
                        isRemovingPassword
                          ? t('account.security.removing')
                          : t('account.security.removePassword')
                      }}
                    </button>
                  </div>

                  <div class="shame-banner">
                    <strong>{{ t('account.security.shameStillUsingTitle') }}</strong>
                    <span>
                      {{
                        canRemovePassword
                          ? t('account.security.shameCanRemove')
                          : t('account.security.shameAddPasskeyFirst')
                      }}
                    </span>
                  </div>

                  <PasswordSetupForm
                    v-if="showPasswordForm"
                    :dark="isDark"
                    :submit-label="t('password.savePassword')"
                    :loading="isSavingPassword"
                    show-back
                    @back="showPasswordForm = false"
                    @submit="handleSavePassword"
                  />
                  <div v-else>
                    <button
                      type="button"
                      class="btn-reluctant"
                      @click="openShameModal('change')"
                    >
                      {{ t('account.security.reluctantChangePassword') }}
                    </button>
                  </div>
                </template>

                <!-- Password disabled -->
                <template v-else>
                  <div class="sec-card-head">
                    <div>
                      <h2 class="sec-card-title">
                        <span>{{ t('account.security.passwordTitle') }}</span>
                        <span class="badge badge-role">{{ t('account.security.passwordDisabled') }}</span>
                      </h2>
                      <p class="sec-card-desc">{{ t('account.security.passwordDisabledDesc') }}</p>
                    </div>
                  </div>

                  <PasswordSetupForm
                    v-if="showPasswordForm"
                    :dark="isDark"
                    :warning-text="t('account.security.shameSetWarning')"
                    :submit-label="t('account.security.savePasswordAnyway')"
                    :loading="isSavingPassword"
                    show-back
                    @back="showPasswordForm = false"
                    @submit="handleSavePassword"
                  />
                  <div v-else>
                    <button
                      type="button"
                      class="btn-reluctant"
                      @click="openShameModal('set')"
                    >
                      {{ t('account.security.reluctantSetPassword') }}
                    </button>
                  </div>
                </template>
              </div>

              <!-- EMAIL CODE INFO CARD -->
              <div v-if="authMethods.emailCode" class="sec-card">
                <div class="sec-card-head">
                  <div>
                    <h2 class="sec-card-title">
                      <span>{{ t('account.security.emailCodeTitle') }}</span>
                      <span class="badge badge-muted">{{ t('account.security.available') }}</span>
                    </h2>
                    <p class="sec-card-desc">
                      {{
                        t('account.security.emailCodeDesc', {
                          email: currentUser?.email || t('account.security.emailFallback')
                        })
                      }}
                    </p>
                  </div>
                </div>
              </div>
            </template>
          </template>
        </section>
      </div>

      <!-- STICKY RIGHT SUMMARY RAIL -->
      <aside class="account-rail" :aria-label="t('account.rail.ariaSummary')">
        <!-- Identity & Protection Card -->
        <div
          class="sec-card rail-identity"
          :class="protectionStatus.tone === 'green' ? 'sec-card-featured' : 'warn-border'"
        >
          <div class="rail-user">
            <span class="avatar-lg">{{ userInitials }}</span>
            <div class="rail-user-meta">
              <div class="rail-user-name">{{ displayUserName }}</div>
              <div class="rail-user-login">@{{ currentUser?.login }}</div>
              <span class="badge badge-role rail-role-badge">{{ displayRoleLocalized }}</span>
            </div>
          </div>

          <div class="rail-contacts">
            <div class="rail-contact-row">
              <Mail :size="14" class="rail-contact-ico" />
              <span :class="{ 'is-empty': !currentUser?.email }">
                {{ currentUser?.email || t('account.rail.notSet') }}
              </span>
            </div>
            <div class="rail-contact-row">
              <Phone :size="14" class="rail-contact-ico" />
              <span :class="{ 'is-empty': !currentUser?.phoneNumber }">
                {{ currentUser?.phoneNumber || t('account.rail.notSet') }}
              </span>
            </div>
          </div>

          <div class="protection-box" :class="`tone-${protectionStatus.tone}`">
            <span class="protection-ico">
              <ShieldCheck v-if="protectionStatus.tone === 'green'" :size="17" />
              <ShieldAlert v-else :size="17" />
            </span>
            <div class="protection-body">
              <div class="protection-title">{{ protectionStatus.title }}</div>
              <div class="protection-desc">{{ protectionStatus.desc }}</div>
            </div>
          </div>
        </div>

        <!-- Permissions Card -->
        <div class="sec-card rail-card">
          <div class="rail-card-head">
            <Lock :size="15" class="rail-head-ico" />
            <h3 class="rail-card-title">{{ t('account.rail.accessTitle') }}</h3>
          </div>

          <div v-if="hasFullAccess" class="full-access-box">
            <div class="full-access-title">{{ t('account.rail.fullAccessTitle') }}</div>
            <div class="full-access-desc">{{ t('account.rail.fullAccessDesc') }}</div>
          </div>

          <div v-else-if="permissionGroups.length > 0" class="perm-list">
            <div v-for="group in permissionGroups" :key="group.resource" class="perm-row">
              <span class="perm-resource">{{ group.label }}</span>
              <span class="perm-actions">{{ group.actions }}</span>
            </div>
          </div>

          <div v-else class="rail-muted">{{ t('account.rail.noExplicitAccess') }}</div>
        </div>

        <!-- Session Card -->
        <div class="sec-card rail-card">
          <div class="rail-session-row">
            <div>
              <div class="rail-card-title">{{ t('account.rail.sessionTitle') }}</div>
              <div class="rail-session-desc">{{ t('account.rail.sessionDesc') }}</div>
            </div>
            <button
              type="button"
              class="btn btn-ghost-danger btn-sm"
              @click="handleSignOut"
            >
              <LogOut :size="15" />
              <span>{{ t('topbar.signOut') }}</span>
            </button>
          </div>
        </div>
      </aside>
    </div>

    <!-- Anti-Password Shaming Modal -->
    <PasswordWarningModal
      :open="shameModalOpen"
      :dark="isDark"
      :title="t('account.security.passwordModal.title')"
      :bullets="[
        t('account.security.passwordModal.bullet1'),
        t('account.security.passwordModal.bullet2'),
        t('account.security.passwordModal.bullet3')
      ]"
      :checkbox-label="t('account.security.passwordModal.checkbox')"
      :primary-label="t('account.security.passwordModal.primary')"
      :proceed-label="t('account.security.passwordModal.proceed')"
      @close="shameModalOpen = false"
      @use-passkey="handleShameUsePasskey"
      @proceed="handleShameProceed"
    />

    <!-- Re-authentication (Sudo Mode) Modal -->
    <Teleport to="body">
      <Transition name="ok-modal">
        <div
          v-if="reauthModalOpen"
          class="reauth-backdrop"
          role="dialog"
          aria-modal="true"
          @click.self="closeReauthModal"
        >
          <div class="reauth-box" :class="[isDark ? 'theme-dark' : 'theme-light']">
            <div class="reauth-head">
              <div>
                <h3 class="reauth-title">{{ t('account.reauth.title') }}</h3>
                <p class="reauth-sub">{{ t('account.reauth.subtitle') }}</p>
              </div>
              <button
                type="button"
                class="reauth-close"
                :aria-label="t('common.close')"
                @click="closeReauthModal"
              >
                <X :size="16" />
              </button>
            </div>

            <div class="reauth-body">
              <p class="reauth-desc">{{ t('account.reauth.desc') }}</p>

              <button
                v-if="authMethods.passkey && passkeys.length > 0"
                type="button"
                class="btn btn-primary reauth-full"
                :disabled="isReauthenticating"
                @click="handleReauthPasskey"
              >
                <KeyRound :size="16" />
                <span>
                  {{
                    isReauthenticating
                      ? t('account.reauth.verifying')
                      : t('account.reauth.withPasskey')
                  }}
                </span>
              </button>

              <form
                v-if="authMethods.password && hasPassword"
                class="reauth-pass-form"
                @submit.prevent="handleReauthPassword"
              >
                <AppInput
                  v-model="reauthPassword"
                  type="password"
                  :label="t('account.reauth.currentPassword')"
                  autocomplete="current-password"
                  :dark="isDark"
                  required
                />
                <button
                  type="submit"
                  class="btn btn-secondary reauth-full"
                  :disabled="isReauthenticating || !reauthPassword"
                >
                  {{
                    isReauthenticating
                      ? t('account.reauth.verifying')
                      : t('account.reauth.confirm')
                  }}
                </button>
              </form>

              <div v-if="reauthError" class="inline-error" role="alert">
                {{ reauthError }}
              </div>
            </div>

            <div class="reauth-foot">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                :disabled="isReauthenticating"
                @click="closeReauthModal"
              >
                {{ t('common.cancel') }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Phone,
  Plus,
  ShieldAlert,
  ShieldCheck,
  X
} from 'lucide-vue-next'
import { ApiError, mapValidationErrors } from '~/api/http/HttpOpenKoqisApi'
import { useAuth } from '~/composables/useAuth'
import { useTheme } from '~/composables/useTheme'
import { useToast } from '~/composables/useToast'

const { t, localeProperties } = useI18n()
const route = useRoute()
const router = useRouter()
const { isDark } = useTheme()
const toast = useToast()

const {
  currentUser,
  effectiveAccess,
  userCredentials,
  authMethods,
  displayRoleName,
  loadCredentials,
  updateCurrentUserProfile,
  registerPasskey,
  removePasskey,
  setPassword,
  removePassword,
  signInWithPasskey,
  signInWithPassword,
  signOut
} = useAuth()

const profileSectionRef = ref<HTMLElement | null>(null)
const securitySectionRef = ref<HTMLElement | null>(null)

const scrollToRequestedSection = () => {
  if (!import.meta.client) return
  if (route.query.tab === 'security') {
    void nextTick(() => {
      securitySectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }
}

watch(
  () => route.query.tab,
  () => {
    scrollToRequestedSection()
  }
)

// Identity display helpers
const displayUserName = computed(() => {
  return currentUser.value?.fullName || currentUser.value?.login || t('common.user')
})

const displayRoleLocalized = computed(() => {
  const role = displayRoleName.value
  const map: Record<string, string> = {
    'Root Admin': t('roles.rootAdmin'),
    Dispatcher: t('roles.dispatcher'),
    Driver: t('roles.driver'),
    Analyst: t('roles.analyst')
  }
  return map[role] || role || t('roles.fallback')
})

const userInitials = computed(() => {
  const source = displayUserName.value.trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase() || 'ОК'
})

// Profile form state
const profileForm = reactive({
  fullName: '',
  email: '',
  phoneNumber: ''
})

const isSavingProfile = ref(false)
const profileError = ref<string | null>(null)
const unmappedProfileErrors = ref<string[]>([])
const serverFieldErrors = reactive<{
  fullName: string[]
  email: string[]
  phoneNumber: string[]
}>({
  fullName: [],
  email: [],
  phoneNumber: []
})

const clearServerProfileErrors = () => {
  profileError.value = null
  unmappedProfileErrors.value = []
  serverFieldErrors.fullName = []
  serverFieldErrors.email = []
  serverFieldErrors.phoneNumber = []
}

const syncProfileForm = () => {
  profileForm.fullName = currentUser.value?.fullName ?? ''
  profileForm.email = currentUser.value?.email ?? ''
  profileForm.phoneNumber = currentUser.value?.phoneNumber ?? ''
  clearServerProfileErrors()
}

watch(
  currentUser,
  () => {
    syncProfileForm()
  },
  { immediate: true }
)

watch(() => profileForm.fullName, () => {
  serverFieldErrors.fullName = []
})

watch(() => profileForm.email, () => {
  serverFieldErrors.email = []
})

watch(() => profileForm.phoneNumber, () => {
  serverFieldErrors.phoneNumber = []
})

const isProfileDirty = computed(() => {
  if (!currentUser.value) return false
  return (
    profileForm.fullName.trim() !== (currentUser.value.fullName ?? '').trim() ||
    profileForm.email.trim() !== (currentUser.value.email ?? '').trim() ||
    profileForm.phoneNumber.trim() !== (currentUser.value.phoneNumber ?? '').trim()
  )
})

const clientFullNameError = computed(() => {
  if (!isProfileDirty.value) return ''
  return profileForm.fullName.trim().length === 0
    ? t('account.profile.fullNameRequired')
    : ''
})

const clientEmailError = computed(() => {
  const email = profileForm.email.trim()
  if (!email) return ''
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ? ''
    : t('account.profile.emailInvalid')
})

const clientPhoneNumberError = computed(() => {
  const phone = profileForm.phoneNumber.trim()
  if (!phone) return ''
  const validChars = /^\+?[\d\s\-()]+$/.test(phone)
  const digitsCount = phone.replace(/\D/g, '').length
  return validChars && digitsCount >= 7 && digitsCount <= 15
    ? ''
    : t('account.profile.phoneInvalid')
})

const fullNameErrors = computed(() => {
  const list = [...serverFieldErrors.fullName]
  if (clientFullNameError.value && !list.includes(clientFullNameError.value)) {
    list.unshift(clientFullNameError.value)
  }
  return list
})

const emailErrors = computed(() => {
  const list = [...serverFieldErrors.email]
  if (clientEmailError.value && !list.includes(clientEmailError.value)) {
    list.unshift(clientEmailError.value)
  }
  return list
})

const phoneNumberErrors = computed(() => {
  const list = [...serverFieldErrors.phoneNumber]
  if (clientPhoneNumberError.value && !list.includes(clientPhoneNumberError.value)) {
    list.unshift(clientPhoneNumberError.value)
  }
  return list
})

const hasProfileValidationError = computed(() =>
  Boolean(
    clientFullNameError.value ||
      clientEmailError.value ||
      clientPhoneNumberError.value ||
      !profileForm.fullName.trim()
  )
)

const resetProfileForm = () => {
  syncProfileForm()
}

const handleSaveProfile = async () => {
  if (isSavingProfile.value || !isProfileDirty.value || hasProfileValidationError.value) return
  isSavingProfile.value = true
  clearServerProfileErrors()
  try {
    await updateCurrentUserProfile({
      fullName: profileForm.fullName.trim(),
      email: profileForm.email.trim() || null,
      phoneNumber: profileForm.phoneNumber.trim() || null
    })
    toast.push({
      tone: 'green',
      title: t('account.profile.savedToast'),
      autoHideMs: 3500
    })
  } catch (err: unknown) {
    const { fieldErrors, unmappedErrors } = mapValidationErrors(
      err,
      ['fullName', 'email', 'phoneNumber'],
      {
        fullName: ['fullname', 'full_name', /name/i],
        email: ['email', 'e-mail', 'mail'],
        phoneNumber: ['phonenumber', 'phone_number', 'phone']
      }
    )
    serverFieldErrors.fullName = fieldErrors.fullName ?? []
    serverFieldErrors.email = fieldErrors.email ?? []
    serverFieldErrors.phoneNumber = fieldErrors.phoneNumber ?? []
    unmappedProfileErrors.value = unmappedErrors
    profileError.value =
      err instanceof Error && err.message
        ? err.message
        : t('account.profile.saveError')
  } finally {
    isSavingProfile.value = false
  }
}

// Security state
const isLoadingCredentials = ref(false)
const isAddingPasskey = ref(false)
const removingPasskeyId = ref<string | null>(null)
const isSavingPassword = ref(false)
const isRemovingPassword = ref(false)
const showPasswordForm = ref(false)
const shameModalOpen = ref(false)

const passkeys = computed(() => userCredentials.value?.passkeys ?? [])
const hasPassword = computed(() => Boolean(userCredentials.value?.hasPassword))
const canRemovePassword = computed(() => Boolean(userCredentials.value?.canRemovePassword))
const canRemovePasskey = computed(() => Boolean(userCredentials.value?.canRemovePasskey))

const isPasswordOnly = computed(
  () =>
    authMethods.value.password &&
    !authMethods.value.passkey &&
    !authMethods.value.emailCode &&
    authMethods.value.oidcProviders.length === 0
)

const isSsoOnly = computed(
  () =>
    !authMethods.value.password &&
    !authMethods.value.passkey &&
    authMethods.value.oidcProviders.length > 0
)

// Protection status summary for right rail
const protectionStatus = computed<{ tone: 'green' | 'amber'; title: string; desc: string }>(() => {
  if (isSsoOnly.value) {
    return {
      tone: 'green',
      title: t('account.rail.protectionHighTitle'),
      desc: t('account.rail.protectionSsoDesc')
    }
  }
  if (passkeys.value.length > 0 && !hasPassword.value) {
    return {
      tone: 'green',
      title: t('account.rail.protectionHighTitle'),
      desc: t('account.rail.protectionPasskeyDesc')
    }
  }
  if (passkeys.value.length > 0 && hasPassword.value) {
    return {
      tone: 'amber',
      title: t('account.rail.protectionImproveTitle'),
      desc: t('account.rail.protectionRemovePasswordDesc')
    }
  }
  if (isPasswordOnly.value) {
    return {
      tone: 'green',
      title: t('account.rail.protectionActiveTitle'),
      desc: t('account.rail.protectionPasswordOnlyDesc')
    }
  }
  return {
    tone: 'amber',
    title: t('account.rail.protectionBasicTitle'),
    desc: t('account.rail.protectionAddPasskeyDesc')
  }
})

// Permissions summary for right rail
const hasFullAccess = computed(
  () => Boolean(currentUser.value?.isRoot) || effectiveAccess.value.includes('*:*')
)

const permissionGroups = computed(() => {
  const resourceLabels: Record<string, string> = {
    bins: t('account.rail.resources.bins'),
    alerts: t('account.rail.resources.alerts'),
    routes: t('account.rail.resources.routes'),
    pickups: t('account.rail.resources.pickups'),
    forecasts: t('account.rail.resources.forecasts'),
    users: t('account.rail.resources.users'),
    roles: t('account.rail.resources.roles'),
    devices: t('account.rail.resources.devices'),
    drivers: t('account.rail.resources.drivers'),
    settings: t('account.rail.resources.settings')
  }
  const actionLabels: Record<string, string> = {
    '*': t('account.rail.actions.all'),
    read: t('account.rail.actions.read'),
    create: t('account.rail.actions.create'),
    edit: t('account.rail.actions.edit'),
    update: t('account.rail.actions.edit'),
    delete: t('account.rail.actions.delete'),
    resolve: t('account.rail.actions.resolve')
  }

  return effectiveAccess.value
    .map(entry => {
      const [res = '', permsRaw = ''] = entry.split(':')
      if (!res || res === '*') return null
      const perms = permsRaw
        .split(',')
        .map(p => p.trim())
        .filter(Boolean)
        .map(p => actionLabels[p] ?? p)
      return {
        resource: res,
        label: resourceLabels[res] ?? res,
        actions: perms.join(', ')
      }
    })
    .filter((item): item is { resource: string; label: string; actions: string } => Boolean(item))
})

const formatDate = (iso: string) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(localeProperties.value.language || 'ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

const handleSignOut = async () => {
  await signOut()
  await router.replace('/login')
}

// Re-authentication (sudo mode) modal
const reauthModalOpen = ref(false)
const reauthPassword = ref('')
const reauthError = ref<string | null>(null)
const isReauthenticating = ref(false)
const pendingSecurityAction = ref<(() => Promise<void>) | null>(null)

const isReauthRequiredError = (err: unknown): boolean => {
  if (!(err instanceof ApiError)) return false
  if (err.status !== 403) return false
  const haystack = `${err.type ?? ''} ${err.title ?? ''} ${err.detail ?? ''} ${err.message}`.toLowerCase()
  return haystack.includes('reauthentication') || haystack.includes('reauth')
}

const closeReauthModal = () => {
  if (isReauthenticating.value) return
  reauthModalOpen.value = false
  reauthPassword.value = ''
  reauthError.value = null
  pendingSecurityAction.value = null
}

const runSecurityAction = async (
  action: () => Promise<void>,
  fallbackErrorKey: string
) => {
  try {
    await action()
  } catch (err: unknown) {
    if (isReauthRequiredError(err)) {
      pendingSecurityAction.value = () => runSecurityAction(action, fallbackErrorKey)
      reauthPassword.value = ''
      reauthError.value = null
      reauthModalOpen.value = true
      return
    }
    toast.push({
      tone: 'danger',
      title: err instanceof Error && err.message ? err.message : t(fallbackErrorKey),
      autoHideMs: 4500
    })
  }
}

const executePendingAfterReauth = async () => {
  const next = pendingSecurityAction.value
  pendingSecurityAction.value = null
  reauthModalOpen.value = false
  reauthPassword.value = ''
  reauthError.value = null
  toast.push({
    tone: 'green',
    title: t('account.reauth.confirmedToast'),
    autoHideMs: 3500
  })
  if (next) {
    await next()
  }
}

const handleReauthPasskey = async () => {
  isReauthenticating.value = true
  reauthError.value = null
  try {
    await signInWithPasskey()
    await executePendingAfterReauth()
  } catch (err: unknown) {
    reauthError.value =
      err instanceof Error && err.message ? err.message : t('account.reauth.failed')
  } finally {
    isReauthenticating.value = false
  }
}

const handleReauthPassword = async () => {
  if (!currentUser.value || !reauthPassword.value) return
  isReauthenticating.value = true
  reauthError.value = null
  try {
    await signInWithPassword(currentUser.value.login, reauthPassword.value)
    await executePendingAfterReauth()
  } catch (err: unknown) {
    reauthError.value =
      err instanceof Error && err.message ? err.message : t('account.reauth.failed')
  } finally {
    isReauthenticating.value = false
  }
}

// Credential actions
const handleAddPasskey = async () => {
  if (isAddingPasskey.value) return
  await runSecurityAction(async () => {
    isAddingPasskey.value = true
    try {
      await registerPasskey()
      toast.push({
        tone: 'green',
        title: t('account.security.passkeyAddedToast'),
        autoHideMs: 3500
      })
    } finally {
      isAddingPasskey.value = false
    }
  }, 'account.security.passkeyAddError')
}

const handleRemovePasskey = async (credentialId: string) => {
  if (removingPasskeyId.value) return
  await runSecurityAction(async () => {
    removingPasskeyId.value = credentialId
    try {
      await removePasskey(credentialId)
      toast.push({
        tone: 'green',
        title: t('account.security.passkeyRemovedToast'),
        autoHideMs: 3500
      })
    } finally {
      removingPasskeyId.value = null
    }
  }, 'account.security.passkeyRemoveError')
}

const handleRemovePassword = async () => {
  if (isRemovingPassword.value) return
  await runSecurityAction(async () => {
    isRemovingPassword.value = true
    try {
      await removePassword()
      showPasswordForm.value = false
      toast.push({
        tone: 'green',
        title: t('account.security.passwordRemovedToast'),
        autoHideMs: 3500
      })
    } finally {
      isRemovingPassword.value = false
    }
  }, 'account.security.passwordRemoveError')
}

const handleSavePassword = async (password: string) => {
  if (isSavingPassword.value) return
  await runSecurityAction(async () => {
    isSavingPassword.value = true
    try {
      await setPassword(password)
      showPasswordForm.value = false
      toast.push({
        tone: 'green',
        title: isPasswordOnly.value
          ? t('account.security.passwordUpdatedToast')
          : t('account.security.passwordSavedToast'),
        autoHideMs: 3500
      })
    } finally {
      isSavingPassword.value = false
    }
  }, 'account.security.passwordSaveError')
}

const openShameModal = (_intent: 'set' | 'change') => {
  shameModalOpen.value = true
}

const handleShameUsePasskey = () => {
  shameModalOpen.value = false
  void handleAddPasskey()
}

const handleShameProceed = () => {
  shameModalOpen.value = false
  showPasswordForm.value = true
}

onMounted(async () => {
  if (!userCredentials.value) {
    isLoadingCredentials.value = true
    try {
      await loadCredentials(true)
    } finally {
      isLoadingCredentials.value = false
    }
  }
  scrollToRequestedSection()
})
</script>

<style scoped>
.account-page {
  display: flex;
  flex-direction: column;
  gap: 22px;
  max-width: 1180px;
  width: 100%;
  margin: 0 auto;
}

/* Page Header */
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.page-title {
  margin: 0;
  font-family: var(--font-brand);
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-1);
}

.page-subtitle {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--text-3);
}

/* 2-Column Grid */
.account-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 20px;
  align-items: start;
}

.account-main {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}

.security-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
  scroll-margin-top: 76px;
}

.account-rail {
  position: sticky;
  top: 76px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Cards */
.sec-card {
  position: relative;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0) 100%),
    var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 20px;
  padding: 22px 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
  overflow: hidden;
}

.sec-card-featured {
  background:
    radial-gradient(420px 180px at 0% 0%, rgba(76, 209, 55, 0.085) 0%, rgba(76, 209, 55, 0) 70%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0) 100%),
    var(--bg-surface);
}

.sec-card.warn-border {
  border-color: rgba(242, 169, 59, 0.45);
  background:
    radial-gradient(420px 180px at 0% 0%, rgba(242, 169, 59, 0.08) 0%, rgba(242, 169, 59, 0) 70%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.025) 0%, rgba(255, 255, 255, 0) 100%),
    var(--bg-surface);
}

.sec-loader {
  min-height: 160px;
  align-items: center;
  justify-content: center;
}

.sec-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.sec-card-head > :first-child {
  flex: 1;
  min-width: 0;
}

.sec-card-head > .btn {
  flex: none;
  white-space: nowrap;
}

.sec-card-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--text-1);
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.sec-card-desc {
  margin: 3px 0 0;
  font-size: 13px;
  color: var(--text-3);
  line-height: 1.45;
}

/* Profile Form */
.profile-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.field-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.card-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 4px;
}

.inline-error {
  padding: 11px 14px;
  border-radius: 12px;
  background: var(--badge-danger-bg);
  color: var(--badge-danger-ink);
  font-size: 13px;
  line-height: 1.4;
}

.inline-error-list {
  margin: 6px 0 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

/* Right Rail Cards */
.rail-card {
  padding: 18px 20px;
  gap: 14px;
}

.rail-identity {
  padding: 20px;
  gap: 16px;
}

.rail-user {
  display: flex;
  align-items: center;
  gap: 14px;
}

.avatar-lg {
  width: 54px;
  height: 54px;
  border-radius: 50%;
  background: #93C5FD;
  color: #0F294A;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.02em;
  flex: none;
}

.rail-user-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
}

.rail-user-name {
  font-size: 15.5px;
  font-weight: 700;
  color: var(--text-1);
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.rail-user-login {
  font-size: 12.5px;
  color: var(--text-3);
}

.rail-role-badge {
  margin-top: 3px;
}

.rail-contacts {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}

.rail-contact-row {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13px;
  color: var(--text-2);
  min-width: 0;
}

.rail-contact-row span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rail-contact-row span.is-empty {
  color: var(--text-4);
}

.rail-contact-ico {
  color: var(--text-3);
  flex: none;
}

.protection-box {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 12px 13px;
  border-radius: 14px;
  background: var(--bg-surface-2);
}

.protection-box.tone-green {
  background: rgba(76, 209, 55, 0.08);
}

.protection-box.tone-amber {
  background: var(--badge-amber-bg);
}

.protection-ico {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.protection-box.tone-green .protection-ico {
  background: var(--badge-role-bg);
  color: var(--badge-role-ink);
}

.protection-box.tone-amber .protection-ico {
  background: rgba(242, 169, 59, 0.22);
  color: var(--badge-amber-ink);
}

.protection-body {
  min-width: 0;
}

.protection-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
  line-height: 1.3;
}

.protection-desc {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
  line-height: 1.4;
}

.rail-card-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rail-head-ico {
  color: var(--text-3);
}

.rail-card-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--text-1);
}

.full-access-box {
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--bg-surface-2);
}

.full-access-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
}

.full-access-desc {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 3px;
  line-height: 1.4;
}

.perm-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.perm-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 11px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  font-size: 12.5px;
}

.perm-resource {
  font-weight: 600;
  color: var(--text-1);
}

.perm-actions {
  color: var(--text-3);
  text-align: right;
}

.rail-muted {
  font-size: 12.5px;
  color: var(--text-3);
}

.rail-session-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.rail-session-desc {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
}

/* Badges */
.badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.5;
}

.badge-role {
  background: var(--badge-role-bg);
  color: var(--badge-role-ink);
}

.badge-danger {
  background: var(--badge-danger-bg);
  color: var(--badge-danger-ink);
}

.badge-blue {
  background: var(--badge-blue-bg);
  color: var(--badge-blue-ink);
}

.badge-muted {
  background: var(--badge-muted-bg);
  color: var(--badge-muted-ink);
}

/* Credentials list — borderless rows inside card */
.empty-cred-box {
  padding: 15px 16px;
  border-radius: 14px;
  background: var(--bg-surface-2);
  font-size: 13px;
  color: var(--text-3);
}

.cred-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cred-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 16px;
  border-radius: 14px;
  background: var(--bg-surface-2);
  transition: background 0.15s ease;
}

.cred-row:hover {
  background: var(--bg-hover);
}

.cred-info {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.cred-ico {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--badge-role-bg);
  color: var(--badge-role-ink);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.cred-ico-blue {
  background: var(--badge-blue-bg);
  color: var(--badge-blue-ink);
}

.cred-name {
  font-weight: 600;
  font-size: 13.5px;
  color: var(--text-1);
}

.cred-meta {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
}

/* Shame Banner */
.shame-banner {
  padding: 13px 15px;
  border-radius: 14px;
  background: var(--badge-amber-bg);
  color: var(--badge-amber-ink);
  border: 1px solid rgba(242, 169, 59, 0.35);
  font-size: 13px;
  line-height: 1.48;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 40px;
  padding: 0 20px;
  border-radius: 999px;
  border: 1px solid transparent;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-sm {
  height: 36px;
  padding: 0 16px;
  font-size: 13px;
}

.btn-primary {
  background: var(--btn-primary-bg);
  color: var(--btn-primary-ink);
  box-shadow: 0 4px 16px rgba(76, 209, 55, 0.22);
}

.btn-primary:hover:not(:disabled) {
  background: var(--btn-primary-hover);
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(76, 209, 55, 0.3);
}

.btn-primary:active:not(:disabled) {
  transform: translateY(0);
}

.btn-secondary {
  background: var(--bg-surface-2);
  border-color: var(--border);
  color: var(--text-1);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--bg-hover);
  border-color: var(--border-strong);
}

.btn-ghost-danger {
  background: transparent;
  border-color: transparent;
  color: var(--text-3);
}

.btn-ghost-danger:hover:not(:disabled) {
  background: var(--badge-danger-bg);
  color: var(--danger);
}

.btn-reluctant {
  border: none;
  background: transparent;
  padding: 4px 0;
  color: var(--text-3);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
  transition: color 0.14s ease;
}

.btn-reluctant:hover {
  color: var(--text-1);
}

/* Reauth (Sudo) Modal */
.reauth-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(5, 6, 5, 0.72);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.reauth-box {
  width: 100%;
  max-width: 430px;
  border-radius: 20px;
  overflow: hidden;
  font-family: var(--font-sans);
}

.reauth-box.theme-dark {
  background: #101411;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #F2F5F1;
  box-shadow: 0 24px 56px rgba(0, 0, 0, 0.65);
}

.reauth-box.theme-light {
  background: #FFFFFF;
  border: 1px solid #E2E5EC;
  color: #111827;
  box-shadow: 0 24px 56px rgba(15, 23, 42, 0.22);
}

.reauth-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 20px 22px 14px;
  border-bottom: 1px solid rgba(128, 128, 128, 0.18);
}

.reauth-title {
  margin: 0;
  font-family: var(--font-brand);
  font-size: 17px;
  font-weight: 600;
}

.reauth-sub {
  margin: 4px 0 0;
  font-size: 13px;
  opacity: 0.72;
}

.reauth-close {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.7;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.reauth-close:hover {
  opacity: 1;
  background: rgba(128, 128, 128, 0.14);
}

.reauth-body {
  padding: 18px 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.reauth-desc {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.45;
  opacity: 0.82;
}

.reauth-pass-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.reauth-full {
  width: 100%;
}

.reauth-foot {
  padding: 12px 22px 18px;
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 1024px) {
  .account-grid {
    grid-template-columns: 1fr;
  }

  .account-rail {
    position: static;
  }
}

@media (max-width: 640px) {
  .field-row {
    grid-template-columns: 1fr;
  }

  .sec-card-head {
    flex-wrap: wrap;
  }
}
</style>
