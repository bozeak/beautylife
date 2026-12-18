<script setup>
import ImageHeaderComponent from "~/components/Contacts/ImageHeaderComponent.vue";
import BreadCrumbsComponent from "~/components/Contacts/BreadCrumbsComponent.vue";
import ContactsMainComponent from "~/components/Contacts/ContactsMainComponent.vue";
import { useHead } from "#imports";
import { useLocalePath } from "#i18n";

const { t } = useI18n();
const localePath = useLocalePath();

useHead(() => ({
  title: t("contacts"),
  meta: [
    { name: "description", content: t("contactsMetaDescription") },
    { property: "og:title", content: `${t("contacts")} · Beauty Life Salon` },
    { property: "og:description", content: t("contactsMetaDescription") },
  ],
}));

useBreadcrumbSchema(() => [
  { label: t("main"), to: localePath("/") },
  { label: t("contacts"), to: localePath("/contacts") },
]);
</script>

<template>
  <ImageHeaderComponent />
  <BreadCrumbsComponent />
  <ContactsMainComponent />
</template>
