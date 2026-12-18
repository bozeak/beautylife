<script setup>
// Catch-all: unknown URLs must answer 404, not the home page (soft-404).
throw createError({ statusCode: 404, statusMessage: "Page not found", fatal: true });
</script>

<template>
  <div />
</template>
