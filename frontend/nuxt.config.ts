// https://nuxt.com/docs/api/configuration/nuxt-config

import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'

const rootDir = fileURLToPath(new URL('.', import.meta.url))
const appDir = fileURLToPath(new URL('./app', import.meta.url))
const verifikatorApp = fileURLToPath(new URL('./roles/verifikator/app', import.meta.url))
const unitKerjaApp = fileURLToPath(new URL('./roles/unit_kerja/app', import.meta.url))
const toVitePath = (p: string) => p.replace(/\\/g, '/')
const verifikatorComponents = `${toVitePath(verifikatorApp)}/components/`
const unitComponents = `${toVitePath(unitKerjaApp)}/components/unit/`
const pemantauanComponents = `${toVitePath(unitKerjaApp)}/components/pemantauan/`

// Dev only: forwards /api to the Spring Boot backend. In production Nginx does this.
const devApiTarget = (process.env.API_PROXY_TARGET || 'http://localhost:8081').replace(/\/+$/, '')
const isProduction = process.env.NODE_ENV === 'production'

export default defineNuxtConfig({
  app: {
    head: {
      link: [{ rel: 'manifest', href: '/manifest.webmanifest' }],
    },
  },
  extends: ['./roles/verifikator', './roles/unit_kerja'],
  alias: {
    '@verifikator': verifikatorApp,
    '@unit_kerja': unitKerjaApp,
    '@role/super-admin': `${appDir}/components/superadmin`,
    '@role/user-admin': `${appDir}/components/user`,
    '@role/master': `${appDir}/components/master`,
    '@role/kinerja': `${appDir}/components/kinerja`,
    '@/components/verifikator': `${verifikatorApp}/components`,
    '@/components/unit': `${unitKerjaApp}/components/unit`,
    '@/components/pemantauan': `${unitKerjaApp}/components/pemantauan`,
  },
  imports: {
    dirs: [
      'composables',
      '../roles/verifikator/app/composables',
      '../roles/unit_kerja/app/composables',
    ],
  },
  components: [
    { path: `${appDir}/components`, pathPrefix: false },
    { path: `${verifikatorApp}/components`, pathPrefix: false },
    { path: `${unitKerjaApp}/components/unit`, pathPrefix: false },
    { path: `${unitKerjaApp}/components/pemantauan`, pathPrefix: false },
  ],
  // Static SPA for production (`nuxt generate`, served by Nginx). Dev keeps SSR: ssr:false breaks `nuxt dev` on Nuxt 4.4.5.
  ssr: !isProduction,
  watchers: {
    chokidar: {
      usePolling: true,
      ignored: ['**/node_modules/**', '**/.git/**', '**/.nuxt/**'],
    },
  },
  routeRules: isProduction
    ? {}
    : {
        '/api/**': { proxy: `${devApiTarget}/api/**` },
      },
  // Windows: tanpa ini dev sering hanya bind [::1]; browser ke 127.0.0.1 muter terus.
  devServer: {
    host: '127.0.0.1',
    port: 3000,
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: [
        {
          find: /^@\/components\/verifikator\//,
          replacement: verifikatorComponents,
        },
        {
          find: /^@\/components\/unit\//,
          replacement: unitComponents,
        },
        {
          find: /^@\/components\/pemantauan\//,
          replacement: pemantauanComponents,
        },
      ],
    },
    server: {
      host: '127.0.0.1',
      watch: {
        usePolling: true,
      },
    },
  },
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  css: ['~/assets/css/main.css', '~/assets/css/berita-isi-prose.css'],

  notify: {
    position: 'top-right',
    duration: 5000,
    maxToasts: 5,
    showIcon: false,
  },

  modules: ['nuxt-swiper', 'nuxt-notify'],
})