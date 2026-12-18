<script setup>
import ImageHeaderComponent from "~/components/Contacts/ImageHeaderComponent.vue";
import BreadCrumbsComponent from "~/components/Contacts/BreadCrumbsComponent.vue";
import BookingFormComponent from "~/components/Utils/BookingFormComponent.vue";
import { useLocalePath } from "#i18n";

definePageMeta({
  i18n: {
    paths: {
      ro: "/servicii/[slug]",
      ru: "/uslugi/[slug]",
      en: "/services/[slug]",
    },
  },
});

const route = useRoute();
const { t, tm, locale } = useI18n();
const localePath = useLocalePath();
const { public: { BASE_URL } } = useRuntimeConfig();
const { services, serviceName, servicePath, formatPrice } = useServices();

const service = findServiceBySlug(route.params.slug, locale.value);
if (!service) {
  throw createError({ statusCode: 404, statusMessage: "Page not found", fatal: true });
}

// Lets the language switcher link to the translated slug.
const setI18nParams = useSetI18nParams();
setI18nParams(
  Object.fromEntries(Object.entries(service.slugs).map(([loc, slug]) => [loc, { slug }])),
);

const key = `servicePages.${service.id}`;
const name = computed(() => serviceName(service));
const intro = computed(() => tm(`${key}.intro`).map((_, i) => t(`${key}.intro.${i}`)));
const faq = computed(() =>
  tm("serviceFaq.items").map((_, i) => ({
    q: t(`serviceFaq.items.${i}.q`, { service: name.value.toLowerCase() }),
    a: t(`serviceFaq.items.${i}.a`),
  })),
);
const others = services.filter((s) => s !== service);
const pricedItems = service.prices.filter((p) => typeof p.from === "number");

useHead(() => ({
  title: t(`${key}.title`),
  meta: [
    { name: "description", content: t(`${key}.metaDescription`) },
    { property: "og:title", content: `${t(`${key}.title`)} · Beauty Life Salon` },
    { property: "og:description", content: t(`${key}.metaDescription`) },
    { name: "twitter:title", content: `${t(`${key}.title`)} · Beauty Life Salon` },
    { name: "twitter:description", content: t(`${key}.metaDescription`) },
  ],
  script: [
    {
      key: "ld-faq",
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.value.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      }),
    },
    {
      key: "ld-service",
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Service",
        name: name.value,
        serviceType: name.value,
        description: t(`${key}.metaDescription`),
        url: `${BASE_URL}${servicePath(service)}`,
        provider: { "@id": `${BASE_URL}/#salon` },
        areaServed: { "@type": "City", name: salon.city },
        ...(pricedItems.length && {
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: name.value,
            itemListElement: pricedItems.map((p) => ({
              "@type": "Offer",
              itemOffered: { "@type": "Service", name: t(`priceItems.${p.key}`) },
              priceSpecification: {
                "@type": "PriceSpecification",
                minPrice: p.from,
                priceCurrency: "MDL",
              },
            })),
          },
        }),
      }),
    },
  ],
}));

useBreadcrumbSchema(() => [
  { label: t("main"), to: localePath("/") },
  { label: t("prices"), to: localePath("preturi") },
  { label: name.value, to: servicePath(service) },
]);
</script>

<template>
  <ImageHeaderComponent :title="$t(`${key}.h1`)" />
  <BreadCrumbsComponent
    :items="[
      { label: $t('prices'), to: localePath('preturi') },
      { label: name, to: servicePath(service) },
    ]"
  />

  <section class="container mx-auto px-4 my-16 flex flex-col lg:flex-row gap-12">
    <div class="w-full lg:w-2/3">
      <div class="flex items-center gap-4 mb-6">
        <Icon :name="service.icon" class="w-16 h-16 text-brand-pink shrink-0" />
        <h2 class="text-3xl font-bold">{{ name }}</h2>
      </div>
      <p v-for="(p, i) in intro" :key="i" class="text-gray-700 text-lg mb-4">{{ p }}</p>

      <h2 class="text-2xl font-bold mt-12 mb-4">{{ $t("servicePage.pricesHeading") }}</h2>
      <table class="w-full text-left border-collapse">
        <thead class="sr-only">
          <tr>
            <th>{{ $t("pricesPage.service") }}</th>
            <th>{{ $t("pricesPage.price") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in service.prices" :key="p.key" class="border-b border-gray-200">
            <td class="py-3 pr-4">{{ $t(`priceItems.${p.key}`) }}</td>
            <td class="py-3 text-right font-semibold whitespace-nowrap">
              {{ formatPrice(p.from) }}
            </td>
          </tr>
        </tbody>
      </table>
      <p class="text-sm text-gray-600 mt-3">{{ $t("servicePage.pricesNote") }}</p>

      <div class="mt-14">
        <BookingFormComponent :service-id="service.id" />
      </div>

      <h2 class="text-2xl font-bold mt-14 mb-4">{{ $t("serviceFaq.heading") }}</h2>
      <details
        v-for="(item, i) in faq"
        :key="i"
        class="border-b border-gray-200 py-4 group"
        :open="i === 0"
      >
        <summary class="font-semibold cursor-pointer">{{ item.q }}</summary>
        <p class="text-gray-700 mt-2">{{ item.a }}</p>
      </details>
    </div>

    <aside class="w-full lg:w-1/3 flex flex-col gap-10">
      <div class="bg-gray-50 rounded-2xl p-6">
        <h2 class="text-xl font-bold mb-4">{{ $t("servicePage.where") }}</h2>
        <a
          :href="salon.mapsUrl"
          target="_blank"
          rel="noopener"
          class="flex gap-2 mb-3 hover:text-brand-pink-dark"
        >
          <Icon name="mdi:map-marker" size="22" class="text-brand-pink-dark shrink-0" />
          {{ $t("addressFull") }}
        </a>
        <div class="flex gap-2 mb-3">
          <Icon
            name="mdi:clock-time-four-outline"
            size="22"
            class="text-brand-pink-dark shrink-0"
          />
          <div>
            <p v-for="h in salon.hours" :key="h.labelKey">
              {{ $t(`hours.${h.labelKey}`) }}: {{ h.opens }} – {{ h.closes }}
            </p>
          </div>
        </div>
        <a :href="`tel:${salon.phones[1].tel}`" class="flex gap-2 hover:text-brand-pink-dark">
          <Icon name="mdi:phone" size="22" class="text-brand-pink-dark shrink-0" />
          {{ salon.phones[1].display }}
        </a>
        <a
          href="#programare"
          class="block text-center mt-6 bg-brand-pink-dark text-white px-5 py-2.5 rounded-full font-semibold hover:opacity-90"
          >{{ $t("servicePage.bookCta") }}</a
        >
      </div>

      <div>
        <h2 class="text-xl font-bold mb-4">{{ $t("servicePage.otherServices") }}</h2>
        <ul class="flex flex-col gap-3">
          <li v-for="s in others" :key="s.id">
            <NuxtLink
              :to="servicePath(s)"
              class="flex items-center gap-3 text-gray-700 hover:text-brand-pink-dark"
            >
              <Icon :name="s.icon" class="w-8 h-8 text-brand-pink" />
              {{ serviceName(s) }}
            </NuxtLink>
          </li>
        </ul>
      </div>
    </aside>
  </section>
</template>
