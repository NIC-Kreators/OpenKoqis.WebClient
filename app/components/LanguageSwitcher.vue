<template>
  <div
    ref="rootRef"
    class="lang-switcher"
    :class="`variant-${variant}`"
  >
    <button
      type="button"
      class="lang-trigger"
      :title="t('topbar.selectLanguage')"
      :aria-expanded="isOpen"
      aria-haspopup="listbox"
      @click="isOpen = !isOpen"
    >
      <Globe :size="15" />
      <span>{{ activeBadge }}</span>
      <ChevronDown :size="12" class="caret-icon" :class="{ open: isOpen }" />
    </button>

    <div
      class="lang-menu"
      :class="{ open: isOpen }"
      role="listbox"
      :aria-label="t('topbar.selectLanguage')"
    >
      <button
        v-for="item in options"
        :key="item.code"
        type="button"
        role="option"
        :aria-selected="locale === item.code"
        class="lang-option"
        :class="{ active: locale === item.code }"
        @click="handleSelect(item.code)"
      >
        <span>{{ item.label }}</span>
        <span class="lang-code-sub">{{ item.badge }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ChevronDown, Globe } from 'lucide-vue-next'

type LocaleCode = 'ru' | 'en' | 'kk'

withDefaults(
  defineProps<{
    variant?: 'topbar' | 'floating'
  }>(),
  {
    variant: 'topbar'
  }
)

const { locale, setLocale, t } = useI18n()

const rootRef = ref<HTMLElement | null>(null)
const isOpen = ref(false)

const options: Array<{ code: LocaleCode; badge: string; label: string }> = [
  { code: 'ru', badge: 'RU', label: 'Русский' },
  { code: 'en', badge: 'EN', label: 'English' },
  { code: 'kk', badge: 'KZ', label: 'Қазақша' }
]

const activeBadge = computed(() => {
  const match = options.find(o => o.code === locale.value)
  return match?.badge ?? 'RU'
})

const handleSelect = async (code: LocaleCode) => {
  isOpen.value = false
  if (locale.value !== code) {
    await setLocale(code)
  }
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

onMounted(() => {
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
.lang-switcher {
  position: relative;
  display: inline-flex;
  font-family: var(--font-sans);
}

.lang-trigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 34px;
  padding: 0 9px;
  border-radius: 9px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-2);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}

.variant-topbar .lang-trigger:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.variant-floating .lang-trigger {
  height: 36px;
  padding: 0 11px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(18, 22, 19, 0.62);
  color: #E3E9E4;
  -webkit-backdrop-filter: blur(18px) saturate(150%);
  backdrop-filter: blur(18px) saturate(150%);
}

.variant-floating .lang-trigger:hover {
  background: rgba(28, 34, 30, 0.78);
  border-color: rgba(255, 255, 255, 0.24);
  color: #FFFFFF;
}

.caret-icon {
  opacity: 0.75;
  transition: transform 0.15s ease;
}

.caret-icon.open {
  transform: rotate(180deg);
}

.lang-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 154px;
  padding: 6px;
  border-radius: 13px;
  background: var(--glass-pop-bg);
  border: 1px solid var(--glass-pop-border);
  box-shadow: var(--glass-pop-shadow);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);
  display: flex;
  flex-direction: column;
  gap: 2px;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-4px) scale(0.98);
  transform-origin: top right;
  transition: opacity 0.15s ease, transform 0.15s ease, visibility 0.15s ease;
  z-index: 60;
}

.variant-floating .lang-menu {
  background: linear-gradient(
    180deg,
    rgba(26, 31, 28, 0.88) 0%,
    rgba(14, 18, 16, 0.86) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.15);
  box-shadow:
    0 20px 44px rgba(0, 0, 0, 0.58),
    inset 0 1px 0 rgba(255, 255, 255, 0.14);
}

.lang-menu.open {
  opacity: 1;
  visibility: visible;
  transform: translateY(0) scale(1);
}

.lang-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--text-2);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}

.variant-topbar .lang-option:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.variant-topbar .lang-option.active {
  background: var(--bg-nav-active);
  color: var(--text-nav-active);
  font-weight: 600;
}

.variant-floating .lang-option {
  color: #C3CBC4;
}

.variant-floating .lang-option:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #F2F5F1;
}

.variant-floating .lang-option.active {
  background: rgba(76, 209, 55, 0.18);
  color: #7FE06C;
  font-weight: 600;
}

.lang-code-sub {
  font-size: 11px;
  font-weight: 600;
  opacity: 0.7;
}
</style>
