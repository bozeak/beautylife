// Service catalogue: one entry per service page. Display texts live in the
// i18n JSON files under `servicePages.<id>` and `priceItems.<key>`.
//
// `slugs` are the per-locale URL segments:
//   ro → /servicii/<slug>, ru → /ru/uslugi/<slug>, en → /en/services/<slug>
// They target "<service> + Chișinău" searches, so don't change them once live
// (or add redirects) — Google has indexed them.
//
// TODO(salon): fill in real "from" prices in MDL (lei). `from: null` renders as
// "price on request" and is left out of the structured data. Item keys can be
// added/removed freely; add a matching `priceItems.<key>` to all 3 locales.
export const services = [
  {
    id: "hair",
    icon: "bl:hair",
    slugs: { ro: "tuns-coafat-chisinau", ru: "strizhka-ukladka-kishinev", en: "haircut-styling-chisinau" },
    prices: [
      { key: "haircutWomen", from: null },
      { key: "haircutMen", from: null },
      { key: "styling", from: null },
      { key: "coloring", from: null },
    ],
  },
  {
    id: "makeup",
    icon: "bl:makeup",
    slugs: { ro: "machiaj-chisinau", ru: "makiyazh-kishinev", en: "makeup-chisinau" },
    prices: [
      { key: "makeupDay", from: null },
      { key: "makeupEvening", from: null },
      { key: "brows", from: null },
      { key: "lashes", from: null },
    ],
  },
  {
    id: "nails",
    icon: "bl:nails",
    slugs: { ro: "manichiura-pedichiura-chisinau", ru: "manikyur-pedikyur-kishinev", en: "manicure-pedicure-chisinau" },
    prices: [
      { key: "manicure", from: null },
      { key: "manicureGel", from: null },
      { key: "pedicure", from: null },
    ],
  },
  {
    id: "skin",
    icon: "bl:skin",
    slugs: { ro: "cosmetolog-chisinau", ru: "kosmetolog-kishinev", en: "cosmetologist-chisinau" },
    prices: [
      { key: "facialCleansing", from: null },
      { key: "facialCare", from: null },
    ],
  },
  {
    id: "body",
    icon: "bl:body",
    slugs: { ro: "ingrijire-corporala-chisinau", ru: "uhod-za-telom-kishinev", en: "body-care-chisinau" },
    prices: [
      { key: "bodyWrap", from: null },
      { key: "bodyCare", from: null },
    ],
  },
  {
    id: "massage",
    icon: "bl:massage",
    slugs: { ro: "masaj-chisinau", ru: "massazh-kishinev", en: "massage-chisinau" },
    prices: [
      { key: "massageClassic", from: null },
      { key: "massageBack", from: null },
      { key: "massageRelax", from: null },
    ],
  },
];

export const findServiceBySlug = (slug, locale) =>
  services.find((s) => s.slugs[locale] === slug);

/** Lowest known "from" price of one service, or of all services. */
export const minServicePrice = (service) => {
  const list = (service ? [service] : services)
    .flatMap((s) => s.prices.map((p) => p.from))
    .filter((p) => typeof p === "number");
  return list.length ? Math.min(...list) : null;
};
