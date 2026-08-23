# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Beauty Life Salon — a marketing/brochure site (Nuxt 3) for a beauty salon in Chișinău, Moldova. Two pages: home (`/`) and contacts (`/contacts`), fully static content driven by i18n JSON, no backend.

## Commands

Package manager is npm (`package-lock.json` present).

```bash
npm run dev        # start dev server on http://localhost:3000 (--host, so also reachable on LAN)
npm run build      # production build (SSR)
npm run generate   # static site generation
npm run preview    # preview a production build locally
```

There is no `lint` script in `package.json` despite `@nuxt/eslint`/`eslint` being installed — run linting directly with `npx eslint .`. There are no tests in this repo.

## Architecture

- **Nuxt 3** (Options: `app.vue` as the root shell) + **Vue 3** + **Tailwind CSS**. Plain JS throughout (`<script setup>`), with one exception: `components/Contacts/ContactsMainComponent.vue` uses `<script setup lang="ts">`.
- **Routing**: only `pages/index.vue` and `pages/contacts.vue` exist. `router.options.strict: true` is set in `nuxt.config.ts`.
- **i18n** (`@nuxtjs/i18n`): locales `ro` (default), `ru`, `en`, translations in `i18n/locales/{ro,ru,en}.json` (kept in parallel — same keys across all three). Default strategy (`prefix_except_default`) applies: `ro` routes have no prefix (`/`, `/contacts`), other locales are prefixed (`/ru/contacts`, `/en/contacts`). `LangSwitcherComponent.vue` uses `$switchLocalePath`; other links use `useLocalePath()`.
- **Component layout**: `components/` is flat plus page-scoped subfolders — `Index/` (home page sections: `SwiperComponent`, `WhyChooseUsComponent`, `ServicesComponent`, `OurSalonComponent`, `MapComponent`), `Contacts/` (`ImageHeaderComponent`, `BreadCrumbsComponent`, `ContactsMainComponent`), `Utils/` (shared `ContactsAddressBlock`). Shell components (`NavComponent`, `FooterComponent`, `PostFooterComponent`, `LangSwitcherComponent`) live at the top level and are wired into `app.vue`. Nuxt's auto-import is relied on inconsistently — some pages explicitly `import ... from "~/components/..."`, others (e.g. `pages/contacts.vue` using `<ContactsMainComponent />`) rely purely on auto-import. Either works; match whichever style the file you're editing already uses.
- **`app.vue`** owns all global `useHead()` wiring: locale `<html lang>`/hreflang via `useLocaleHead()`, the default meta/OG tags, the `BeautySalon` JSON-LD schema (address, phone, opening hours), and the GA4 (`gtag.js`) inline scripts. Per-page overrides (e.g. `pages/contacts.vue`) call their own `useHead()` for title/description on top of this.
- **Images**: `@nuxt/image` (`<NuxtImg>`) is used throughout, generally with `format="webp"`, but there's no global `image:` config in `nuxt.config.ts` — quality/format are set ad hoc per usage (inconsistently). Static images live in `public/images/`; icons for the services grid are a custom `@nuxt/icon` collection (prefix `bl:`, sourced from `public/icons/svg/`) used alongside inline `mdi:*` icons.
- **Styling**: Tailwind, brand color is `brand-pink` (`#ee9f9f`) defined in `tailwind.config.js`. `Swiper` (the carousel library) powers the home page hero (`Index/SwiperComponent.vue`), with its own scoped CSS for nav/pagination.
- **Contact form** (`Contacts/ContactsMainComponent.vue`) is currently non-functional by design: `action="#"` and the submit button has `disabled` — there's no `server/api` route or handler wired up yet, so don't assume it posts anywhere.
- **Env vars**: `nuxt.config.ts` reads `process.env.BASE_URL` for both `runtimeConfig.public.BASE_URL` and `i18n.baseUrl` (falls back to `https://beautylife.md`). `app.vue`, separately, reads `process.env.SITE_URL` directly (not via `useRuntimeConfig()`) for `og:url` and the JSON-LD image URL. These are two different env var names for what's conceptually the same site URL — `.env.dev` only defines `SITE_URL`, so `BASE_URL` currently always falls through to its hardcoded default. Keep this in mind if either is touched.
- **Cookie consent**: `@dargmuesli/nuxt-cookie-control`, configured for the same three locales, rendered via `<CookieControl :locale="locale" />` in `app.vue`.
