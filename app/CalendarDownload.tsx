import {
  appointmentCalendar,
  type Appointment,
} from "./lib/appointment-calendar";
import { agendaText } from "./lib/agenda-language";

export default function CalendarDownload({
  locale,
  now,
  ...event
}: Appointment & { locale: string; now: Date }) {
  const calendar = appointmentCalendar(event, now);
  if (!calendar) return null;
  const t = agendaText(locale);
  return (
    <div className="calendarDownload">
      <a
        download={"bookmyhour-" + event.start.toISOString().slice(0, 10) + ".ics"}
        href={
          "data:text/calendar;charset=utf-8," + encodeURIComponent(calendar)
        }
      >
        {t("Añadir al calendario (.ics)")}
      </a>
      <small>{t("La copia no se actualiza si cambia la reserva.")}</small>
    </div>
  );
}
