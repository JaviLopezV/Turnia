import "server-only";

export type CalendarEvent = {
  id: string;
  start: Date;
  end: Date;
  createdAt: Date;
  title: string;
  business: string;
};

function timestamp(date: Date) {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, "");
}

function text(value: string) {
  return value
    .replace(/[\\;,]/g, "\\$&")
    .replace(/\r\n|\r|\n/g, "\\n");
}

function fold(line: string) {
  const rows: string[] = [];
  let row = "";
  let bytes = 0;
  for (const character of line) {
    const size = Buffer.byteLength(character);
    if (bytes + size > 75) {
      rows.push(row);
      row = " ";
      bytes = 1;
    }
    row += character;
    bytes += size;
  }
  rows.push(row);
  return rows.join("\r\n");
}

export function calendarEvent(event: CalendarEvent) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BookMyHour//Booking//EN",
    "BEGIN:VEVENT",
    "UID:" + text(event.id) + "@bookmyhour",
    "DTSTAMP:" + timestamp(event.createdAt),
    "DTSTART:" + timestamp(event.start),
    "DTEND:" + timestamp(event.end),
    "SUMMARY:" + text(event.title + " · " + event.business),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].map(fold).join("\r\n");
}
