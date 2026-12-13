<template>
  <Transition name="ok-fade">
    <div v-if="isClientReady && currentUser" ref="rootRef" class="user-menu">
      <button
        type="button"
        class="user-trigger"
        :class="{ open: isOpen }"
        :aria-expanded="isOpen"
        aria-haspopup="menu"
        @click="isOpen = !isOpen"
      >
        <span class="avatar avatar-top">{{ userInitials }}</span>
        <span class="user-trigger-name">{{ displayUserName }}</span>
        <ChevronDown :size="14" class="caret-icon" :class="{ open: isOpen }" />
      </button>

      <div
        class="user-dropdown"
        :class="{ open: isOpen }"
        role="menu"
        :aria-label="t('topbar.userMenuAria')"
      >
        <div class="user-dd-head">
          <div class="user-dd-name">{{ displayUserName }}</div>
          <div class="user-dd-login">
            @{{ currentUser.login }} · {{ displayRoleLocalized }}
          </div>
        </div>

        <button
          type="button"
          role="menuitem"
          class="dd-item"
          :class="{ active: isAccountProfileActive }"
          @click="goToAccount('profile')"
        >
          <User :size="15" />
          <span>{{ t('topbar.myProfile') }}</span>
        </button>

        <button
          type="button"
          role="menuitem"
          class="dd-item"
          :class="{ active: isAccountSecurityActive }"
          @click="goToAccount('security')"
        >
          <ShieldCheck :size="15" />
          <span>{{ t('topbar.signInAndSecurity') }}</span>
        </button>

        <div class="dd-sep" role="separator" />

        <button
          type="button"
          role="menuitem"
          class="dd-item danger"
          @click="handleLogout"
        >
          <LogOut :size="15" />
          <span>{{ t('topbar.signOut') }}</span>
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronDown, LogOut, ShieldCheck, User } from 'lucide-vue-next'
import { useAuth } from '~/composables/useAuth'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { currentUser, displayRoleName, signOut } = useAuth()

const rootRef = ref<HTMLElement | null>(null)
const isClientReady = ref(false)
const isOpen = ref(false)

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

const isAccountProfileActive = computed(() => {
  if (route.path !== '/account') return false
  return route.query.tab !== 'security'
})

const isAccountSecurityActive = computed(() => {
  return route.path === '/account' && route.query.tab === 'security'
})

const goToAccount = (tab: 'profile' | 'security') => {
  isOpen.value = false
  void router.push({ path: '/account', query: { tab } })
}

const handleLogout = async () => {
  isOpen.value = false
  await signOut()
  await router.replace('/login')
}

const handleDocumentClick = (e: MouseEvent) => {
  if (!isOpen.value) return
  if (rootRef.value?.contains(e.target as Node)) return
  isOpen.value = false
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && isOpen.value) {
    isOpen.value = false
  }
}

watch(
  () => route.fullPath,
  () => {
    isOpen.value = false
  }
)

onMounted(() => {
  isClientReady.value = true
  if (import.meta.client) {
    document.addEventListener('click', handleDocumentClick)
    document.addEventListener('keydown', handleKeydown)
  }
})

onUnmounted(() => {
  if (import.meta.client) {
    document.removeEventListener('click', handleDocumentClick)
    document.removeEventListener('keydown', handleKeydown)
  }
})
</script>

<style scoped>
.user-menu {
  position: relative;
  display: inline-flex;
  font-family: var(--font-sans);
}

.user-trigger {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 4px 10px 4px 5px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-1);
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.user-trigger:hover,
.user-trigger.open {
  background: var(--bg-hover);
  border-color: var(--border);
}

.avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  flex: none;
}

.avatar-top {
  background: #93C5FD;
  color: #0F294A;
}

.user-trigger-name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-1);
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.caret-icon {
  color: var(--text-3);
  transition: transform 0.15s ease;
}

.caret-icon.open {
  transform: rotate(180deg);
}

.user-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 248px;
  background: var(--glass-pop-bg);
  border: 1px solid var(--glass-pop-border);
  border-radius: 14px;
  box-shadow: var(--glass-pop-shadow);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);
  padding: 6px;
  z-index: 60;
  display: flex;
  flex-direction: column;
  gap: 2px;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-4px) scale(0.98);
  transform-origin: top right;
  transition: opacity 0.15s ease, transform 0.15s ease, visibility 0.15s ease;
}

.user-dropdown.open {
  opacity: 1;
  visibility: visible;
  transform: translateY(0) scale(1);
}

.user-dd-head {
  padding: 10px 10px 11px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 4px;
}

.user-dd-name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-1);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-dd-login {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dd-item {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--text-2);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  padding: 8px 10px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 9px;
  cursor: pointer;
  text-align: left;
  transition: background 0.12s ease, color 0.12s ease;
}

.dd-item:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.dd-item.active {
  background: var(--bg-nav-active);
  color: var(--text-nav-active);
  font-weight: 600;
}

.dd-item.danger {
  color: var(--danger);
}

.dd-item.danger:hover {
  background: var(--badge-danger-bg);
  color: var(--danger);
}

.dd-sep {
  height: 1px;
  background: var(--border);
  margin: 4px 0;
}

@media (max-width: 600px) {
  .user-trigger-name {
    display: none;
  }
}
</style>
