import styles from "./team.module.css";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";
import { agendaText } from "@/app/lib/agenda-language";
import { when } from "@/app/lib/agenda";

const actions: Record<string, string> = {
  TEAM_INVITE: "Invitar",
  TEAM_EDIT: "Guardar cambios",
  TEAM_DISABLE: "Desactivar",
  TEAM_ENABLE: "Activar",
  TEAM_RESEND: "Reenviar invitación",
  TEAM_ACCEPT: "Aceptar invitación",
  TEAM_SHOW: "Mostrar profesionales",
  TEAM_HIDE: "Ocultar profesionales",
  PAID: "Marcar como pagado",
  UNPAID: "Marcar como pendiente de pago",
  BLOCK: "Bloquear cliente",
  UNBLOCK: "Desbloquear cliente",
  TEAM_OPEN: "Abrir turno",
  TEAM_CLOSE: "Cerrar turno",
  TEAM_OFFER: "Transferir propiedad",
  TEAM_TRANSFER: "Aceptar la propiedad del negocio",
  TEAM_REVOKE: "Anular transferencias pendientes",
  TEAM_SERVICE: "Añadir servicio",
  TEAM_PUBLISH: "Publicar horarios",
  TEAM_ASSIGN: "Asignar turno",
  CANCELED: "Cancelar",
  CONFIRMED: "Aprobar",
  DECLINED: "Rechazar",
  ATTENDED: "Asistió",
  ABSENT: "No asistió",
};
export default async function History({
  businessId,
  locale,
  members,
  filters,
}: {
  businessId: string;
  locale: string;
  members: { id: string; name: string }[];
  filters: { actor?: string; day?: string; event?: string };
}) {
  const t = agendaText(locale);
  const { actor, day, event } = filters;
  const names = new Map(members.map((m) => [m.id, m.name]));
  const staff = actor && names.has(actor) ? [actor] : Array.from(names.keys());
  const codes = Object.keys(actions).filter((k) => !event || event === k);
  const valid = z.iso.date().safeParse(day);
  const [bounds] =
    valid.success && valid.data >= "2000-01-01"
      ? await prisma.$queryRaw<{ gte: Date; lt: Date }[]>`
 SELECT ${valid.data}::date::timestamp AT TIME ZONE 'Europe/Madrid' AS gte,
 (${valid.data}::date + 1)::timestamp AT TIME ZONE 'Europe/Madrid' AS lt`
      : [];
  const events = await prisma.agendaEvent.findMany({
    where: {
      businessId,
      createdAt: bounds,
      action: { in: codes },
      OR: [
        { actor: { in: staff } },
        ...(!actor
          ? [
              {
                actor: "Empresa",
                action: { in: codes.filter((k) => k.startsWith("TEAM_")) },
              },
            ]
          : []),
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      actor: true,
      action: true,
      createdAt: true,
      reservationId: true,
      detail: true,
    },
  });
  const reservationIds = events.flatMap((e) =>
    e.reservationId ? [e.reservationId] : [],
  );
  const slotIds = events.flatMap((e) => {
    if (e.action === "TEAM_OPEN" || e.action === "TEAM_CLOSE")
      return [e.detail];
    if (e.action === "TEAM_ASSIGN") return [e.detail.split('"')[1] ?? ""];
    return [];
  });
  const slots = await prisma.slot.findMany({
    where: {
      businessId,
      OR: [
        { id: { in: slotIds } },
        { reservations: { some: { id: { in: reservationIds } } } },
      ],
    },
    select: {
      id: true,
      start: true,
      service: { select: { title: true } },
      reservations: {
        where: { id: { in: reservationIds } },
        select: { id: true },
      },
    },
  });
  function describe(e: (typeof events)[number]) {
    const slot = slots.find((s) =>
      e.reservationId
        ? s.reservations.some((r) => r.id === e.reservationId)
        : e.detail === s.id || e.detail.includes('"' + s.id + '"'),
    );
    const person =
      names.get(e.detail) ??
      members.find((m) => e.detail.includes('"' + m.id + '"'))?.name;
    const context = slot
      ? slot.service.title + " · " + when(slot.start, locale)
      : e.reservationId
        ? t("Reserva")
        : undefined;
    return (
      [
        context,
        person ?? (e.action === "TEAM_ASSIGN" ? t("Sin asignar") : undefined),
      ]
        .filter(Boolean)
        .join(" · ") || "—"
    );
  }
  return (
    <section>
      <p>{t("Últimas 100 acciones del equipo y cambios de acceso.")}</p>
      <form className="tools">
        <input type="hidden" name="view" value="activity" />
        <input type="hidden" name="admin" value="1" />
        <select name="actor" aria-label={t("Empleado")} defaultValue={actor}>
          <option value="">{t("Equipo")}</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <select name="event" aria-label={t("Acción")} defaultValue={event}>
          <option value="">{t("Acción")}</option>
          {Object.entries(actions)
            .filter(
              ([key]) =>
                process.env.BOOKMYHOUR_OWNERSHIP_TRANSFER === "enabled" ||
                !["TEAM_OFFER", "TEAM_TRANSFER", "TEAM_REVOKE"].includes(key),
            )
            .map(([k, v]) => (
              <option key={k} value={k}>
                {t(v)}
              </option>
            ))}
        </select>
        <input
          type="date"
          name="day"
          aria-label={t("Fecha")}
          defaultValue={valid.data}
        />
        <button className="light">{t("Filtrar")}</button>
      </form>
      {!events.length && <p>{t("Sin actividad")}</p>}
      {events.length > 0 && (
        <div className={styles.log}>
          <table>
            <thead>
              <tr>
                <th>{t("Fecha")}</th>
                <th>{t("Quién")}</th>
                <th>{t("Acción")}</th>
                <th>{t("Detalle")}</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td>{when(e.createdAt, locale)}</td>
                  <td>{names.get(e.actor) ?? t("Propietario")}</td>
                  <td>{t(actions[e.action])}</td>
                  <td>{describe(e)} </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
