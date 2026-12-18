<template>
  <section class="bg-gray-100 text-center py-6 px-4">
    <address class="not-italic text-gray-700 text-sm mb-2">
      Beauty Life Salon ·
      <a :href="salon.mapsUrl" target="_blank" rel="noopener" class="hover:text-brand-pink-dark">{{
        $t("addressFull")
      }}</a>
      ·
      <a :href="`tel:${salon.phones[0].tel}`" class="hover:text-brand-pink-dark">{{
        salon.phones[0].display
      }}</a>
    </address>
    <div class="text-gray-600 text-sm">"VIX Angels" SRL © 2025</div>
  </section>
</template>
