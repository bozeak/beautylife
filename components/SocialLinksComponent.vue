<template>
  <ul class="items-center gap-4">
    <li>
      <a
        href="https://www.facebook.com/SalonBL/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Facebook"
        class="text-brand-pink hover:text-brand-pink-dark transition-colors"
      >
        <Icon name="simple-icons:facebook" :size="iconSize" />
      </a>
    </li>
    <li>
      <a
        href="https://www.instagram.com/beautylife_salon.md/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Instagram"
        class="text-brand-pink hover:text-brand-pink-dark transition-colors"
      >
        <Icon name="simple-icons:instagram" :size="iconSize" />
      </a>
    </li>
    <li>
      <a
        href="https://wa.me/37378560506"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp"
        class="text-brand-pink hover:text-brand-pink-dark transition-colors"
      >
        <Icon name="simple-icons:whatsapp" :size="iconSize" />
      </a>
    </li>
    <li>
      <a
        href="viber://chat?number=%2B37378560506"
        aria-label="Viber"
        class="text-brand-pink hover:text-brand-pink-dark transition-colors"
      >
        <Icon name="simple-icons:viber" :size="iconSize" />
      </a>
    </li>
    <li>
      <a
        href="tel:+37378560506"
        aria-label="Telefon"
        class="text-brand-pink hover:text-brand-pink-dark transition-colors"
      >
        <Icon name="mdi:phone" :size="iconSize" />
      </a>
    </li>
  </ul>
</template>

<script setup>
defineProps({
  iconSize: {
    type: [Number, String],
    default: 20,
  },
});
</script>
