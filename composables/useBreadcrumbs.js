import { useHead, useRuntimeConfig } from "#imports";

/**
 * Adds BreadcrumbList JSON-LD for a page.
 * @param {() => Array<{ label: string, to: string }>} getItems localized paths, home first
 */
export function useBreadcrumbSchema(getItems) {
  const { public: { BASE_URL } } = useRuntimeConfig();
  useHead(() => ({
    script: [
      {
        key: "ld-breadcrumbs",
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: getItems().map((item, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: item.label,
            item: `${BASE_URL}${item.to}`,
          })),
        }),
      },
    ],
  }));
}
