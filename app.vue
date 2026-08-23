<script setup>
import FooterComponent from "./components/FooterComponent.vue";
import PostFooterComponent from "./components/PostFooterComponent.vue";
import { useHead, useI18n, useRuntimeConfig } from "#imports";

const i18nHead = useLocaleHead({ seo: { canonicalQueries: [] } });
const { locale, t } = useI18n();
const { public: { BASE_URL } } = useRuntimeConfig();

const serviceCatalog = Array.from({ length: 6 }, (_, i) => ({
  "@type": "Offer",
  itemOffered: {
    "@type": "Service",
    name: t(`services.${i}.name`),
    description: t(`services.${i}.description`),
  },
}));

useHead(() => ({
  htmlAttrs: {
    lang: i18nHead.value.htmlAttrs.lang,
  },
  link: [...(i18nHead.value.link || [])],
  meta: [...(i18nHead.value.meta || [])],
}));

useHead({
  titleTemplate: (titleChunk) =>
    titleChunk ? `${titleChunk} · Beauty Life Salon` : "Beauty Life Salon",
  meta: [
    {
      name: "description",
      content: t("homeMetaDescription"),
    },
    // { name: "keywords", content: t("contactsMetaKeywords") },
    { name: "theme-color", content: "#ee9f9f" },
    { name: "apple-mobile-web-app-status-bar-style", content: "#ee9f9f" },
    { name: "apple-mobile-web-app-capable", content: "yes" },
    { name: "mobile-web-app-capable", content: "yes" },
    { name: "viewport", content: "width=device-width, initial-scale=1" },
    { name: "author", content: "Beauty Life Salon" },
    { name: "robots", content: "index, follow" },
    // Open Graph
    { property: "og:title", content: "Beauty Life Salon" },
    {
      property: "og:description",
      content: t("homeMetaDescription"),
    },
    { property: "og:type", content: "website" },
    { property: "og:url", content: BASE_URL },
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
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BeautySalon",
        inLanguage: locale.value,
        name: "Beauty Life Salon",
        image: `${BASE_URL}/og-image.jpg`,
        address: {
          "@type": "PostalAddress",
          streetAddress: "bd. Cuza Vodă 41",
          addressLocality: "Chișinău",
          addressCountry: "MD",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: 46.9756922,
          longitude: 28.8516691,
        },
        telephone: "+373 785 60 506",
        sameAs: [
          "https://www.facebook.com/SalonBL/",
          "https://www.instagram.com/beautylife_salon.md/",
        ],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: t("servicesSection.heading"),
          itemListElement: serviceCatalog,
        },
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: [
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
            ],
            opens: "08:00",
            closes: "20:00",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: "Sunday",
            opens: "09:00",
            closes: "17:00",
          },
        ],
      }),
    },
    {
      src: "https://www.googletagmanager.com/gtag/js?id=G-KQBJLQW2HS",
      async: true,
    },
    {
      children: `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', 'G-KQBJLQW2HS');
      `,
    },
  ],
});
</script>
<template>
  <NavComponent />
  <main class="pt-[99px]">
    <NuxtPage />
  </main>
  <FooterComponent />
  <PostFooterComponent />
  <CookieControl :locale="locale" />
</template>
