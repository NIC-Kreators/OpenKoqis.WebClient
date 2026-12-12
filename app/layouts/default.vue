<template>
  <div
    class="app-shell"
    :class="{
      'theme-dark': isDark,
      'is-collapsed': isCollapsed
    }"
  >
    <!-- LEFT SIDEBAR -->
    <aside class="sidebar">
      <div class="sidebar-brand">
        <NuxtLink to="/dashboard" class="ok-logo" aria-label="OpenKoqis">
          <svg viewBox="0 0 56 36" width="34" height="22" aria-hidden="true" class="ok-logo-mark">
            <rect x="0" y="3" width="35" height="23" rx="4" fill="#4CD137" />
            <path d="M37 10 H46.5 L55 18.5 V26 H37 Z" fill="#4CD137" />
            <circle cx="10" cy="29.5" r="5.5" fill="#4CD137" />
            <circle cx="45" cy="29.5" r="5.5" fill="#4CD137" />
          </svg>
          <span class="ok-logo-text">
            <span class="ok-logo-open">open</span><span class="ok-logo-koqis">koqis</span>
          </span>
        </NuxtLink>
      </div>

      <nav class="sidebar-nav" aria-label="Основная навигация">
        <div
          v-for="section in navSections"
          :key="section.label"
          class="nav-section"
        >
          <div class="nav-section-label">{{ section.label }}</div>

          <button
            v-for="item in section.items"
            :key="item.id"
            type="button"
            class="nav-item"
            :class="{ active: isNavActive(item) }"
            :data-tooltip="item.label"
            @click="handleNavClick(item)"
          >
            <component :is="item.icon" class="nav-icon" />
            <span class="nav-item-text">{{ item.label }}</span>
          </button>
        </div>
      </nav>

      <div class="sidebar-footer">
        <button
          type="button"
          class="collapse-footer-btn"
          :title="isCollapsed ? 'Развернуть меню' : 'Свернуть меню'"
          @click="toggleSidebar"
        >
          <ChevronsLeft
            class="collapse-footer-icon"
            :class="{ 'is-rotated': isCollapsed }"
          />
          <span class="collapse-footer-text">Свернуть меню</span>
        </button>
      </div>
    </aside>

    <!-- MAIN COLUMN -->
    <div class="main-col">
      <!-- TOPBAR -->
      <header class="topbar">
        <div class="topbar-left">
          <nav class="breadcrumbs" aria-label="Навигационная цепочка">
            <span>OpenKoqis</span>
            <template v-for="(crumb, idx) in breadcrumbs" :key="crumb">
              <span class="crumb-sep">/</span>
              <span :class="{ 'crumb-current': idx === breadcrumbs.length - 1 }">
                {{ crumb }}
              </span>
            </template>
          </nav>
        </div>

        <div class="topbar-right">
          <!-- Compact offline status pill when connection drops mid-session -->
          <div
            v-if="isOffline && !bootstrapOffline"
            class="conn-pill"
            :class="connectivityStatus === 'no-internet' ? 'is-amber' : 'is-danger'"
            role="status"
          >
            <span class="conn-pill-dot" />
            <span>{{ connectivityStatus === 'no-internet' ? 'Нет сети' : 'Нет связи' }}</span>
          </div>

          <!-- Notifications Bell -->
          <div ref="notifRef" class="popover-wrap">
            <button
              type="button"
              class="icon-btn notif-btn"
              title="Уведомления"
              @click="togglePopover('notif')"
            >
              <Bell :size="17" />
              <span v-if="alerts.length > 0" class="notif-badge">
                {{ alerts.length > 9 ? '9+' : alerts.length }}
              </span>
            </button>

            <div class="notif-popover" :class="{ open: openPopover === 'notif' }">
              <div class="notif-head">
                <span class="notif-head-title">Уведомления</span>
                <span v-if="alerts.length > 0" class="notif-count-sub">
                  {{ alerts.length }}
                </span>
              </div>

              <div v-if="alerts.length > 0" class="notif-list">
                <div
                  v-for="alert in alerts"
                  :key="alert.id"
                  class="notif-item unread"
                >
                  <span
                    class="notif-sev"
                    :class="alert.severity.toLowerCase()"
                  />
                  <div class="notif-item-body">
                    <div class="notif-item-title">{{ alert.title }}</div>
                    <div class="notif-item-desc">{{ alert.address }}</div>
                    <div class="notif-item-meta">
                      <span class="notif-item-time">{{ formatAlertTime(alert.ts) }}</span>
                      <button
                        type="button"
                        class="notif-resolve-btn"
                        @click="handleResolveAlert(alert.id)"
                      >
                        <Check :size="12" />
                        <span>Закрыть</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div v-else class="notif-empty">
                Активных уведомлений нет
              </div>
            </div>
          </div>

          <!-- Language Selector -->
          <div ref="langRef" class="popover-wrap">
            <button
              type="button"
              class="lang-btn"
              title="Выбрать язык"
              @click="togglePopover('lang')"
            >
              <Globe :size="15" />
              <span>{{ currentLang }}</span>
              <ChevronDown :size="12" class="caret-icon" />
            </button>

            <div class="lang-dropdown" :class="{ open: openPopover === 'lang' }">
              <button
                v-for="lang in languages"
                :key="lang.code"
                type="button"
                class="lang-item"
                :class="{ active: currentLang === lang.code }"
                @click="selectLang(lang.code)"
              >
                <span>{{ lang.label }}</span>
                <span class="lang-code-sub">{{ lang.code }}</span>
              </button>
            </div>
          </div>

          <!-- Theme Toggle -->
          <button
            type="button"
            class="icon-btn"
            :title="isDark ? 'Переключить на светлую тему' : 'Переключить на тёмную тему'"
            @click="toggleTheme"
          >
            <Sun v-if="isDark" :size="17" />
            <Moon v-else :size="17" />
          </button>

          <!-- User Profile Trigger -->
          <div ref="userRef" class="popover-wrap">
            <button
              type="button"
              class="user-trigger"
              @click="togglePopover('user')"
            >
              <span class="avatar avatar-top">{{ userInitials }}</span>
              <span class="user-trigger-name">{{ displayUserName }}</span>
              <ChevronDown :size="14" class="caret-icon" />
            </button>

            <div class="user-dropdown" :class="{ open: openPopover === 'user' }">
              <div class="user-dd-head">
                <div class="user-dd-name">{{ displayUserName }}</div>
                <div class="user-dd-login">
                  @{{ currentUser?.login || 'user' }} · {{ displayRoleRu }}
                </div>
              </div>
              <button
                type="button"
                class="dd-item"
                @click="handleToggleThemeFromMenu"
              >
                <Sun v-if="isDark" :size="15" />
                <Moon v-else :size="15" />
                <span>{{ isDark ? 'Светлая тема' : 'Тёмная тема' }}</span>
              </button>
              <div class="dd-sep" />
              <button
                type="button"
                class="dd-item danger"
                @click="handleLogout"
              >
                <LogOut :size="15" />
                <span>Выйти</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <!-- Non-blocking in-app offline banner -->
      <OfflineBanner :dark="isDark" :on-retry="handleOfflineRetry" />

      <!-- WORKSPACE -->
      <main class="workspace">
        <slot />
      </main>
    </div>

    <!-- Subtle Toast for unbuilt sections -->
    <Transition name="toast-fade">
      <div v-if="toastMessage" class="layout-toast" role="status">
        {{ toastMessage }}
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Check,
  ChevronDown,
  ChevronsLeft,
  Cpu,
  Globe,
  Home,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Moon,
  Navigation,
  Play,
  Route as RouteIcon,
  Settings,
  Smartphone,
  Sun,
  Trash2,
  Truck,
  Users
} from 'lucide-vue-next'
import { useAuth } from '~/composables/useAuth'
import { useConnectivity } from '~/composables/useConnectivity'
import { useTheme } from '~/composables/useTheme'
import { useToast } from '~/composables/useToast'
import { useWasteStore } from '~/composables/useWasteStore'

interface NavItem {
  id: string
  label: string
  to?: string
  query?: Record<string, string>
  icon: unknown
}

const SIDEBAR_STORAGE_KEY = 'openkoqis_sidebar_collapsed'

const route = useRoute()
const router = useRouter()
const { currentUser, displayRoleName, signOut } = useAuth()
const { status: connectivityStatus, isOffline, bootstrapOffline } = useConnectivity()
const { isDark, initTheme, toggleTheme } = useTheme()
const { alerts, resolveAlert, loadDashboardData } = useWasteStore()

const handleOfflineRetry = async () => {
  await loadDashboardData({ silentErrorToast: true })
  if (isOffline.value) {
    useToast().push({
      tone: 'danger',
      title: 'Сервер всё ещё не отвечает',
      message: 'Попробуем подключиться снова, когда вы повторите действие.',
      autoHideMs: 3500,
      dedupeKey: 'net:banner-retry'
    })
  }
}

const isCollapsed = ref(false)
const openPopover = ref<'notif' | 'lang' | 'user' | null>(null)
const currentLang = ref<'RU' | 'EN' | 'KZ'>('RU')
const toastMessage = ref<string | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null

const notifRef = ref<HTMLElement | null>(null)
const langRef = ref<HTMLElement | null>(null)
const userRef = ref<HTMLElement | null>(null)

const languages: Array<{ code: 'RU' | 'EN' | 'KZ'; label: string }> = [
  { code: 'RU', label: 'Русский' },
  { code: 'EN', label: 'English' },
  { code: 'KZ', label: 'Қазақша' }
]

const navSections: Array<{ label: string; items: NavItem[] }> = [
  {
    label: 'Обзор',
    items: [
      { id: 'main', label: 'Главная', to: '/dashboard', icon: Home },
      { id: 'metrics', label: 'Метрики', icon: LayoutDashboard }
    ]
  },
  {
    label: 'Операции',
    items: [
      { id: 'bins', label: 'Контейнеры', icon: Trash2 },
      { id: 'devices', label: 'Устройства', icon: Cpu },
      { id: 'drivers', label: 'Водители', icon: Truck },
      { id: 'driver-view', label: 'Режим водителя', icon: Navigation }
    ]
  },
  {
    label: 'Управление',
    items: [
      { id: 'users', label: 'Пользователи', icon: Users },
      { id: 'settings', label: 'Настройки', icon: Settings }
    ]
  },
  {
    label: 'DEVELOPMENT',
    items: [
      { id: 'dev-map', label: 'Карта (legacy)', to: '/dev/legacy', query: { tab: 'map' }, icon: MapIcon },
      { id: 'dev-routes', label: 'Маршруты (legacy)', to: '/dev/legacy', query: { tab: 'truckbrain' }, icon: RouteIcon },
      { id: 'dev-driver', label: 'Водитель (legacy)', to: '/dev/legacy', query: { tab: 'driver' }, icon: Smartphone },
      { id: 'dev-alerts', label: 'Алерты (legacy)', to: '/dev/legacy', query: { tab: 'alerts' }, icon: AlertTriangle },
      { id: 'dev-telemetry', label: 'Телеметрия (legacy)', to: '/dev/legacy', query: { tab: 'telemetry' }, icon: Activity },
      { id: 'dev-ml', label: 'Прогноз (legacy)', to: '/dev/legacy', query: { tab: 'ml' }, icon: BarChart3 },
      { id: 'dev-splash', label: 'Заставка (/)', to: '/', icon: Play }
    ]
  }
]

const legacyTabTitles: Record<string, string> = {
  map: 'Карта (legacy)',
  truckbrain: 'Маршруты (legacy)',
  driver: 'Водитель (legacy)',
  alerts: 'Алерты (legacy)',
  telemetry: 'Телеметрия (legacy)',
  ml: 'Прогноз (legacy)'
}

const breadcrumbs = computed<string[]>(() => {
  if (Array.isArray(route.meta.breadcrumbs) && route.meta.breadcrumbs.length > 0) {
    return route.meta.breadcrumbs as string[]
  }
  if (route.path === '/dev/legacy') {
    const tab = typeof route.query.tab === 'string' ? route.query.tab : 'map'
    return ['DEVELOPMENT', legacyTabTitles[tab] || 'Карта (legacy)']
  }
  if (route.path === '/dashboard') {
    return ['Главная']
  }
  return ['Главная']
})

const displayUserName = computed(() => {
  return currentUser.value?.fullName || currentUser.value?.login || 'Пользователь'
})

const displayRoleRu = computed(() => {
  const role = displayRoleName.value
  const map: Record<string, string> = {
    'Root Admin': 'Администратор',
    Dispatcher: 'Диспетчер',
    Driver: 'Водитель',
    Analyst: 'Аналитик'
  }
  return map[role] || role || 'Пользователь'
})

const userInitials = computed(() => {
  const source = displayUserName.value.trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase() || 'ОК'
})

const isNavActive = (item: NavItem) => {
  if (!item.to) return false
  if (route.path !== item.to) return false
  if (item.query) {
    return Object.entries(item.query).every(([key, val]) => {
      const current = route.query[key]
      if (key === 'tab' && !current && val === 'map') return true
      return current === val
    })
  }
  return true
}

const showToast = (msg: string) => {
  toastMessage.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 2600)
}

const handleNavClick = (item: NavItem) => {
  if (item.to) {
    void router.push(item.query ? { path: item.to, query: item.query } : item.to)
    return
  }
  showToast(`Раздел «${item.label}» скоро появится`)
}

const toggleSidebar = () => {
  isCollapsed.value = !isCollapsed.value
  if (import.meta.client) {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isCollapsed.value))
  }
}

const togglePopover = (key: 'notif' | 'lang' | 'user') => {
  openPopover.value = openPopover.value === key ? null : key
}

const selectLang = (code: 'RU' | 'EN' | 'KZ') => {
  currentLang.value = code
  openPopover.value = null
}

const handleToggleThemeFromMenu = () => {
  toggleTheme()
  openPopover.value = null
}

const handleResolveAlert = async (alertId: string) => {
  await resolveAlert(alertId)
}

const handleLogout = async () => {
  openPopover.value = null
  await signOut()
  await router.replace('/login')
}

const formatAlertTime = (ts: string) => {
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return ts
  return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

const handleDocumentClick = (e: MouseEvent) => {
  const target = e.target as Node
  if (
    notifRef.value?.contains(target) ||
    langRef.value?.contains(target) ||
    userRef.value?.contains(target)
  ) {
    return
  }
  openPopover.value = null
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    openPopover.value = null
  }
}

onMounted(() => {
  initTheme()
  if (import.meta.client) {
    isCollapsed.value = localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
    document.addEventListener('click', handleDocumentClick)
    document.addEventListener('keydown', handleKeydown)
  }
})

onUnmounted(() => {
  if (import.meta.client) {
    document.removeEventListener('click', handleDocumentClick)
    document.removeEventListener('keydown', handleKeydown)
  }
  if (toastTimer) clearTimeout(toastTimer)
})
</script>

<style scoped>
/* =========================================================================
   APP SHELL & THEME TOKENS (aligned with docs/mockups/user-management.html)
   ========================================================================= */
.app-shell {
  --green: #4CD137;
  --green-hover: #3DB82A;
  --amber: #F2A93B;
  --danger: #E04F40;
  --blue: #3B82F6;

  /* Light Theme (Default) */
  --bg-chrome: #ECEEF3;
  --bg-app: #FFFFFF;
  --bg-surface: #FFFFFF;
  --bg-surface-2: #F8F9FB;
  --bg-hover: rgba(15, 23, 42, 0.055);
  --bg-nav-active: #9CF279;
  --text-nav-active: #0F290A;
  --border: #E2E5EC;
  --border-strong: #D1D5DB;
  --text-1: #111827;
  --text-2: #374151;
  --text-3: #6B7280;
  --text-4: #9CA3AF;
  --btn-primary-bg: #8CE868;
  --btn-primary-hover: #74DD4D;
  --btn-primary-ink: #0F290A;
  --badge-role-bg: #9CF279;
  --badge-role-ink: #12330B;
  --badge-muted-bg: #F3F4F6;
  --badge-muted-ink: #4B5563;
  --badge-blue-bg: #EFF6FF;
  --badge-blue-ink: #1D4ED8;
  --badge-danger-bg: #FEF2F2;
  --badge-danger-ink: #B91C1C;
  --badge-amber-bg: #FFFBEB;
  --badge-amber-ink: #B45309;
  --badge-green-bg: #ECFDF3;
  --badge-green-ink: #166534;
  --shadow-pop: 0 10px 30px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.06);

  /* Glassmorphism Tokens (Light) */
  --glass-topbar: rgba(236, 238, 243, 0.72);
  --glass-pop-bg: rgba(255, 255, 255, 0.68);
  --glass-pop-border: rgba(255, 255, 255, 0.82);
  --glass-pop-shadow:
    0 16px 40px rgba(15, 23, 42, 0.12),
    0 2px 6px rgba(15, 23, 42, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  --glass-tab-hover-bg: rgba(255, 255, 255, 0.52);
  --glass-tab-hover-border: rgba(255, 255, 255, 0.72);
  --glass-tab-hover-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
  --glass-tab-active-bg: linear-gradient(
    180deg,
    rgba(148, 238, 114, 0.78) 0%,
    rgba(126, 224, 88, 0.62) 100%
  );
  --glass-tab-active-border: rgba(76, 209, 55, 0.38);
  --glass-tab-active-shadow:
    0 3px 12px rgba(76, 209, 55, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.68);

  display: flex;
  min-height: 100vh;
  width: 100%;
  background: var(--bg-chrome);
  color: var(--text-1);
  font-family: var(--font-sans);
  position: relative;
}

.app-shell.theme-dark {
  --bg-chrome: #050706;
  --bg-app: #0E1210;
  --bg-surface: #131815;
  --bg-surface-2: #171D19;
  --bg-hover: rgba(255, 255, 255, 0.065);
  --bg-nav-active: rgba(76, 209, 55, 0.16);
  --text-nav-active: #7FE06C;
  --border: #232A25;
  --border-strong: #323B35;
  --text-1: #F2F5F1;
  --text-2: #C3CBC4;
  --text-3: #8F9990;
  --text-4: #667067;
  --btn-primary-bg: #4CD137;
  --btn-primary-hover: #3DB82A;
  --btn-primary-ink: #071705;
  --badge-role-bg: rgba(76, 209, 55, 0.16);
  --badge-role-ink: #8CE868;
  --badge-muted-bg: rgba(255, 255, 255, 0.07);
  --badge-muted-ink: #C3CBC4;
  --badge-blue-bg: rgba(59, 130, 246, 0.16);
  --badge-blue-ink: #93C5FD;
  --badge-danger-bg: rgba(224, 79, 64, 0.15);
  --badge-danger-ink: #FCA5A5;
  --badge-amber-bg: rgba(242, 169, 59, 0.15);
  --badge-amber-ink: #FCD34D;
  --badge-green-bg: rgba(76, 209, 55, 0.14);
  --badge-green-ink: #7FE06C;
  --shadow-pop: 0 14px 36px rgba(0, 0, 0, 0.55), 0 0 0 1px #2F3631;

  /* Glassmorphism Tokens (Dark) */
  --glass-topbar: rgba(5, 7, 6, 0.72);
  --glass-pop-bg: linear-gradient(
    180deg,
    rgba(26, 31, 28, 0.58) 0%,
    rgba(14, 18, 16, 0.52) 100%
  );
  --glass-pop-border: rgba(255, 255, 255, 0.13);
  --glass-pop-shadow:
    0 20px 48px rgba(0, 0, 0, 0.58),
    inset 0 1px 0 rgba(255, 255, 255, 0.15);
  --glass-tab-hover-bg: rgba(255, 255, 255, 0.06);
  --glass-tab-hover-border: rgba(255, 255, 255, 0.1);
  --glass-tab-hover-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
  --glass-tab-active-bg: linear-gradient(
    180deg,
    rgba(76, 209, 55, 0.24) 0%,
    rgba(76, 209, 55, 0.12) 100%
  );
  --glass-tab-active-border: rgba(127, 224, 108, 0.28);
  --glass-tab-active-shadow:
    0 4px 14px rgba(0, 0, 0, 0.32),
    inset 0 1px 0 rgba(255, 255, 255, 0.16);
}

/* =========================================================================
   LEFT SIDEBAR
   ========================================================================= */
.sidebar {
  width: 248px;
  flex: none;
  background: var(--bg-chrome);
  display: flex;
  flex-direction: column;
  transition: width 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
  user-select: none;
  position: sticky;
  top: 0;
  height: 100vh;
  z-index: 20;
}

.app-shell.is-collapsed .sidebar {
  width: 68px;
}

.sidebar-brand {
  height: 56px;
  padding: 0 14px 0 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.app-shell.is-collapsed .sidebar-brand {
  padding: 0 10px;
  justify-content: center;
}

.ok-logo {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  text-decoration: none;
}

.ok-logo-mark {
  flex: none;
}

.ok-logo-text {
  font-family: var(--font-brand);
  font-weight: 700;
  font-size: 16px;
  letter-spacing: -0.02em;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
}

.ok-logo-open {
  color: var(--text-1);
}

.ok-logo-koqis {
  color: #4CD137;
}

.app-shell.is-collapsed .ok-logo-text {
  display: none;
}

.sidebar-nav {
  flex: 1;
  padding: 14px 10px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  overflow-y: auto;
  overflow-x: visible;
}

.nav-section {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.nav-section-label {
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-4);
  padding: 0 10px 6px;
  white-space: nowrap;
  overflow: hidden;
}

.app-shell.is-collapsed .nav-section-label {
  height: 1px;
  padding: 0;
  margin: 4px 10px 8px;
  background: var(--border);
  color: transparent;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 11px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-2);
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  width: 100%;
  transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}

.nav-item:hover {
  background: var(--glass-tab-hover-bg);
  border-color: var(--glass-tab-hover-border);
  box-shadow: var(--glass-tab-hover-shadow);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  backdrop-filter: blur(14px) saturate(150%);
  color: var(--text-1);
}

.nav-item.active {
  background: var(--glass-tab-active-bg);
  border-color: var(--glass-tab-active-border);
  box-shadow: var(--glass-tab-active-shadow);
  -webkit-backdrop-filter: blur(16px) saturate(160%);
  backdrop-filter: blur(16px) saturate(160%);
  color: var(--text-nav-active);
  font-weight: 600;
}

.nav-icon {
  width: 18px;
  height: 18px;
  flex: none;
  stroke-width: 1.9;
}

.nav-item-text {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.app-shell.is-collapsed .nav-item {
  justify-content: center;
  padding: 10px 0;
}

.app-shell.is-collapsed .nav-item-text {
  display: none;
}

.app-shell.is-collapsed .nav-item::after {
  content: attr(data-tooltip);
  position: absolute;
  left: calc(100% + 10px);
  top: 50%;
  transform: translateY(-50%) translateX(-4px);
  background: #18181B;
  color: #F4F4F5;
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 7px;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.12s ease, transform 0.12s ease;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  z-index: 60;
}

.app-shell.is-collapsed .nav-item:hover::after {
  opacity: 1;
  transform: translateY(-50%) translateX(0);
}

.sidebar-footer {
  padding: 10px;
}

.collapse-footer-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 11px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--text-3);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.collapse-footer-btn:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.collapse-footer-icon {
  width: 16px;
  height: 16px;
  flex: none;
  transition: transform 0.2s ease;
}

.collapse-footer-icon.is-rotated {
  transform: rotate(180deg);
}

.app-shell.is-collapsed .collapse-footer-btn {
  justify-content: center;
  padding: 8px 0;
}

.app-shell.is-collapsed .collapse-footer-text {
  display: none;
}

/* =========================================================================
   RIGHT COLUMN: TOPBAR + WORKSPACE
   ========================================================================= */
.main-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--bg-chrome);
}

.topbar {
  height: 56px;
  padding: 0 28px 0 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  position: sticky;
  top: 0;
  z-index: 15;
}

/* Keep backdrop-filter on a sibling pseudo-element so it doesn't create a Backdrop Root
   that blocks dropdowns/popovers from blurring content in .workspace below. */
.topbar::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--glass-topbar);
  -webkit-backdrop-filter: blur(20px) saturate(160%);
  backdrop-filter: blur(20px) saturate(160%);
  pointer-events: none;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.breadcrumbs {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.crumb-sep {
  color: var(--text-4);
}

.crumb-current {
  color: var(--text-1);
  font-weight: 600;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.popover-wrap {
  position: relative;
}

.icon-btn {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.icon-btn:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.notif-btn {
  position: relative;
}

.notif-badge {
  position: absolute;
  top: 4px;
  right: 4px;
  min-width: 15px;
  height: 15px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--danger);
  color: #FFFFFF;
  font-size: 10px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  border: 2px solid var(--bg-chrome);
}

.notif-popover {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 340px;
  background: var(--glass-pop-bg);
  border: 1px solid var(--glass-pop-border);
  border-radius: 14px;
  box-shadow: var(--glass-pop-shadow);
  -webkit-backdrop-filter: blur(12px) saturate(140%);
  backdrop-filter: blur(12px) saturate(140%);
  z-index: 65;
  display: none;
  overflow: hidden;
}

.notif-popover.open {
  display: block;
}

.notif-head {
  padding: 12px 14px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.notif-head-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--text-1);
}

.notif-count-sub {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--badge-danger-bg);
  color: var(--badge-danger-ink);
}

.notif-list {
  max-height: 320px;
  overflow-y: auto;
}

.notif-item {
  display: flex;
  gap: 10px;
  padding: 11px 14px;
  border-bottom: 1px solid var(--border);
  background: transparent;
}

.notif-item:last-child {
  border-bottom: none;
}

.notif-item.unread {
  background: rgba(224, 79, 64, 0.04);
}

.notif-sev {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-top: 5px;
  flex: none;
}

.notif-sev.critical {
  background: var(--danger);
}

.notif-sev.warning {
  background: var(--amber);
}

.notif-sev.info {
  background: var(--blue);
}

.notif-item-body {
  flex: 1;
  min-width: 0;
}

.notif-item-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
  line-height: 1.3;
}

.notif-item-desc {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
  line-height: 1.35;
}

.notif-item-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 6px;
}

.notif-item-time {
  font-size: 11px;
  color: var(--text-4);
}

.notif-resolve-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  color: var(--text-2);
  font-family: inherit;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}

.notif-resolve-btn:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.notif-empty {
  padding: 24px 16px;
  text-align: center;
  font-size: 13px;
  color: var(--text-3);
}

.lang-btn {
  height: 34px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-2);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}

.lang-btn:hover {
  background: var(--bg-hover);
  color: var(--text-1);
  border-color: var(--border);
}

.caret-icon {
  color: var(--text-3);
}

.lang-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 156px;
  background: var(--glass-pop-bg);
  border: 1px solid var(--glass-pop-border);
  border-radius: 12px;
  box-shadow: var(--glass-pop-shadow);
  -webkit-backdrop-filter: blur(12px) saturate(140%);
  backdrop-filter: blur(12px) saturate(140%);
  padding: 5px;
  z-index: 60;
  display: none;
}

.lang-dropdown.open {
  display: block;
}

.lang-item {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--text-2);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  padding: 7px 10px;
  border-radius: 7px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  text-align: left;
}

.lang-item:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.lang-item.active {
  background: var(--bg-nav-active);
  color: var(--text-nav-active);
  font-weight: 600;
}

.lang-code-sub {
  font-size: 11px;
  opacity: 0.7;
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

.user-trigger:hover {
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
}

.user-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 244px;
  background: var(--glass-pop-bg);
  border: 1px solid var(--glass-pop-border);
  border-radius: 14px;
  box-shadow: var(--glass-pop-shadow);
  -webkit-backdrop-filter: blur(12px) saturate(140%);
  backdrop-filter: blur(12px) saturate(140%);
  padding: 6px;
  z-index: 60;
  display: none;
}

.user-dropdown.open {
  display: block;
}

.user-dd-head {
  padding: 10px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 4px;
}

.user-dd-name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-1);
}

.user-dd-login {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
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
}

.dd-item:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.dd-item.danger {
  color: var(--danger);
}

.dd-item.danger:hover {
  background: var(--badge-danger-bg);
}

.dd-sep {
  height: 1px;
  background: var(--border);
  margin: 4px 0;
}

/* =========================================================================
   WORKSPACE
   ========================================================================= */
.workspace {
  flex: 1;
  background: var(--bg-app);
  border-top: 1px solid var(--border);
  border-left: 1px solid var(--border);
  border-top-left-radius: 18px;
  padding: 28px 34px 40px;
  display: flex;
  flex-direction: column;
  gap: 22px;
  min-height: calc(100vh - 56px);
}

/* Toast */
.layout-toast {
  position: fixed;
  bottom: 24px;
  right: 28px;
  background: #18181B;
  color: #F4F4F5;
  font-size: 13px;
  font-weight: 500;
  padding: 10px 16px;
  border-radius: 10px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  z-index: 100;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (max-width: 900px) {
  .workspace {
    padding: 20px 18px 32px;
  }
  .user-trigger-name {
    display: none;
  }
  .topbar {
    padding: 0 16px 0 8px;
  }
}
/* ============================================================================
   CONNECTION PILL (OFFLINE IN TOPBAR)
   ============================================================================ */
.conn-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.conn-pill.is-danger {
  background: #FEF2F2;
  color: #B91C1C;
  border: 1px solid #FECACA;
}

.conn-pill.is-amber {
  background: #FFFBEB;
  color: #B45309;
  border: 1px solid #FDE68A;
}

.theme-dark .conn-pill.is-danger {
  background: rgba(224, 79, 64, 0.16);
  color: #FF8A7E;
  border-color: rgba(224, 79, 64, 0.32);
}

.theme-dark .conn-pill.is-amber {
  background: rgba(242, 169, 59, 0.16);
  color: #FCD34D;
  border-color: rgba(242, 169, 59, 0.32);
}

.conn-pill-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

</style>
