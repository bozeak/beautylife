<script setup>
import ImageHeaderComponent from "~/components/Contacts/ImageHeaderComponent.vue";
import BreadCrumbsComponent from "~/components/Contacts/BreadCrumbsComponent.vue";
import { useLocalePath } from "#i18n";

definePageMeta({
  i18n: {
    paths: { ro: "/preturi", ru: "/ceny", en: "/prices" },
  },
});

const { t } = useI18n();
const localePath = useLocalePath();
const { services, serviceName, servicePath, formatPrice } = useServices();

useHead(() => ({
  title: t("pricesPage.title"),
  meta: [
    { name: "description", content: t("pricesPage.metaDescription") },
    { property: "og:title", content: `${t("pricesPage.title")} · Beauty Life Salon` },
    { property: "og:description", content: t("pricesPage.metaDescription") },
    { name: "twitter:title", content: `${t("pricesPage.title")} · Beauty Life Salon` },
    { name: "twitter:description", content: t("pricesPage.metaDescription") },
  ],
}));

useBreadcrumbSchema(() => [
  { label: t("main"), to: localePath("/") },
  { label: t("prices"), to: localePath("preturi") },
]);
</script>

<template>
  <ImageHeaderComponent :title="$t('pricesPage.h1')" />
  <BreadCrumbsComponent :items="[{ label: $t('prices'), to: localePath('preturi') }]" />

  <section class="container mx-auto px-4 my-16 max-w-4xl">
    <p class="text-lg text-gray-700 mb-12">{{ $t("pricesPage.intro") }}</p>

    <div v-for="s in services" :key="s.id" class="mb-14">
      <div class="flex items-center justify-between gap-4 mb-4">
        <h2 class="flex items-center gap-3 text-2xl font-bold">
          <Icon :name="s.icon" class="w-10 h-10 text-brand-pink" />
          <NuxtLink :to="servicePath(s)" class="hover:text-brand-pink-dark">{{
            serviceName(s)
          }}</NuxtLink>
        </h2>
        <NuxtLink
          :to="servicePath(s)"
          class="hidden sm:inline text-sm text-brand-pink-dark font-semibold hover:underline whitespace-nowrap"
          >{{ $t("pricesPage.more") }} →</NuxtLink
        >
      </div>
      <table class="w-full text-left border-collapse">
        <thead class="sr-only">
          <tr>
            <th>{{ $t("pricesPage.service") }}</th>
            <th>{{ $t("pricesPage.price") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in s.prices" :key="p.key" class="border-b border-gray-200">
            <td class="py-3 pr-4">{{ $t(`priceItems.${p.key}`) }}</td>
            <td class="py-3 text-right font-semibold whitespace-nowrap">
              {{ formatPrice(p.from) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="text-center">
      <NuxtLink
        :to="localePath({ path: '/contacts', hash: '#programare' })"
        class="inline-block bg-brand-pink-dark text-white px-8 py-3 rounded-full font-semibold hover:opacity-90"
        >{{ $t("book") }}</NuxtLink
      >
    </div>
  </section>
</template>
