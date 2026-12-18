<template>
  <form id="programare" class="scroll-mt-28" @submit.prevent="send">
    <h2 class="text-3xl font-bold">{{ $t("booking.heading") }}</h2>
    <div class="w-[90px] h-[3px] bg-brand-pink my-6" />
    <p class="text-gray-600 mb-6">{{ $t("booking.intro") }}</p>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-x-3 gap-y-5">
      <label class="flex flex-col gap-1 md:col-span-2">
        <span class="text-sm font-semibold text-gray-700">{{ $t("booking.service") }}</span>
        <select v-model="form.service" required :class="[field, 'select-arrow']">
          <option value="" disabled>{{ $t("booking.chooseService") }}</option>
          <option v-for="s in services" :key="s.id" :value="s.id">
            {{ serviceName(s) }}
          </option>
        </select>
      </label>

      <label class="flex flex-col gap-1">
        <span class="text-sm font-semibold text-gray-700">{{ $t("booking.date") }}</span>
        <input v-model="form.date" type="date" required :min="today" :class="field" >
      </label>

      <label class="flex flex-col gap-1">
        <span class="text-sm font-semibold text-gray-700">{{ $t("booking.time") }}</span>
        <select v-model="form.time" required :disabled="!slots.length" :class="[field, 'select-arrow']">
          <option value="" disabled>{{ $t("booking.chooseTime") }}</option>
          <option v-for="slot in slots" :key="slot" :value="slot">{{ slot }}</option>
        </select>
        <span v-if="form.date && !slots.length" class="text-sm text-brand-pink-dark">
          {{ $t("booking.closedDay") }}
        </span>
      </label>

      <label class="flex flex-col gap-1">
        <span class="text-sm font-semibold text-gray-700">{{ $t("booking.name") }}</span>
        <input v-model.trim="form.name" type="text" required autocomplete="name" :class="field" >
      </label>

      <label class="flex flex-col gap-1">
        <span class="text-sm font-semibold text-gray-700">{{ $t("booking.phone") }}</span>
        <input v-model.trim="form.phone" type="tel" autocomplete="tel" :class="field" >
      </label>

      <label class="flex flex-col gap-1 md:col-span-2">
        <span class="text-sm font-semibold text-gray-700">{{ $t("booking.note") }}</span>
        <textarea v-model.trim="form.note" rows="3" :class="[field, 'rounded-xl']" />
      </label>
    </div>

    <div class="flex flex-col sm:flex-row gap-3 mt-7">
      <button
        type="submit"
        value="whatsapp"
        class="flex items-center justify-center gap-2 bg-brand-pink-dark text-white px-6 py-3 rounded-full font-semibold hover:opacity-90"
      >
        <Icon name="simple-icons:whatsapp" size="20" />
        {{ $t("booking.sendWhatsapp") }}
      </button>
      <button
        type="submit"
        value="viber"
        class="flex items-center justify-center gap-2 border-2 border-brand-pink-dark text-brand-pink-dark px-6 py-3 rounded-full font-semibold hover:bg-brand-pink-dark hover:text-white transition-colors"
      >
        <Icon name="simple-icons:viber" size="20" />
        {{ $t("booking.sendViber") }}
      </button>
    </div>
    <i18n-t keypath="booking.orCall" tag="p" class="text-gray-600 mt-4" scope="global">
      <template #phone>
        <a :href="`tel:${salon.phones[0].tel}`" class="text-brand-pink-dark font-semibold">{{
          salon.phones[0].display
        }}</a>
      </template>
    </i18n-t>
  </form>
</template>

<script setup>
import { computed, reactive, ref, watch, onMounted } from "vue";

const props = defineProps({
  serviceId: { type: String, default: "" },
});

const { t } = useI18n();
const route = useRoute();
const { services, serviceName } = useServices();

const field =
  "border border-gray-300 rounded-full px-5 py-3 w-full text-sm bg-white disabled:bg-gray-100";

const form = reactive({
  service: props.serviceId,
  date: "",
  time: "",
  name: "",
  phone: "",
  note: "",
});

const pad = (n) => String(n).padStart(2, "0");
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Set on the client only: prerendered HTML would otherwise freeze the build date.
const today = ref("");
onMounted(() => {
  today.value = isoDate(new Date());
  const q = route.query.service;
  if (!props.serviceId && services.some((s) => s.id === q)) form.service = q;
});

// Half-hour slots from opening until one hour before closing.
const slots = computed(() => {
  if (!form.date) return [];
  const [y, m, d] = form.date.split("-").map(Number);
  const hours = salonHoursFor(new Date(y, m - 1, d).getDay());
  if (!hours) return [];
  const toMin = (s) => s.split(":").map(Number).reduce((h, mm) => h * 60 + mm);
  const list = [];
  for (let x = toMin(hours.opens); x <= toMin(hours.closes) - 60; x += 30) {
    list.push(`${pad(Math.floor(x / 60))}:${pad(x % 60)}`);
  }
  return list;
});
watch(slots, (list) => {
  if (!list.includes(form.time)) form.time = "";
});

function send(event) {
  const channel = event.submitter?.value === "viber" ? "viber" : "whatsapp";
  const service = services.find((s) => s.id === form.service);
  const [y, m, d] = form.date.split("-");
  const lines = [
    t("booking.message", {
      service: serviceName(service),
      date: `${d}.${m}.${y}`,
      time: form.time,
      name: form.name,
    }),
  ];
  if (form.phone) lines.push(t("booking.messagePhone", { phone: form.phone }));
  if (form.note) lines.push(t("booking.messageNote", { note: form.note }));

  const links = salonMessengerLinks(lines.join("\n"));
  trackLead(`booking_${channel}`, { service: service.id });
  if (channel === "whatsapp") window.open(links.whatsapp, "_blank", "noopener");
  else window.location.href = links.viber;
}
</script>
