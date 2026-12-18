// Single source of truth for the salon's NAP (name/address/phone), hours and
// external links. Used by the JSON-LD in app.vue, the contacts sidebar, the
// footer, the home hero info strip and the booking form. Keep it in sync with
// the Google Business Profile — Google compares the two.
export const salon = {
  name: "Beauty Life Salon",
  street: "bd. Cuza Vodă 41",
  district: "Botanica",
  city: "Chișinău",
  country: "MD",
  geo: { latitude: 46.9756922, longitude: 28.8516691 },
  phones: [
    { display: "022 560 506", tel: "+37322560506" },
    { display: "+373 785 60 506", tel: "+37378560506" },
  ],
  // Mobile number that has WhatsApp and Viber — booking requests go here.
  messengerPhone: "37378560506",
  email: "salon@beautylife.md",
  // TODO(salon): Google Maps lists the opening time as 8:30, the site as 8:00.
  // Confirm the real hours, then fix here AND in the Google Business Profile.
  hours: [
    {
      labelKey: "monSat",
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "08:00",
      closes: "20:00",
    },
    { labelKey: "sun", days: ["Sunday"], opens: "09:00", closes: "17:00" },
  ],
  mapsUrl: "https://maps.google.com/?cid=4316306068366653893",
  // TODO(salon): "Write a review" link from Google Business Profile
  // (Ask for reviews → share link). Shown as a CTA when set.
  reviewUrl: null,
  // TODO(salon): current Google rating, e.g. { value: 4.8, count: 222 }.
  // Shown in the hero when set. Update now and then — stale numbers look bad.
  googleRating: null,
  social: {
    facebook: "https://www.facebook.com/SalonBL/",
    instagram: "https://www.instagram.com/beautylife_salon.md/",
  },
};

const DAY_INDEX = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

/** Opening-hours entry for a JS Date (or day index 0–6), or undefined if closed. */
export function salonHoursFor(dayIndex) {
  return salon.hours.find((h) => h.days.some((d) => DAY_INDEX[d] === dayIndex));
}

export const salonMessengerLinks = (text = "") => ({
  whatsapp: `https://wa.me/${salon.messengerPhone}${text ? `?text=${encodeURIComponent(text)}` : ""}`,
  viber: `viber://chat?number=%2B${salon.messengerPhone}${text ? `&draft=${encodeURIComponent(text)}` : ""}`,
});
