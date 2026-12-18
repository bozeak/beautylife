<template>
  <div class="flex gap-2 md:gap-4 items-center">
    <NuxtLink
      v-for="locale in locales"
      :key="locale.code"
      :to="hrefFor(locale.code)"
      class="px-2 py-1 rounded text-sm font-semibold transition-colors duration-150"
      :class="{
        'bg-brand-pink-dark text-white': $i18n.locale === locale.code,
        'text-gray-700 hover:bg-brand-pink/20': $i18n.locale !== locale.code,
      }"
    >
      {{ locale.label }}
    </NuxtLink>
  </div>
</template>

<script setup>
import { useRoute } from "vue-router";
import { useLocalePath, useSwitchLocalePath, useRouteBaseName } from "#i18n";

const locales = [
  { code: "ro", label: "Ro" },
  { code: "ru", label: "Ру" },
  { code: "en", label: "En" },
];

const route = useRoute();
const localePath = useLocalePath();
const switchLocalePath = useSwitchLocalePath();
const routeBaseName = useRouteBaseName();

// Service pages have a different slug per language. The page itself only
// registers them (useSetI18nParams) after this component has rendered, so
// resolve the translated slug here from the shared service catalogue.
const hrefFor = (code) => {
  if (routeBaseName(route) === "servicii-slug") {
    const service = services.find((s) =>
      Object.values(s.slugs).includes(route.params.slug),
    );
    if (service) {
      return localePath({ name: "servicii-slug", params: { slug: service.slugs[code] } }, code);
    }
  }
  return switchLocalePath(code);
};
</script>
