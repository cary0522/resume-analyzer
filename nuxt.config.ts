// https://nuxt.com/docs/api/configuration/nuxt-config
import { fileURLToPath } from 'url'

export default defineNuxtConfig({
  compatibilityDate: '2024-04-03',
  devtools: { enabled: true },
  modules: ['@nuxtjs/tailwindcss'],
  css: [fileURLToPath(new URL('./assets/css/main.css', import.meta.url))],

  tailwindcss: {
    config: {
      content: [
        './components/**/*.{js,vue,ts}',
        './layouts/**/*.vue',
        './pages/**/*.vue',
        './plugins/**/*.{js,ts}',
        './nuxt.config.{js,ts}',
        './app.vue'
      ]
    }
  },
  runtimeConfig: {
    // Keys within public, will be also exposed to the client-side
    public: {},
    // The private keys which are only available within server-side
    geminiApiKey: '',
    notionApiKey: '',
    notionDatabaseId: ''
  }
})


