<script setup>
import ImageHeaderComponent from "~/components/Contacts/ImageHeaderComponent.vue";
import BreadCrumbsComponent from "~/components/Contacts/BreadCrumbsComponent.vue";
import ContactsMainComponent from "~/components/Contacts/ContactsMainComponent.vue";
import { useHead, useRuntimeConfig } from "#imports";
import { useLocalePath } from "#i18n";

const { t } = useI18n();
const localePath = useLocalePath();
const { public: { BASE_URL } } = useRuntimeConfig();

useHead({
  title: t("contacts"),
  meta: [
    {
      name: "description",
      content: t("contactsMetaDescription"),
    },
  ],
  script: [
    {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: t("main"),
            item: `${BASE_URL}${localePath("/")}`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: t("contacts"),
            item: `${BASE_URL}${localePath("/contacts")}`,
          },
        ],
      }),
    },
  ],
});
</script>

<template>
  <ImageHeaderComponent />
  <BreadCrumbsComponent />
  <ContactsMainComponent />
</template>
