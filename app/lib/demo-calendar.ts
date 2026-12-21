import { localSlot, shift } from "./booking-calendar";

export const weekdays = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];

// Demo hours are daytime Madrid times, outside the daylight saving transition.
export function demoDates(
  now: number,
  day: string,
  time: string,
  weeks: number,
  leadHours: number,
) {
  const today = localSlot(new Date(now)).date;
  const earliest = localSlot(new Date(now + leadHours * 3600000));
  const weekday = (new Date(today).getUTCDay() + 6) % 7;
  let first = shift(today, (weekdays.indexOf(day) - weekday + 7) % 7);
  if (
    first < earliest.date ||
    (first === earliest.date && time <= earliest.time)
  )
    first = shift(first, 7);
  return Array.from({ length: weeks }, (_, i) => shift(first, 7 * i));
}
