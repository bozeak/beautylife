<template>
  <section class="w-full py-16">
    <div class="container mx-auto">
      <div class="flex flex-col items-center justify-center">
        <h2 class="text-3xl font-bold text-center">
          {{ $t("servicesSection.heading") }}
        </h2>
        <div class="bg-brand-pink w-[100px] h-0.5 m-auto my-6" />
        <p class="text-lg text-center mb-8 px-4 w-full md:w-2/4">
          {{ $t("servicesSection.description") }}
        </p>
        <div
          class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 md:gap-4 lg:gap-6"
        >
          <NuxtLink
            v-for="(service, i) in services"
            :key="service.id"
            :to="servicePath(service)"
            class="group bg-white p-12 min-h-[300px] transition-transform duration-900 ease-in-out hover:scale-110 hover:shadow-xl"
          >
            <div class="flex flex-col items-center mb-4 justify-center text-center">
              <div class="w-24 h-22 mb-3 bg-gray-50 rounded-full">
                <Icon :name="service.icon" class="w-20 h-20 mb-3 text-brand-pink" />
              </div>
              <h3 class="text-xl font-semibold">{{ $t(`services.${i}.name`) }}</h3>
              <p>{{ $t(`services.${i}.description`) }}</p>
              <span
                class="mt-4 text-brand-pink-dark font-semibold group-hover:underline"
                >{{ $t("details") }} →</span
              >
            </div>
          </NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
const { services, servicePath } = useServices();
</script>
