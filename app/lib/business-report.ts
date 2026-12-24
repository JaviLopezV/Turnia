const calendar = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Madrid",
  year: "numeric",
  month: "2-digit",
});
export const localYear = (date: Date) =>
  Number(calendar.format(date).slice(0, 4));
type Entry = {
  state: string;
  email: string;
  partySize: number;
  slot: { start: Date; service: { id: string; title: string } };
};

function bucket() {
  return {
    bookings: 0,
    guests: 0,
    customers: new Map<string, number>(),
    attended: 0,
    absent: 0,
    canceled: 0,
  };
}
type Bucket = ReturnType<typeof bucket>;
function add(b: Bucket, entry: Entry) {
  const { state, email } = entry;
  if (state === "CANCELED" || state === "LATE") {
    b.canceled++;
    return;
  }
  if (!["CONFIRMED", "ABSENT", "ATTENDED"].includes(state)) return;
  b.bookings++;
  b.guests += entry.partySize;
  const key = email.trim().toLowerCase();
  if (key) b.customers.set(key, (b.customers.get(key) ?? 0) + 1);
  if (state === "ABSENT") b.absent++;
  if (state === "ATTENDED") b.attended++;
}
function totals(b: Bucket, includeGuests: boolean) {
  return [
    b.bookings,
    b.customers.size,
    [...b.customers.values()].filter((n) => n > 1).length,
    b.attended,
    b.absent,
    b.canceled,
    ...(includeGuests ? [b.guests] : []),
  ];
}
export function businessReport(
  entries: Entry[],
  month: number,
  includeGuests = false,
) {
  const months = Array.from({ length: 12 }, bucket);
  const services = new Map<string, { name: string; data: Bucket }>();
  const period = bucket();
  for (const entry of entries) {
    const index = Number(calendar.format(entry.slot.start).slice(-2)) - 1;
    add(months[index], entry);
    if (month && index !== month - 1) continue;
    add(period, entry);
    const { id, title } = entry.slot.service;
    const service = services.get(id) ?? { name: title, data: bucket() };
    add(service.data, entry);
    services.set(id, service);
  }
  return {
    period: totals(period, includeGuests),
    months: months.map((data) => totals(data, includeGuests)),
    services: [...services]
      .filter(([, s]) => s.data.bookings > 0)
      .map(([id, s]) => ({
        id,
        name: s.name,
        values: totals(s.data, includeGuests),
      }))
      .sort(
        (a, b) => b.values[0] - a.values[0] || a.name.localeCompare(b.name),
      ),
  };
}
export function reportCsv(rows: (string | number)[][]) {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((cell) => {
            const value = String(cell).replace(/[\r\n\t]/g, " ");
            const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value;
            return '"' + safe.replaceAll('"', '""') + '"';
          })
          .join(";"),
      )
      .join("\r\n")
  );
}
