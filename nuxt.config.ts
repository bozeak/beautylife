// https://nuxt.com/docs/api/configuration/nuxt-config
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildLlmsTxt } from './scripts/llms-txt.mjs'

export default defineNuxtConfig({
  compatibilityDate: "2025-05-15",
  devtools: { enabled: true },
  runtimeConfig: {
    public: {
      BASE_URL: process.env.BASE_URL || 'https://beautylife.md',
      // Tracking IDs, loaded only after cookie consent (plugins/analytics.client.js).
      // Override with NUXT_PUBLIC_GA_ID, NUXT_PUBLIC_GOOGLE_ADS_ID (AW-…),
      // NUXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL and NUXT_PUBLIC_META_PIXEL_ID at build time.
      gaId: 'G-KQBJLQW2HS',
      googleAdsId: '',
      googleAdsLeadLabel: '',
      metaPixelId: '',
    }
  },
  hooks: {
    // Static /llms.txt for AI agents, built from the same data as the site.
    'nitro:init'(nitro) {
      nitro.hooks.hook('prerender:done', () => {
        const dir = nitro.options.output.publicDir
        mkdirSync(dir, { recursive: true })
        writeFileSync(join(dir, 'llms.txt'), buildLlmsTxt(process.env.BASE_URL || 'https://beautylife.md'))
      })
    },
  },
  nitro: {
    prerender: {
      // Pages are also discovered by the crawler through links; listing them
      // makes sure none is missed. Keep in sync with utils/services.js.
      routes: [
        '/preturi', '/ru/ceny', '/en/prices',
        ...[
          'tuns-coafat-chisinau', 'machiaj-chisinau', 'manichiura-pedichiura-chisinau',
          'cosmetolog-chisinau', 'ingrijire-corporala-chisinau', 'masaj-chisinau',
        ].map((s) => `/servicii/${s}`),
        ...[
          'strizhka-ukladka-kishinev', 'makiyazh-kishinev', 'manikyur-pedikyur-kishinev',
          'kosmetolog-kishinev', 'uhod-za-telom-kishinev', 'massazh-kishinev',
        ].map((s) => `/ru/uslugi/${s}`),
        ...[
          'haircut-styling-chisinau', 'makeup-chisinau', 'manicure-pedicure-chisinau',
          'cosmetologist-chisinau', 'body-care-chisinau', 'massage-chisinau',
        ].map((s) => `/en/services/${s}`),
      ],
    },
  },
  modules: [
    "@nuxt/eslint",
    "@nuxt/image",
    "@nuxt/scripts",
    "@nuxt/icon",
    "@nuxtjs/tailwindcss",
    '@nuxtjs/i18n',
    '@nuxtjs/sitemap',
    '@dargmuesli/nuxt-cookie-control'
  ],
  router: {
    options: {
      strict: true, // Disable strict mode for the router
    }
  },
  icon: {
    customCollections: [
      {
        prefix: 'bl',
        dir: './public/icons/svg',
      },
    ],
  },
  image: {
    quality: 80,
    format: ['webp'],
  },
  i18n: {
    baseUrl: process.env.BASE_URL || 'https://beautylife.md',
    locales: [
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
      { code: 'ru', language: 'ru-RU', name: 'Русский', file: 'ru.json' },
      { code: 'ro', language: 'ro-MD', name: 'Romana', file: 'ro.json' },
    ],
    defaultLocale: 'ro',
    lazy: true,
    langDir: 'locales/',
    detectBrowserLanguage: false,
  },
  cookieControl: {
    // Options for the cookie control module
    locales: ['en', 'ru', 'ro'],
    cookies: {
      necessary: [],
      optional: [
        {
          id: 'analytics',
          name: { ro: 'Statistici (Google Analytics)', ru: 'Статистика (Google Analytics)', en: 'Analytics (Google Analytics)' },
          description: {
            ro: 'Ne ajută să înțelegem cum este folosit site-ul.',
            ru: 'Помогают понять, как используется сайт.',
            en: 'Helps us understand how the site is used.',
          },
          targetCookieIds: ['_ga', '_gid'],
        },
        {
          id: 'marketing',
          name: { ro: 'Marketing (Google Ads, Meta Pixel)', ru: 'Маркетинг (Google Ads, Meta Pixel)', en: 'Marketing (Google Ads, Meta Pixel)' },
          description: {
            ro: 'Măsoară eficiența reclamelor noastre.',
            ru: 'Измеряют эффективность нашей рекламы.',
            en: 'Measures how well our ads work.',
          },
          targetCookieIds: ['_fbp', '_gcl_au'],
        },
      ],
    },
  }
});