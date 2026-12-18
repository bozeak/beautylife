<script setup>
import SwiperComponent from "~/components/Index/SwiperComponent.vue";
import HeroInfoComponent from "~/components/Index/HeroInfoComponent.vue";
import WhyChooseUsComponent from "~/components/Index/WhyChooseUsComponent.vue";
import ServicesComponent from "~/components/Index/ServicesComponent.vue";
import OurSalonComponent from "~/components/Index/OurSalonComponent.vue";
import MapComponent from "~/components/Index/MapComponent.vue";

const { t } = useI18n();

useHead(() => ({
  title: t("homeTitle"),
  meta: [
    { property: "og:title", content: `${t("homeTitle")} · Beauty Life Salon` },
    { name: "twitter:title", content: `${t("homeTitle")} · Beauty Life Salon` },
  ],
}));
</script>
<template>
  <SwiperComponent />
  <HeroInfoComponent />
  <WhyChooseUsComponent />
  <ServicesComponent />
  <OurSalonComponent />
  <MapComponent />
</template>
