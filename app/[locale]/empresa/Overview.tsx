import Link from "next/link";
import { prisma } from "@/app/lib/prisma";
import { agendaText } from "@/app/lib/agenda-language";
import { localSlot } from "@/app/lib/booking-calendar";
import { when } from "@/app/lib/agenda";
import AddRounded from "@mui/icons-material/AddRounded";

export default async function Overview({
  businessId,
  locale,
}: {
  businessId: string;
  locale: string;
}) {
  const t = agendaText(locale),
    now = new Date(),
    today = localSlot(now).date;
  const [near, requests, total] = await Promise.all([
    prisma.slot.findMany({
      where: { businessId, end: { gte: now } },
      orderBy: { start: "asc" },
      take: 6,
      select: {
        id: true,
        start: true,
        open: true,
        service: { select: { title: true, capacity: true } },
        reservations: {
          where: { state: "CONFIRMED" },
          select: { partySize: true },
        },
      },
    }),
    prisma.reservation.findMany({
      where: { slot: { businessId, start: { gt: now } }, state: "REQUESTED" },
      orderBy: { slot: { start: "asc" } },
      take: 5,
      select: {
        id: true,
        name: true,
        slotId: true,
        slot: { select: { start: true, service: { select: { title: true } } } },
      },
    }),
    prisma.reservation.count({
      where: { slot: { businessId, start: { gt: now } }, state: "REQUESTED" },
    }),
  ]);
  return (
    <>
      <div className="row">
        <h2>
          {new Date(today).toLocaleDateString(locale, {
            weekday: "long",
            day: "numeric",
            month: "long",
            timeZone: "UTC",
          })}
        </h2>
        <Link className="publishSlots" href="?tab=horarios">
          <AddRounded />
          {t("Publicar horarios")}
        </Link>
      </div>
      <div className="overview">
        <section>
          <div className="row">
            <h2>{t("Próximos turnos")}</h2>
            <Link href="?tab=turnos">{t("Agenda")} →</Link>
          </div>
          {!near.length && <p>{t("No hay turnos en esta vista.")}</p>}
          {near.map((s) => {
            const used = s.reservations.reduce((n, r) => n + r.partySize, 0);
            return (
              <Link
                className="summaryLine"
                key={s.id}
                href={"?tab=turnos#turno-" + s.id}
              >
                <time>{localSlot(s.start).time}</time>
                <span>
                  {s.service.title}
                  <small>
                    {when(s.start, locale)}
                    {!s.open && " · " + t("Reservas cerradas")}
                  </small>
                </span>
                <span>
                  {used}/{s.service.capacity}
                  <progress
                    aria-label={t("Plazas")}
                    value={used}
                    max={s.service.capacity}
                  />
                </span>
              </Link>
            );
          })}
        </section>
        <section>
          <h2>
            {t("Pendiente de aprobación")} · {total}
          </h2>
          {!total && <p>{t("No hay solicitudes pendientes.")}</p>}
          {requests.map((r) => (
            <Link
              className="summaryLine"
              key={r.id}
              href={"?tab=turnos#turno-" + r.slotId}
            >
              <span>
                {r.name}
                <small>
                  {r.slot.service.title} · {when(r.slot.start, locale)}
                </small>
              </span>
              →
            </Link>
          ))}
          {total > 0 && (
            <Link href="?tab=turnos&filter=pending">
              {t("Ver solicitudes")} →
            </Link>
          )}
        </section>
      </div>
    </>
  );
}
