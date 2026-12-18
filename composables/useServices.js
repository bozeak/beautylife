import { computed } from "vue";
import { useI18n, useLocalePath } from "#imports";

/** Localized helpers around utils/services.js. */
export function useServices() {
  const { t, locale } = useI18n();
  const localePath = useLocalePath();

  // Home cards and service names share the `services[i]` i18n array, which is
  // in the same order as utils/services.js.
  const serviceName = (service) =>
    t(`services.${services.indexOf(service)}.name`);

  const servicePath = (service, targetLocale = locale.value) =>
    localePath(
      { name: "servicii-slug", params: { slug: service.slugs[targetLocale] } },
      targetLocale,
    );

  const formatPrice = (from) =>
    typeof from === "number"
      ? t("pricesPage.from", { price: from })
      : t("pricesPage.onRequest");

  const minPrice = computed(() => minServicePrice());

  return { services, serviceName, servicePath, formatPrice, minPrice };
}
