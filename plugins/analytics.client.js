// Loads GA4, Google Ads and the Meta Pixel only after cookie consent
// (@dargmuesli/nuxt-cookie-control; cookie ids are declared in nuxt.config.ts),
// and records tel:/WhatsApp/Viber link clicks as leads site-wide.
//
// IDs come from env vars → runtimeConfig.public (see nuxt.config.ts):
//   NUXT_PUBLIC_GA_ID, NUXT_PUBLIC_GOOGLE_ADS_ID, NUXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL,
//   NUXT_PUBLIC_META_PIXEL_ID
export default defineNuxtPlugin(() => {
  const { gaId, googleAdsId, metaPixelId } = useRuntimeConfig().public;
  const { cookiesEnabledIds } = useCookieControl();

  const loaded = new Set();

  const loadGtag = () => {
    if (loaded.has("gtag") || !(gaId || googleAdsId)) return;
    loaded.add("gtag");
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${gaId || googleAdsId}`;
    document.head.appendChild(s);
  };

  const enable = (ids = []) => {
    if (ids.includes("analytics") && gaId && !loaded.has("ga")) {
      loadGtag();
      loaded.add("ga");
      window.gtag("config", gaId);
    }
    if (ids.includes("marketing")) {
      if (googleAdsId && !loaded.has("ads")) {
        loadGtag();
        loaded.add("ads");
        window.gtag("config", googleAdsId);
      }
      if (metaPixelId && !loaded.has("pixel")) {
        loaded.add("pixel");
         
        !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
        n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
        document,'script','https://connect.facebook.net/en_US/fbevents.js');
         
        window.fbq("init", metaPixelId);
        window.fbq("track", "PageView");
      }
    }
  };

  // Loaded scripts can't be unloaded: withdrawing consent takes effect on the
  // next full page load.
  watch(cookiesEnabledIds, (ids) => enable(ids || []), { immediate: true });

  // SPA navigations: GA4 tracks history changes itself (enhanced measurement),
  // the pixel does not.
  useRouter().afterEach((to, from) => {
    if (to.fullPath !== from.fullPath) window.fbq?.("track", "PageView");
  });

  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a || a.dataset.trackLead === "off") return;
    const href = a.getAttribute("href");
    if (href.startsWith("tel:")) trackLead("phone");
    else if (href.includes("wa.me/")) trackLead("whatsapp");
    else if (href.startsWith("viber:")) trackLead("viber");
  });
});
