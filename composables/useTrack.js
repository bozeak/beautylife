/**
 * Conversion tracking. Safe to call anywhere: if the visitor declined cookies
 * (so gtag/fbq were never loaded) the calls are simply no-ops.
 *
 * method: "phone" | "whatsapp" | "viber" | "booking_whatsapp" | "booking_viber"
 */
export function trackLead(method, details = {}) {
  if (import.meta.server) return;
  const { googleAdsId, googleAdsLeadLabel } = useRuntimeConfig().public;

  window.gtag?.("event", "generate_lead", { method, ...details });
  if (googleAdsId && googleAdsLeadLabel) {
    window.gtag?.("event", "conversion", {
      send_to: `${googleAdsId}/${googleAdsLeadLabel}`,
    });
  }
  window.fbq?.("track", method.startsWith("booking") ? "Schedule" : "Contact", details);
  window.fbq?.("track", "Lead", { content_name: details.service || method });
}
