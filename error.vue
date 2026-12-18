<script setup>
import FooterComponent from "./components/FooterComponent.vue";
import PostFooterComponent from "./components/PostFooterComponent.vue";
import { useLocalePath } from "#i18n";

const props = defineProps({
  error: { type: Object, required: true },
});

const { t } = useI18n();
const localePath = useLocalePath();
const is404 = computed(() => props.error?.statusCode === 404);

useHead(() => ({
  title: is404.value ? t("notFound.title") : String(props.error?.statusCode || "Error"),
  meta: [{ name: "robots", content: "noindex" }],
}));
</script>

<template>
  <NavComponent />
  <main class="pt-[99px]">
    <section class="container mx-auto px-4 py-24 text-center">
      <p class="text-7xl font-bold text-brand-pink">{{ error.statusCode }}</p>
      <h1 class="text-3xl font-bold mt-4">
        {{ is404 ? $t("notFound.title") : error.statusMessage }}
      </h1>
      <p v-if="is404" class="text-gray-600 mt-4">{{ $t("notFound.text") }}</p>
      <div class="flex flex-wrap justify-center gap-4 mt-10">
        <button
          class="bg-brand-pink-dark text-white px-6 py-3 rounded-full font-semibold"
          @click="clearError({ redirect: localePath('/') })"
        >
          {{ $t("notFound.home") }}
        </button>
        <button
          class="border-2 border-brand-pink-dark text-brand-pink-dark px-6 py-3 rounded-full font-semibold"
          @click="clearError({ redirect: localePath('preturi') })"
        >
          {{ $t("prices") }}
        </button>
      </div>
    </section>
  </main>
  <FooterComponent />
  <PostFooterComponent />
</template>
