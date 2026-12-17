<template>
  <nav aria-label="Breadcrumb" class="w-full h-[77px] bg-gray-50">
    <div class="container mx-auto h-full flex items-center">
      <ol class="mx-4 flex flex-row flex-wrap items-center line-height-1">
        <li class="text-brand-pink-dark text-[16px]">
          <NuxtLink :to="localePath('/')">{{ $t("main") }}</NuxtLink>
        </li>
        <template v-for="(item, i) in trail" :key="item.to">
          <li class="text-gray-600 text-[16px] mx-2.5" aria-hidden="true">
            <Icon name="mdi:chevron-right" size="18" class="mb-[-4px]" />
          </li>
          <li class="text-[16px]">
            <span
              v-if="i === trail.length - 1"
              class="text-gray-600"
              aria-current="page"
              >{{ item.label }}</span
            >
            <NuxtLink v-else :to="item.to" class="text-brand-pink-dark">{{
              item.label
            }}</NuxtLink>
          </li>
        </template>
      </ol>
    </div>
  </nav>
</template>

<script setup>
import { computed } from "vue";
import { useLocalePath } from "#i18n";

// Items after "home": [{ label, to }]. Defaults to the contacts page.
const props = defineProps({
  items: { type: Array, default: null },
});

const { t } = useI18n();
const localePath = useLocalePath();
const trail = computed(
  () => props.items || [{ label: t("contacts"), to: localePath("/contacts") }],
);
</script>
