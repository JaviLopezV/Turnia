import Link from "next/link";
import { prisma } from "@/app/lib/prisma";
import { agendaText } from "@/app/lib/agenda-language";
import { localSlot } from "@/app/lib/booking-calendar";
import { when } from "@/app/lib/agenda";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import EventAvailableOutlined from "@mui/icons-material/EventAvailableOutlined";
import ScheduleRounded from "@mui/icons-material/ScheduleRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import { initials } from "../components/Workspace";

export default async function Overview({
  businessId,
  locale,
}: {
  businessId: string;
  locale: string;
}) {
  const t = agendaText(locale),
    now = new Date();
  const upcoming = { businessId, end: { gte: now } };
  const [near, requests, total, slotCount, confirmed] = await Promise.all([
    prisma.slot.findMany({
      where: upcoming,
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
    prisma.slot.count({ where: upcoming }),
    prisma.reservation.count({ where: { slot: upcoming, state: "CONFIRMED" } }),
  ]);
  const stats = [
    {
      icon: CalendarMonthOutlined,
      label: t("Próximos turnos"),
      count: slotCount,
    },
    {
      icon: EventAvailableOutlined,
      label: t("Reservas confirmadas"),
      count: confirmed,
    },
    { icon: ScheduleRounded, label: t("Solicitudes pendientes"), count: total },
  ];
  return (
    <>
      <dl className="dashboardStats">
        {stats.map(({ icon: Icon, label, count }) => (
          <div key={label}>
            <dt>
              <Icon />
              {label}
            </dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
      <div className="overview">
        <section>
          <div className="row">
            <h2>{t("Próximos turnos")}</h2>
            <Link href="?tab=turnos">
              {t("Agenda")} <ArrowForwardRounded fontSize="small" />
            </Link>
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
                <time dateTime={s.start.toISOString()}>
                  {localSlot(s.start).time}
                </time>
                <span>
                  {s.service.title}
                  <small>
                    {s.start.toLocaleDateString(locale, {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      timeZone: "Europe/Madrid",
                    })}
                    {!s.open && " · " + t("Reservas cerradas")}
                  </small>
                </span>
                <span className="occupancy">
                  {used}/{s.service.capacity}
                  <progress
                    aria-label={t("Plazas")}
                    value={used}
                    max={s.service.capacity}
                  />
                </span>
                <ChevronRightRounded fontSize="small" />
              </Link>
            );
          })}
        </section>
        <section>
          <div className="row">
            <h2>{t("Pendiente de aprobación")}</h2>
            <span className="pendingCount">{total}</span>
          </div>
          {!total && <p>{t("No hay solicitudes pendientes.")}</p>}
          {requests.map((r) => (
            <Link
              className="summaryLine"
              key={r.id}
              href={"?tab=turnos#turno-" + r.slotId}
            >
              <b className="monogram" aria-hidden="true">
                {initials(r.name)}
              </b>
              <span>
                {r.name}
                <small>
                  {r.slot.service.title} · {when(r.slot.start, locale)}
                </small>
              </span>
              <ChevronRightRounded fontSize="small" />
            </Link>
          ))}
          {total > 0 && (
            <Link href="?tab=turnos&filter=pending">
              {t("Ver solicitudes")} <ArrowForwardRounded fontSize="small" />
            </Link>
          )}
        </section>
      </div>
    </>
  );
}
