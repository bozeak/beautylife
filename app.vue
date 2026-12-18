<script setup>
import FooterComponent from "./components/FooterComponent.vue";
import PostFooterComponent from "./components/PostFooterComponent.vue";
import { useHead, useI18n, useRuntimeConfig } from "#imports";
import { useRouteBaseName, useLocalePath } from "#i18n";

const i18nHead = useLocaleHead({ seo: { canonicalQueries: [] } });
const { locale, t } = useI18n();
const { public: { BASE_URL } } = useRuntimeConfig();
const { services: catalogue, serviceName, servicePath } = useServices();

// Service pages register their translated slugs with useSetI18nParams, which
// emits its own (correct) canonical/hreflang/og:url. The global head built
// here is evaluated before that and would only add stale duplicates.
const route = useRoute();
const routeBaseName = useRouteBaseName();
const localePath = useLocalePath();
const pageOwnsLocaleSeo = computed(() => routeBaseName(route) === "servicii-slug");

useHead(() => ({
  htmlAttrs: {
    lang: i18nHead.value.htmlAttrs.lang,
  },
  link: pageOwnsLocaleSeo.value ? [] : [...(i18nHead.value.link || [])],
  meta: pageOwnsLocaleSeo.value ? [] : [...(i18nHead.value.meta || [])],
}));

useHead(() => ({
  titleTemplate: (titleChunk) =>
    titleChunk ? `${titleChunk} · Beauty Life Salon` : "Beauty Life Salon",
  meta: [
    {
      name: "description",
      content: t("homeMetaDescription"),
    },
    { name: "theme-color", content: "#ee9f9f" },
    { name: "apple-mobile-web-app-status-bar-style", content: "#ee9f9f" },
    { name: "apple-mobile-web-app-capable", content: "yes" },
    { name: "mobile-web-app-capable", content: "yes" },
    { name: "viewport", content: "width=device-width, initial-scale=1" },
    { name: "author", content: "Beauty Life Salon" },
    { name: "robots", content: "index, follow" },
    // Open Graph
    { property: "og:site_name", content: "Beauty Life Salon" },
    { property: "og:title", content: "Beauty Life Salon" },
    {
      property: "og:description",
      content: t("homeMetaDescription"),
    },
    { property: "og:type", content: "website" },
    { property: "og:image", content: `${BASE_URL}/og-image.jpg` },
    // Twitter Card — most platforms that don't read Open Graph fall back to these
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: "Beauty Life Salon" },
    { name: "twitter:description", content: t("homeMetaDescription") },
    { name: "twitter:image", content: `${BASE_URL}/og-image.jpg` },
  ],
  link: [{ rel: "icon", type: "image/x-icon", href: "/favicon.ico" }],
  script: [
    {
      key: "ld-salon",
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BeautySalon",
        "@id": `${BASE_URL}/#salon`,
        inLanguage: locale.value,
        name: salon.name,
        url: BASE_URL,
        image: `${BASE_URL}/og-image.jpg`,
        logo: `${BASE_URL}/logo.svg`,
        address: {
          "@type": "PostalAddress",
          streetAddress: salon.street,
          addressLocality: salon.city,
          addressRegion: salon.district,
          addressCountry: salon.country,
        },
        geo: { "@type": "GeoCoordinates", ...salon.geo },
        hasMap: salon.mapsUrl,
        // Machine-readable entry point to the booking form (agents / Google).
        potentialAction: {
          "@type": "ReserveAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${BASE_URL}${localePath("/contacts")}#programare`,
            inLanguage: locale.value,
            actionPlatform: [
              "https://schema.org/DesktopWebPlatform",
              "https://schema.org/MobileWebPlatform",
            ],
          },
          result: { "@type": "Reservation", name: t("booking.heading") },
        },
        areaServed: { "@type": "City", name: salon.city },
        telephone: salon.phones[1].tel,
        email: salon.email,
        currenciesAccepted: "MDL",
        ...(minServicePrice() !== null && {
          priceRange: `${t("pricesPage.from", { price: minServicePrice() })}`,
        }),
        sameAs: Object.values(salon.social),
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: t("servicesSection.heading"),
          itemListElement: catalogue.map((s) => ({
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: serviceName(s),
              url: `${BASE_URL}${servicePath(s)}`,
            },
          })),
        },
        openingHoursSpecification: salon.hours.map((h) => ({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: h.days,
          opens: h.opens,
          closes: h.closes,
        })),
      }),
    },
  ],
}));
</script>
<template>
  <NavComponent />
  <main class="pt-[99px]">
    <NuxtPage />
  </main>
  <FooterComponent />
  <PostFooterComponent />
  <ClientOnly>
    <CookieControl :locale="locale" />
  </ClientOnly>
</template>
