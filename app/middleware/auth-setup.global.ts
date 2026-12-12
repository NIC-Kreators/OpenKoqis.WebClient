import { useAuth } from '~/composables/useAuth'

export default defineNuxtRouteMiddleware(async to => {
  const nuxtApp = useNuxtApp()
  const {
    loadAuthState,
    restoreSession,
    isAuthenticated,
    currentUser,
    needsCredentialSetup
  } = useAuth()

  const redirect = (target: string) => {
    // Avoid redirecting mid-hydration when SSR already rendered a different page,
    // which would otherwise cause Vue to hydrate the target page into the SSR DOM.
    if (import.meta.client && nuxtApp.isHydrating) {
      onNuxtReady(() => {
        void navigateTo(target, { replace: true })
      })
      return
    }
    return navigateTo(target, { replace: true })
  }

  const { isRootConfigured, rootStatusKnown, apiReachable } = await loadAuthState()

  // Server is unreachable on bootstrap: stop here and let OfflineScreen render
  // while preserving the current URL (never start Root Admin onboarding!).
  if (!apiReachable) {
    return
  }

  // Allow / (loading splash) to render its reveal animation briefly before redirecting
  if (to.path === '/') {
    await restoreSession()
    return
  }

  // Show Root Admin creation page ONLY when the backend explicitly confirms no Root Admin exists yet.
  if (rootStatusKnown && !isRootConfigured) {
    if (to.path !== '/setup/root-admin') {
      return redirect('/setup/root-admin')
    }
    return
  }

  // On SSR we don't have browser session cookies; avoid redirecting based on auth state
  // during SSR so we don't trigger client hydration mismatches.
  if (import.meta.server) {
    return
  }

  await restoreSession()

  // Reload-resume guard: if an authenticated user has 0 credentials configured,
  // force them back to credential setup instead of letting them enter the app unprotected.
  if (isAuthenticated.value && needsCredentialSetup.value) {
    const setupPath = currentUser.value?.isRoot ? '/setup/root-admin' : '/invite'
    if (to.path !== setupPath) {
      return redirect(setupPath)
    }
    return
  }

  // Allow invite activation links without prior authentication
  if (to.path === '/invite' || to.path.startsWith('/invite/')) {
    return
  }

  // Backend confirmed Root Admin exists (and has credentials): block /setup/root-admin.
  // If rootStatusKnown is false (e.g. /api/v1/auth/root/status returned 404), allow direct access.
  if (to.path === '/setup/root-admin') {
    if (!rootStatusKnown) {
      return
    }
    return redirect(isAuthenticated.value ? '/dashboard' : '/login')
  }

  if (to.path === '/login') {
    if (isAuthenticated.value) {
      return redirect('/dashboard')
    }
    return
  }

  if (!isAuthenticated.value) {
    return redirect('/login')
  }
})
