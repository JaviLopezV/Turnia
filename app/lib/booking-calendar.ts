export const views = ["Día", "Semana", "Mes"] as const;
export type View = (typeof views)[number];
const madrid = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Madrid",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const clock = new Intl.DateTimeFormat("es-ES", {
  timeZone: "Europe/Madrid",
  hour: "2-digit",
  minute: "2-digit",
});
export function localSlot(start: Date) {
  return { date: madrid.format(start), time: clock.format(start) };
}
// Calendar keys represent Madrid dates. UTC arithmetic avoids daylight-saving jumps.
export function shift(date: string, days: number) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}
export function period(date: string, view: View) {
  const first =
    view === "Mes"
      ? date.slice(0, 8) + "01"
      : view === "Semana"
        ? shift(date, -((new Date(date).getUTCDay() + 6) % 7))
        : date;
  const move = (direction: number) => {
    if (view !== "Mes")
      return shift(first, direction * (view === "Semana" ? 7 : 1));
    const d = new Date(first);
    d.setUTCMonth(d.getUTCMonth() + direction);
    return d.toISOString().slice(0, 10);
  };
  const next = move(1);
  const days = Array.from(
    { length: (Date.parse(next) - Date.parse(first)) / 86400000 },
    (_, i) => shift(first, i),
  );
  return {
    first,
    next,
    previous: move(-1),
    days,
    offset: (new Date(first).getUTCDay() + 6) % 7,
  };
}

export function canRequest(slot: {
  mine: boolean;
  closed: boolean;
  free: number;
}) {
  return !slot.mine && !slot.closed && slot.free > 0;
}
