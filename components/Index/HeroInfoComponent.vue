<template>
  <section class="w-full bg-white border-b" :aria-label="$t('homeTitle')">
    <div
      class="container mx-auto px-4 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-center"
    >
      <a
        :href="salon.mapsUrl"
        target="_blank"
        rel="noopener"
        class="flex items-start gap-3 group"
      >
        <Icon name="mdi:map-marker" size="28" class="text-brand-pink-dark shrink-0" />
        <span>
          <span class="block text-sm text-gray-600">{{ $t("hero.address") }}</span>
          <span class="font-semibold group-hover:text-brand-pink-dark">{{
            $t("addressFull")
          }}</span>
        </span>
      </a>

      <div class="flex items-start gap-3">
        <Icon
          name="mdi:clock-time-four-outline"
          size="28"
          class="text-brand-pink-dark shrink-0"
        />
        <span>
          <span class="block text-sm text-gray-600">{{ $t("contactsPage.sidebar.workingHours.heading") }}</span>
          <span v-for="h in salon.hours" :key="h.labelKey" class="block font-semibold">
            {{ $t(`hours.${h.labelKey}`) }}: {{ h.opens }} – {{ h.closes }}
          </span>
        </span>
      </div>

      <NuxtLink :to="localePath('preturi')" class="flex items-start gap-3 group">
        <Icon name="mdi:tag-outline" size="28" class="text-brand-pink-dark shrink-0" />
        <span>
          <span class="block text-sm text-gray-600">{{ $t("hero.prices") }}</span>
          <span class="font-semibold group-hover:text-brand-pink-dark">{{
            minPrice !== null ? $t("hero.pricesFrom", { price: minPrice }) : $t("hero.seePrices")
          }}</span>
        </span>
      </NuxtLink>

      <div class="flex flex-col gap-2">
        <NuxtLink
          :to="localePath({ path: '/contacts', hash: '#programare' })"
          class="text-center bg-brand-pink-dark text-white px-5 py-2.5 rounded-full font-semibold hover:opacity-90"
          >{{ $t("book") }}</NuxtLink
        >
        <a
          :href="`tel:${salon.phones[1].tel}`"
          class="text-center border-2 border-brand-pink-dark text-brand-pink-dark px-5 py-2 rounded-full font-semibold hover:bg-brand-pink-dark hover:text-white transition-colors"
          >{{ $t("hero.call") }} · {{ salon.phones[1].display }}</a
        >
      </div>
    </div>
    <div class="container mx-auto px-4 pb-5 -mt-1">
      <a
        :href="salon.mapsUrl"
        target="_blank"
        rel="noopener"
        class="inline-flex items-center gap-1 text-sm text-gray-700 hover:text-brand-pink-dark"
      >
        <Icon name="mdi:star" size="18" class="text-amber-500" />
        <template v-if="salon.googleRating">{{
          $t("hero.rating", salon.googleRating)
        }}</template>
        <template v-else>{{ $t("hero.reviewsLink") }}</template>
      </a>
    </div>
  </section>
</template>

<script setup>
import { useLocalePath } from "#i18n";

const localePath = useLocalePath();
const { minPrice } = useServices();
</script>
