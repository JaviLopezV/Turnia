import { period } from "./booking-calendar";

export const modes = {
  day: "Día",
  week: "Semana",
  month: "Mes",
  list: "Lista",
};
export type Mode = keyof typeof modes;
export function isMode(value: unknown): value is Mode {
  return typeof value === "string" && Object.hasOwn(modes, value);
}
export function validDay(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^20\d\d-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
export function calendarRange(day: string, mode: Mode) {
  const range = period(day, mode === "month" ? "Mes" : "Semana");
  const visible = mode === "week" ? range.days : [day];
  return { range, visible };
}
export function occupancy(states: string[], future: boolean) {
  const booked = states.filter((x) =>
    ["CONFIRMED", "ATTENDED", "ABSENT"].includes(x),
  ).length;
  const pending = future ? states.filter((x) => x === "REQUESTED").length : 0;
  return { booked, pending };
}

export function slotStatus(
  slot: {
    start: Date;
    end: Date;
    open: boolean;
    service: { capacity: number };
  },
  now: Date,
  booked: number,
  paused: boolean,
) {
  if (slot.end <= now) return "Finalizado";
  if (!slot.open) return "Cerrado";
  if (slot.start <= now) return "En curso";
  if (paused) return "En pausa";
  return booked >= slot.service.capacity ? "Completo" : "Disponible";
}
