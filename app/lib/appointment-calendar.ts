export type Appointment = {
  id: string;
  state: string;
  start: Date;
  end: Date;
  service: string;
  business: string;
};

function stamp(date: Date) {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function escapeText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&");
}

// RFC 5545 limits a physical line to 75 octets, including continuation space.
function fold(line: string) {
  let result = "";
  let size = 0;
  for (const char of line) {
    const bytes = Buffer.byteLength(char);
    if (size + bytes > 75) {
      result += "\r\n ";
      size = 1;
    }
    result += char;
    size += bytes;
  }
  return result;
}

export function appointmentCalendar(event: Appointment, now: Date) {
  if (
    event.state !== "CONFIRMED" ||
    event.start <= now ||
    event.end <= event.start
  )
    return null;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BookMyHour//Agenda//ES",
    "BEGIN:VEVENT",
    "UID:" + encodeURIComponent(event.id) + "@turnia",
    "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(event.start),
    "DTEND:" + stamp(event.end),
    "SUMMARY:" + escapeText(event.service + " · " + event.business),
    "CLASS:PRIVATE",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
