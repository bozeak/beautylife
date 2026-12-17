<script setup>
import ContactsAddressBlock from "../Utils/ContactsAddressBlock.vue";
import BookingFormComponent from "../Utils/BookingFormComponent.vue";
</script>

<template>
  <section class="w-full">
    <div class="container mx-auto">
      <div class="my-20 mx-4 flex flex-col lg:flex-row gap-12">
        <div class="w-full lg:w-2/3">
          <div class="text-gray-600 mb-10">
            <p>{{ $t("contactsPage.p1") }}</p>
            <p>{{ $t("contactsPage.p2") }}</p>
          </div>
          <BookingFormComponent />
        </div>
        <div class="w-full lg:w-1/3">
          <h2 class="text-3xl font-bold">{{ $t("contactsPage.heading") }}</h2>
          <div class="flex flex-col gap-8 divide-y-2 divide-gray-200">
            <ContactsAddressBlock
              :title="$t('contactsPage.sidebar.address')"
              icon="mdi:map-marker"
            >
              <a
                class="text-gray-600 hover:text-brand-pink-dark text-lg"
                :href="salon.mapsUrl"
                target="_blank"
                rel="noopener"
                >{{ $t("contactsPage.sidebar.addressText") }}
              </a>
            </ContactsAddressBlock>
            <ContactsAddressBlock
              :title="$t('contactsPage.sidebar.phone')"
              icon="mdi:phone"
            >
              <span class="text-lg text-gray-600">
                <template v-for="(p, i) in salon.phones" :key="p.tel">
                  <span v-if="i" class="pr-1">, </span>
                  <a class="hover:text-brand-pink-dark" :href="`tel:${p.tel}`">{{
                    p.display
                  }}</a>
                </template>
              </span>
            </ContactsAddressBlock>
            <ContactsAddressBlock
              :title="$t('contactsPage.sidebar.email')"
              icon="mdi:email-outline"
            >
              <a
                class="text-gray-600 hover:text-brand-pink-dark text-lg"
                :href="`mailto:${salon.email}`"
                >{{ salon.email }}</a
              >
            </ContactsAddressBlock>
            <ContactsAddressBlock
              :title="$t('contactsPage.sidebar.workingHours.heading')"
              icon="mdi:clock-time-four-outline"
            >
              <div class="text-gray-600 text-lg">
                <p v-for="h in salon.hours" :key="h.labelKey">
                  {{ $t(`hours.${h.labelKey}`) }}: {{ h.opens }} – {{ h.closes }}
                </p>
              </div>
            </ContactsAddressBlock>
            <div v-if="salon.reviewUrl" class="pt-6">
              <a
                :href="salon.reviewUrl"
                target="_blank"
                rel="noopener"
                class="inline-flex items-center gap-2 text-brand-pink-dark font-semibold"
              >
                <Icon name="mdi:star" size="22" />{{ $t("reviewCta") }}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
