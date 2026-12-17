// Builds /llms.txt — a compact, plain-text description of the salon for LLM crawlers
// and AI agents (https://llmstxt.org). Written into the static output by a
// Nitro hook in nuxt.config.ts (a prerendered route breaks @nuxtjs/sitemap), from the same data files as the site (utils/salon.js, utils/services.js,
// i18n/locales/*.json), so it can't drift from what visitors see.
import { readFileSync } from "node:fs";
import { salon } from "../utils/salon.js";
import { services } from "../utils/services.js";

const json = (name) =>
  JSON.parse(readFileSync(new URL(`../i18n/locales/${name}.json`, import.meta.url), "utf8"));
const ro = json("ro");
const ru = json("ru");
const en = json("en");

const locales = {
  ro: { messages: ro, prefix: "", services: "servicii", prices: "preturi", label: "Română" },
  ru: { messages: ru, prefix: "/ru", services: "uslugi", prices: "ceny", label: "Русский" },
  en: { messages: en, prefix: "/en", services: "services", prices: "prices", label: "English" },
};

export function buildLlmsTxt(baseUrl) {
  const base = baseUrl.replace(/\/$/, "");

  const hours = salon.hours
    .map((h) => `${h.days.join("/")}: ${h.opens}–${h.closes}`)
    .join("; ");
  const prompt = encodeURIComponent("Hello! I'd like to book an appointment. Service: …, date: …, time: …, name: …");

  const lines = [
    `# ${salon.name}`,
    "",
    `> Beauty salon in ${salon.city}, ${salon.district} district, Moldova: hair cutting and styling, makeup, manicure and pedicure, cosmetology (skin care), body care and massage. Website languages: Romanian (default), Russian, English.`,
    "",
    "## Facts",
    "",
    `- Address: ${salon.street}, ${salon.district}, ${salon.city}, Moldova (map: ${salon.mapsUrl})`,
    `- Phone: ${salon.phones.map((p) => p.tel).join(", ")}`,
    `- WhatsApp and Viber: +${salon.messengerPhone}`,
    `- Email: ${salon.email}`,
    `- Opening hours: ${hours}`,
    `- Currency: MDL (lei)`,
    `- Instagram: ${salon.social.instagram}`,
    `- Facebook: ${salon.social.facebook}`,
    "",
    "## Booking",
    "",
    "There is no live calendar API. A booking request is a WhatsApp or Viber message that the customer sends themselves; the salon then confirms the time by replying.",
    "",
    `- Booking form (choose service, date, time): ${base}/contacts#programare`,
    `- Pre-filled WhatsApp message (the human must review and press Send): https://wa.me/${salon.messengerPhone}?text=${prompt}`,
    `- Or call: ${salon.phones[0].tel}`,
    "",
  ];

  for (const [code, loc] of Object.entries(locales)) {
    lines.push(`## ${loc.label} (${code})`, "");
    lines.push(`- [${loc.messages.homeTitle}](${base}${loc.prefix || "/"})`);
    lines.push(`- [${loc.messages.pricesPage.title}](${base}${loc.prefix}/${loc.prices}): ${loc.messages.pricesPage.intro}`);
    lines.push(`- [${loc.messages.contacts}](${base}${loc.prefix}/contacts)`);
    for (const s of services) {
      const page = loc.messages.servicePages[s.id];
      lines.push(
        `- [${page.h1}](${base}${loc.prefix}/${loc.services}/${s.slugs[code]}): ${page.metaDescription}`,
      );
    }
    lines.push("");
  }

  return lines.join("\n") + "\n";
}
