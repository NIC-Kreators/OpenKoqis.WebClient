import { computed } from 'vue'
import type {
  AuthMethodsResponse,
  CreateRootAdminRequest,
  CreateRootAdminResponse,
  EmailCodeChallengeResponse,
  UpdateUserProfileRequest,
  UserCredentialsResponse,
  UserResponse
} from '~/api/types'
import { ApiError, isNetworkError } from '~/api/http/HttpOpenKoqisApi'
import { useApi } from '~/composables/useApi'
import { useConnectivity } from '~/composables/useConnectivity'
import { createPasskeyCredential, getPasskeyAssertion } from '~/utils/webauthn'

const LEGACY_TOKEN_KEYS = [
  'openkoqis_session_token',
  'openkoqis_access_token',
  'openkoqis_refresh_token'
]

function clearLegacyTokenStorage() {
  if (!import.meta.client) return
  for (const key of LEGACY_TOKEN_KEYS) {
    localStorage.removeItem(key)
  }
}

const DEFAULT_AUTH_METHODS: AuthMethodsResponse = {
  password: true,
  passkey: true,
  emailCode: false,
  oidcProviders: [],
  recommendedMethod: 'passkey'
}

function isValidAuthMethods(val: unknown): val is AuthMethodsResponse {
  return (
    typeof val === 'object' &&
    val !== null &&
    typeof (val as AuthMethodsResponse).password === 'boolean' &&
    typeof (val as AuthMethodsResponse).passkey === 'boolean'
  )
}

function isValidRootStatus(val: unknown): val is { isRootConfigured: boolean } {
  return (
    typeof val === 'object' &&
    val !== null &&
    typeof (val as { isRootConfigured?: unknown }).isRootConfigured === 'boolean'
  )
}

export function useAuth() {
  const api = useApi()
  const config = useRuntimeConfig()

  const currentUser = useState<UserResponse | null>('auth:currentUser', () => null)
  const effectiveAccess = useState<string[]>('auth:effectiveAccess', () => [])
  const userCredentials = useState<UserCredentialsResponse | null>('auth:userCredentials', () => null)
  const isRootConfigured = useState<boolean | null>('auth:isRootConfigured', () => null)
  const rootStatusKnown = useState<boolean>('auth:rootStatusKnown', () => false)
  const authMethods = useState<AuthMethodsResponse>('auth:authMethods', () => ({
    ...DEFAULT_AUTH_METHODS,
    oidcProviders: []
  }))
  const authStateLoaded = useState<boolean>('auth:authStateLoaded', () => false)
  const sessionRestored = useState<boolean>('auth:sessionRestored', () => false)

  const isAuthenticated = computed(() => Boolean(currentUser.value))

  const hasConfiguredCredentials = computed(() => {
    if (!userCredentials.value) return true
    return (
      userCredentials.value.hasPassword ||
      userCredentials.value.passkeys.length > 0 ||
      userCredentials.value.oidcProviders.length > 0
    )
  })

  const needsCredentialSetup = computed(() =>
    Boolean(currentUser.value && userCredentials.value && !hasConfiguredCredentials.value)
  )

  const translate = (key: string): string => {
    try {
      const i18n = useNuxtApp().$i18n as { t?: (k: string) => string } | undefined
      return i18n?.t ? i18n.t(key) : key
    } catch {
      return key
    }
  }

  const displayRoleName = computed(() => {
    if (!currentUser.value) return ''
    if (currentUser.value.isRoot) return 'Root Admin'
    return currentUser.value.roleName || translate('roles.fallback')
  })

  const loadCredentials = async (force = false): Promise<UserCredentialsResponse | null> => {
    if (!currentUser.value) {
      userCredentials.value = null
      return null
    }
    if (!force && userCredentials.value) {
      return userCredentials.value
    }
    try {
      const creds = await api.auth.getCredentials()
      userCredentials.value = creds
      return creds
    } catch {
      userCredentials.value = null
      return null
    }
  }

  const completeSignIn = async (): Promise<void> => {
    clearLegacyTokenStorage()
    const me = await api.auth.getCurrentUser()
    currentUser.value = me.user
    effectiveAccess.value = me.effectiveAccess
    await loadCredentials(true)
    sessionRestored.value = true
  }

  const loadAuthState = async (force = false): Promise<{
    methods: AuthMethodsResponse
    isRootConfigured: boolean
    rootStatusKnown: boolean
    apiReachable: boolean
  }> => {
    if (!force && authStateLoaded.value && isRootConfigured.value !== null) {
      return {
        methods: authMethods.value,
        isRootConfigured: isRootConfigured.value,
        rootStatusKnown: rootStatusKnown.value,
        apiReachable: true
      }
    }

    const connectivity = useConnectivity()
    const [methodsResult, rootResult] = await Promise.allSettled([
      api.auth.getAuthMethods(),
      api.auth.getRootSetupStatus()
    ])

    const methodsNetErr = methodsResult.status === 'rejected' && isNetworkError(methodsResult.reason)
    const rootNetErr = rootResult.status === 'rejected' && isNetworkError(rootResult.reason)
    const methodsValid =
      methodsResult.status === 'fulfilled' && isValidAuthMethods(methodsResult.value)
    const rootValid =
      rootResult.status === 'fulfilled' && isValidRootStatus(rootResult.value)
    const confirmedNeedsRootSetup = rootValid && rootResult.value.isRootConfigured === false

    // Show full-screen OfflineScreen whenever:
    // 1. Either bootstrap call hit a network/timeout/gateway/tunnel error, OR
    // 2. We couldn't load real auth methods from the backend (unless the backend explicitly
    //    confirmed first-launch Root Admin setup is required).
    // Never fall back to hardcoded DEFAULT_AUTH_METHODS on /login when offline!
    if (methodsNetErr || rootNetErr || (!methodsValid && !confirmedNeedsRootSetup)) {
      authStateLoaded.value = false
      rootStatusKnown.value = false
      const browserOffline =
        import.meta.client && typeof navigator !== 'undefined' && navigator.onLine === false
      connectivity.setBootstrapOffline(true, browserOffline ? 'no-internet' : 'server-down')
      return {
        methods: authMethods.value,
        isRootConfigured: true,
        rootStatusKnown: false,
        apiReachable: false
      }
    }

    connectivity.setBootstrapOffline(false)

    if (methodsValid) {
      authMethods.value = methodsResult.value
    }

    if (rootValid) {
      isRootConfigured.value = rootResult.value.isRootConfigured
      rootStatusKnown.value = true
    } else {
      // Backend responded with real auth methods, so it IS reachable, but may not expose
      // /api/v1/auth/root/status yet (e.g. 404). Default to configured=true so / routes to /login,
      // while rootStatusKnown=false allows direct visits to /setup/root-admin for manual setup/testing.
      const err = rootResult.status === 'rejected' ? rootResult.reason : null
      const is404 = err instanceof ApiError && err.status === 404
      isRootConfigured.value = true
      rootStatusKnown.value = !is404 ? false : false
    }

    authStateLoaded.value = true
    return {
      methods: authMethods.value,
      isRootConfigured: isRootConfigured.value,
      rootStatusKnown: rootStatusKnown.value,
      apiReachable: true
    }
  }

  const createRootAdmin = async (
    req: CreateRootAdminRequest
  ): Promise<CreateRootAdminResponse> => {
    const res = await api.auth.createRootAdmin(req)
    isRootConfigured.value = true
    rootStatusKnown.value = true
    return res
  }

  const acceptInvite = async (flowId: string, code: string): Promise<void> => {
    await api.auth.acceptInvite({
      flowId: flowId.trim(),
      code: code.replace(/\s+/g, '').trim()
    })
    await completeSignIn()
  }

  const signInWithPassword = async (login: string, password: string): Promise<void> => {
    await api.auth.signInWithPassword({
      login: login.trim(),
      password
    })
    await completeSignIn()
  }

  const signInWithPasskey = async (): Promise<void> => {
    const { flowId, options } = await api.auth.startPasskeySignIn()
    const credential = config.public.useMockApi
      ? { id: 'mock-passkey-assertion' }
      : await getPasskeyAssertion(options, translate)
    await api.auth.finishPasskeySignIn({ flowId, credential })
    await completeSignIn()
  }

  const startEmailCodeSignIn = async (login: string): Promise<EmailCodeChallengeResponse> => {
    return await api.auth.startEmailCodeSignIn({ login: login.trim() })
  }

  const finishEmailCodeSignIn = async (
    flowId: string,
    login: string,
    code: string
  ): Promise<void> => {
    await api.auth.finishEmailCodeSignIn({
      flowId,
      login: login.trim(),
      code: code.replace(/\s+/g, '').trim()
    })
    await completeSignIn()
  }

  const startOidcSignIn = async (providerId: string): Promise<void> => {
    if (config.public.useMockApi) {
      await api.auth.completeOidcSignIn(`mock-oidc-code-${providerId}`)
      await completeSignIn()
      return
    }
    if (import.meta.client) {
      window.location.href = api.auth.getOidcSignInUrl(providerId)
    }
  }

  const completeOidcSignIn = async (code: string): Promise<void> => {
    await api.auth.completeOidcSignIn(code)
    await completeSignIn()
  }

  const registerPasskey = async (): Promise<void> => {
    const { flowId, options } = await api.auth.startPasskeyRegistration()
    const credential = config.public.useMockApi
      ? { id: 'mock-passkey-attestation' }
      : await createPasskeyCredential(options, translate)
    await api.auth.finishPasskeyRegistration({ flowId, credential })
    await loadCredentials(true)
  }

  const setPassword = async (password: string): Promise<void> => {
    await api.auth.setPassword({ password })
    await loadCredentials(true)
  }

  const removePassword = async (): Promise<void> => {
    await api.auth.removePassword()
    await loadCredentials(true)
  }

  const removePasskey = async (credentialId: string): Promise<void> => {
    await api.auth.removePasskey(credentialId)
    await loadCredentials(true)
  }

  const updateCurrentUserProfile = async (
    req: UpdateUserProfileRequest
  ): Promise<UserResponse> => {
    const user = currentUser.value
    if (!user) {
      throw new Error('Not authenticated')
    }
    const payload: UpdateUserProfileRequest = {
      fullName: req.fullName.trim(),
      email: req.email?.trim() || null,
      phoneNumber: req.phoneNumber?.trim() || null
    }
    const updated = await api.users.updateUserProfile(user.id, payload)
    const nextUser: UserResponse =
      updated && typeof updated === 'object' && 'id' in updated
        ? updated
        : {
            ...user,
            fullName: payload.fullName,
            email: payload.email ?? null,
            phoneNumber: payload.phoneNumber ?? null
          }
    currentUser.value = nextUser
    return nextUser
  }

  const restoreSession = async (): Promise<boolean> => {
    // Session cookies live on the browser; don't make unauthenticated SSR /me calls
    // or mark sessionRestored=true before the client can check.
    if (import.meta.server) {
      return false
    }
    if (currentUser.value) {
      if (!userCredentials.value) {
        await loadCredentials()
      }
      sessionRestored.value = true
      return true
    }
    if (sessionRestored.value) {
      return false
    }

    clearLegacyTokenStorage()

    try {
      const me = await api.auth.getCurrentUser()
      currentUser.value = me.user
      effectiveAccess.value = me.effectiveAccess
      await loadCredentials(true)
      sessionRestored.value = true
      return true
    } catch (err: unknown) {
      if (isNetworkError(err)) {
        // Server unreachable during session check: don't wipe an existing session
        // or permanently mark sessionRestored so we can retry when back online.
        return Boolean(currentUser.value)
      }
      currentUser.value = null
      effectiveAccess.value = []
      userCredentials.value = null
      sessionRestored.value = true
      return false
    }
  }

  const signOut = async (): Promise<void> => {
    try {
      await api.auth.signOut()
    } catch {
      // Ignore network errors on sign-out and clear local session anyway
    }
    clearLegacyTokenStorage()
    currentUser.value = null
    effectiveAccess.value = []
    userCredentials.value = null
    sessionRestored.value = true
  }

  const hasAccess = (resource: string, permission: string): boolean => {
    if (currentUser.value?.isRoot) return true
    return effectiveAccess.value.some(entry => {
      if (entry === '*:*') return true
      const [res, perms] = entry.split(':')
      if (res !== '*' && res !== resource) return false
      if (!perms) return false
      const list = perms.split(',')
      return list.includes('*') || list.includes(permission)
    })
  }

  return {
    currentUser,
    effectiveAccess,
    userCredentials,
    hasConfiguredCredentials,
    needsCredentialSetup,
    isAuthenticated,
    isRootConfigured,
    rootStatusKnown,
    authMethods,
    authStateLoaded,
    sessionRestored,
    displayRoleName,
    loadAuthState,
    loadCredentials,
    createRootAdmin,
    acceptInvite,
    signInWithPassword,
    signInWithPasskey,
    startEmailCodeSignIn,
    finishEmailCodeSignIn,
    startOidcSignIn,
    completeOidcSignIn,
    registerPasskey,
    setPassword,
    removePassword,
    removePasskey,
    updateCurrentUserProfile,
    restoreSession,
    signOut,
    hasAccess
  }
}
