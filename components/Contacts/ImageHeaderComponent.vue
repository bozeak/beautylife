<template>
  <section class="relative w-full h-64 md:h-72 flex items-center overflow-hidden">
    <NuxtImg
      src="/images/contact-banner.jpeg"
      alt=""
      class="absolute inset-0 w-full h-full object-cover z-0 object-position-mobile"
      format="webp"
      quality="80"
      width="1536"
      height="244"
      sizes="100vw sm:100vw"
      aria-hidden="true"
      priority
    />
    <div class="container md:mx-auto mx-4 relative z-10 flex items-center h-full">
      <h1
        class="text-3xl md:text-4xl md:mx-4 font-bold px-6 py-4 bg-white bg-opacity-45 rounded-2xl shadow-lg backdrop-blur-sm transition-all duration-500 ease-in-out"
      >
        {{ title || $t("contacts") }}
      </h1>
    </div>
  </section>
</template>

<script setup>
defineProps({
  title: { type: String, default: "" },
});
</script>

<style scoped>
.object-position-mobile {
  object-position: right;
}
@media (min-width: 768px) {
  .object-position-mobile {
    object-position: center;
  }
}
</style>
