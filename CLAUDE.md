# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Beauty Life Salon — a marketing/brochure site (Nuxt 4, statically generated) for a beauty salon in Chișinău (Botanica), Moldova. Pages: home, prices, one page per service (6), contacts, plus a real 404 page. Content is driven by i18n JSON and two data files; no backend.

## Commands

Package manager is npm (`package-lock.json` present). Node version is pinned in `.nvmrc` (22).

```bash
npm run dev        # start dev server on http://localhost:3000 (--host, so also reachable on LAN)
npm run build      # production build (SSR)
npm run generate   # static site generation → .output/public (what gets deployed)
npm run preview    # preview a production build locally
npm run lint       # eslint . (ignores .github, .output, .nuxt, dist, deploy)
npm run verify     # sanity-check a generated site (scripts/verify-build.mjs); run after generate
```

There are no unit tests for the app. The deployment tooling has its own tests (see Deployment).

## Architecture

- **Nuxt 4** (`app.vue` as the root shell, `error.vue` for errors) + **Vue 3** + **Tailwind CSS**. Plain JS throughout (`<script setup>`).
- **Routing**: `pages/index.vue`, `pages/contacts.vue`, `pages/preturi.vue` (prices; `/ceny` ru, `/prices` en), `pages/servicii/[slug].vue` (service pages; `/servicii/…` ro, `/ru/uslugi/…`, `/en/services/…`) and `pages/[...slug].vue` (throws a 404 so unknown URLs are real 404s). Localized paths use `definePageMeta({ i18n: { paths } })` (i18n v10; `defineI18nRoute` is deprecated). `router.options.strict: true` is set in `nuxt.config.ts`. The project keeps the Nuxt 3 flat layout (no `app/` dir); sitemap hreflang for the translated service slugs is generated from `utils/services.js` in `nuxt.config.ts` (`sitemap.urls`).
- **i18n** (`@nuxtjs/i18n`): locales `ro` (default), `ru`, `en`, translations in `i18n/locales/{ro,ru,en}.json` (kept in parallel — same keys across all three). `prefix_except_default`: `ro` has no prefix, `/ru/…` and `/en/…` do. Links use `useLocalePath()`; route names are `preturi` and `servicii-slug`. `LangSwitcherComponent.vue` resolves service slugs itself (the page registers its translated slugs with `useSetI18nParams` only after the switcher has rendered).
- **Single sources of truth**: `utils/salon.js` (address, phones, hours, social, maps/review links, rating — auto-imported; fields marked `TODO(salon)` need real values) and `utils/services.js` (6 services, per-locale slugs, price lists; `from: null` renders "on request"). Service names/texts are in the locale files under `services`, `servicePages.<id>`, `priceItems`. `composables/useServices.js` wraps them for components. They feed the JSON-LD, the hero info strip, footer, contacts page, `llms.txt` and prerender routes — change data there, not in templates.
- **`app.vue`** owns global `useHead()`: `<html lang>`, hreflang/canonical/`og:url` from `useLocaleHead()` (skipped on service pages, which emit their own via `useSetI18nParams`), default meta/OG/Twitter tags, and the `BeautySalon` JSON-LD (incl. `ReserveAction`). Pages add their own title/description/OG; service pages add `Service` + `FAQPage` + `BreadcrumbList` JSON-LD (`composables/useBreadcrumbs.js`).
- **Components**: `components/Index/` (home sections incl. `HeroInfoComponent`), `components/Contacts/` (`ImageHeader`, `BreadCrumbs` — accepts an `items` prop, `ContactsMain`), `components/Utils/` (`BookingFormComponent`, `ContactsAddressBlock`), shell components at the top level. Match the import style (explicit vs auto-import) of the file you edit.
- **Booking form** (`Utils/BookingFormComponent.vue`, used on `/contacts#programare` and every service page): no backend. It builds a localized message and opens WhatsApp/Viber (`salonMessengerLinks` in `utils/salon.js`); time slots come from the salon hours. Anti-bot protection is intentionally absent: nothing is posted anywhere.
- **Tracking & consent**: `plugins/analytics.client.js` loads GA4 / Google Ads / Meta Pixel only after consent (`@dargmuesli/nuxt-cookie-control`; cookie ids `analytics` and `marketing` are declared in `nuxt.config.ts`). IDs come from `runtimeConfig.public` (`gaId`, `googleAdsId`, `googleAdsLeadLabel`, `metaPixelId`; override with `NUXT_PUBLIC_*` env vars at build time). `trackLead()` (`composables/useTrack.js`) records calls, WhatsApp/Viber clicks and bookings.
- **`/llms.txt`**: written into the output by a Nitro hook in `nuxt.config.ts` (`scripts/llms-txt.mjs`) from the same data files. It is *not* a prerendered route — that breaks `@nuxtjs/sitemap`.
- **Env vars**: `BASE_URL` (default `https://beautylife.md`) drives `runtimeConfig.public.BASE_URL`, `i18n.baseUrl`, canonical/OG URLs, the sitemap and `llms.txt`; the deploy workflow sets it per environment. `SITE_URL` is no longer used.
- **Images**: `@nuxt/image` (`<NuxtImg>`), global webp/quality defaults in `nuxt.config.ts`; static images in `public/images/`; services icons are a custom `@nuxt/icon` collection (prefix `bl:`, `public/icons/svg/`) used with `mdi:*` icons.
- **Styling**: Tailwind; brand colors `brand-pink` (`#ee9f9f`, decorative) and `brand-pink-dark` (`#a8243a`, for text/buttons — passes contrast). `assets/css/tailwind.css` also holds the `.select-arrow` class for custom dropdown arrows. `Swiper` powers the home hero.

## Deployment

Merge to `staging` → staging.beautylife.md; merge to `main` → beautylife.md (plus an automatic `vYYYY.MM.DD.N` tag and GitHub Release). GitHub Actions builds the site (never the server), uploads it as an immutable release, swaps a symlink atomically, smoke-tests it and rolls back on failure. Full guide: `docs/DEPLOYMENT.md`; one-time server setup: `deploy/README.md`.

- `.github/workflows/{ci,deploy,rollback}.yml`, composite action `.github/actions/ssh-gate`.
- `deploy/` is the source of truth for the VPS: `nginx/default.conf` (real 404s, headers, caching, staging auth), `caddy/beautylife.caddy`, `compose.yml`, `bin/deploy-gate` (the only command the CI SSH key may run).
- Tests for the tooling (need Docker for the last two): `bash deploy/bin/test-deploy-gate.sh`, `bash deploy/bin/test-nginx.sh`, `bash deploy/bin/test-ssh-gate.sh`; `scripts/smoke-test.sh <url>` checks a live site.
- Hosting: Cloudflare → Caddy (shared with other projects) → nginx container. The VPS config is edited in place (single-file bind mounts) and Caddy is only ever *reloaded*. Don't change the server without the user's explicit OK.
