import { agendaText } from "@/app/lib/agenda-language";
import { calendarEvent, type CalendarEvent } from "@/app/lib/calendar-event";

export default function CalendarDownload({
  event,
  locale,
}: {
  event: CalendarEvent;
  locale: string;
}) {
  const content = Buffer.from(calendarEvent(event)).toString("base64");
  return (
    <a
      href={`data:text/calendar;charset=utf-8;base64,${content}`}
      download="bookmyhour.ics"
    >
      {agendaText(locale)("Añadir al calendario (.ics)")}
    </a>
  );
}
