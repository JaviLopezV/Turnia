export type DemoBusiness = {
  sector: string;
  name: string;
  services: [string, string];
  times: [string, string, string];
  minutes: number;
  capacity: number;
};

export const demoBusinesses: DemoBusiness[] = [
  {
    sector: "Pilates",
    times: ["08:30", "10:30", "18:30"],
    name: "Estudio Alba",
    services: ["Pilates reformer", "Pilates suelo"],
    minutes: 50,
    capacity: 8,
  },
  {
    sector: "Peluquería",
    times: ["09:00", "11:00", "17:00"],
    name: "Salón Norte",
    services: ["Corte", "Peinado"],
    minutes: 45,
    capacity: 1,
  },
  {
    sector: "Entrenamiento personal",
    times: ["07:00", "09:00", "19:00"],
    name: "Club Forma",
    services: ["Sesión individual", "Valoración inicial"],
    minutes: 55,
    capacity: 1,
  },
  {
    sector: "Academia",
    times: ["15:30", "17:30", "18:00"],
    name: "Escuela Tempo",
    services: ["Piano individual", "Guitarra"],
    minutes: 60,
    capacity: 1,
  },
  {
    sector: "Yoga",
    times: ["08:00", "12:00", "19:30"],
    name: "Estudio Brisa",
    services: ["Yoga suave", "Yoga dinámico"],
    minutes: 60,
    capacity: 8,
  },
  {
    sector: "Gimnasio",
    times: ["07:30", "11:00", "18:00"],
    name: "Club Atlas",
    services: ["Fuerza en grupo", "Movilidad"],
    minutes: 55,
    capacity: 12,
  },
  {
    sector: "Otro",
    times: ["10:00", "11:00", "16:00"],
    name: "Tu negocio",
    services: ["Tu servicio", "Segunda sesión"],
    minutes: 45,
    capacity: 1,
  },
];

export const demoSchedule = [
  {
    id: "morning",
    day: 1,
    service: 0,
    clients: ["Alex R.", "Mar P.", "Nil S.", "Noa V."],
  },
  { id: "midday", day: 1, service: 1, clients: [] },
  { id: "afternoon", day: 2, service: 0, clients: ["Luz M.", "Leo D."] },
] as const;

export const extraSlot = {
  id: "published",
  day: 3,
  service: 0,
  clients: [],
} as const;
type DemoSlot = (typeof demoSchedule)[number] | typeof extraSlot;

export type DemoBooking = { slotId: string; status: "confirmed" | "cancelled" };
export type DemoAction = { type: "book"; slotId: string } | { type: "cancel" };

export function demoClients(capacity: number, slot: DemoSlot) {
  if (capacity === 1 && slot.id === "afternoon") return [];
  return slot.clients.slice(0, capacity);
}

export function demoAvailability(
  capacity: number,
  slot: DemoSlot,
  booking: DemoBooking | null,
) {
  const reserved = demoClients(capacity, slot).length;
  const added = Number(
    booking?.status === "confirmed" && booking.slotId === slot.id,
  );
  return capacity - reserved - added;
}

export function changeDemoBooking(
  capacity: number,
  booking: DemoBooking | null,
  action: DemoAction,
  published = false,
): DemoBooking | null {
  if (action.type === "cancel") {
    return booking?.status === "confirmed"
      ? { ...booking, status: "cancelled" }
      : booking;
  }
  if (booking?.status === "confirmed") return booking;
  const slot =
    published && action.slotId === extraSlot.id
      ? extraSlot
      : demoSchedule.find(({ id }) => id === action.slotId);
  if (!slot || demoAvailability(capacity, slot, booking) < 1) return booking;
  return { slotId: slot.id, status: "confirmed" };
}
