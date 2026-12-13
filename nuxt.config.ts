// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxtjs/i18n'],
  i18n: {
    strategy: 'no_prefix',
    defaultLocale: 'ru',
    locales: [
      { code: 'ru', language: 'ru-RU', name: 'Русский', file: 'ru.json' },
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
      { code: 'kk', language: 'kk-KZ', name: 'Қазақша', file: 'kk.json' }
    ],
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'openkoqis_locale',
      redirectOn: 'root',
      fallbackLocale: 'en'
    }
  },
  runtimeConfig: {
    public: {
      apiBaseUrl: process.env.NUXT_PUBLIC_API_BASE_URL || 'http://localhost:8080',
      useMockApi: process.env.NUXT_PUBLIC_USE_MOCK_API === 'true',
      mockRootConfigured: process.env.NUXT_PUBLIC_MOCK_ROOT_CONFIGURED !== 'false'
    }
  },
  app: {
    pageTransition: { name: 'ok-page', mode: 'out-in' },
    head: {
      title: 'OpenKoqis',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Платформа мониторинга заполненности контейнеров и планирования маршрутов вывоза ТБО' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'alternate icon', href: '/favicon.ico' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Days+One&family=Inter:wght@300;400;500;600;700&display=swap'
        }
      ]
    }
  },
  css: [
    'leaflet/dist/leaflet.css',
    '~/assets/css/main.css'
  ]
})
