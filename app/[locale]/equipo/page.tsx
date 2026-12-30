import SlotFields from "../empresa/SlotFields";
import Report from "../empresa/Report";
import ServiceForm from "../empresa/ServiceForm";
import { isRestaurant } from "@/app/lib/sectors";
import History from "./History";
import { getLocale } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { agendaText } from "@/app/lib/agenda-language";
import { owner } from "@/app/lib/owner";
import { customer } from "@/app/lib/customer";
import { prisma } from "@/app/lib/prisma";
import { when, price } from "@/app/lib/agenda";
import { operations, canManageSlot } from "@/app/lib/team-rights";
import Workspace from "../components/Workspace";
import { manage } from "../empresa/actions";
import { account } from "../cliente/actions";
import Permissions from "./Permissions";
import { pendingTransfers } from "@/app/lib/ownership";
import { ownershipAction, teamAction } from "./actions";
import styles from "./team.module.css";

export default async function Team({
  searchParams,
}: {
  searchParams: Promise<{
    admin?: string;
    status?: string;
    member?: string;
    business?: string;
    report?: string;
    year?: string;
    month?: string;
    actor?: string;
    day?: string;
    event?: string;
  }>;
}) {
  const { admin, status, member, report, year, month, business } =
    await searchParams;
  const locale = await getLocale(),
    t = agendaText(locale),
    now = new Date();
  const b = admin === "1" ? await owner() : null;
  const me = admin === "1" ? null : await customer();
  const home = "/" + locale + (admin === "1" ? "/empresa" : "/cliente");
  if (!b && !me) redirect(home);
  const fields = (businessId: string, id?: string) => (
    <>
      <input type="hidden" name="businessId" value={businessId} />
      {b && <input type="hidden" name="admin" value="1" />}
      {id && <input type="hidden" name="id" value={id} />}
    </>
  );
  const button = (intent: string, label: string) => (
    <button name="intent" value={intent}>
      {t(label)}
    </button>
  );
  const transfersEnabled =
    process.env.BOOKMYHOUR_OWNERSHIP_TRANSFER === "enabled";
  const offers = transfersEnabled && me ? await pendingTransfers(me.id) : [];
  const members = await prisma.teamMember.findMany({
    where: b
      ? { businessId: b.id }
      : {
          enabled: true,
          business: { suspendedAt: null },
          OR: [
            { customerId: me!.id },
            { customerId: null, email: me!.email, expires: { gt: now } },
          ],
        },
    include: {
      business: { select: { name: true, sector: true } },
    },
    orderBy: { name: "asc" },
  });
  // Only accepted memberships can select an agenda. Pending invitations remain visible.
  const agendas = me
    ? members
        .filter((m) => m.customerId === me.id)
        .sort(
          (a, b) =>
            a.business.name.localeCompare(b.business.name, locale) ||
            a.businessId.localeCompare(b.businessId),
        )
    : [];
  const selected =
    agendas.find((m) =>
      business ? m.businessId === business : m.id === report,
    ) ?? agendas[0];
  const visibleMembers = b
    ? members
    : members.filter((m) => !m.customerId || m.id === selected?.id);
  const slots = b
    ? await prisma.slot.findMany({
        where: {
          businessId: b.id,
          start: { gt: now },
          ...(member ? { memberId: member } : {}),
        },
        select: {
          id: true,
          start: true,
          memberId: true,
          service: { select: { title: true } },
        },
        orderBy: { start: "asc" },
        take: 100,
      })
    : [];
  const services = b
    ? await prisma.service.findMany({
        where: { businessId: b.id },
        select: { id: true, title: true },
      })
    : [];
  const editor = (m?: (typeof members)[number]) => (
    <form action={teamAction}>
      {fields(b!.id, m?.id)}
      <label>
        {t("Nombre")}
        <input name="name" required maxLength={80} defaultValue={m?.name} />
      </label>
      <label>
        {t("Correo electrónico")}
        <input
          type="email"
          name="email"
          required
          readOnly={!!m}
          defaultValue={m?.email}
        />
      </label>
      {services.length > 0 && (
        <fieldset>
          <legend>{t("Servicios disponibles")}</legend>
          <small>{t("Sin selección se permiten todos los servicios.")}</small>
          {services.map((service) => (
            <label key={service.id}>
              <input
                type="checkbox"
                name="service"
                value={service.id}
                defaultChecked={m?.serviceIds.includes(service.id)}
              />
              {service.title}
            </label>
          ))}
        </fieldset>
      )}
      <Permissions
        key={m?.permissions.join()}
        initial={m?.role}
        permissions={m?.permissions}
      />
      {m ? button("edit", "Guardar cambios") : button("invite", "Invitar")}
    </form>
  );
  const labels = {
    PAID: "Marcar como pagado",
    UNPAID: "Marcar como pendiente de pago",
    BLOCK: "Bloquear cliente",
    UNBLOCK: "Desbloquear cliente",

    CONFIRMED: "Aprobar",
    DECLINED: "Rechazar",
    CANCELED: "Cancelar",
    ATTENDED: "Asistió",
    ABSENT: "No asistió",
  };
  return (
    <Workspace
      name={b?.name ?? me!.name}
      subtitle={t("Equipo")}
      profile={home}
      section={t("Equipo")}
      logout={b ? manage : account}
      business={!!b}
      navigation={<Link href={home}>{t("Volver")}</Link>}
    >
      <div className={"deskBody " + styles.team}>
        <h1>{t(b ? "Equipo" : "Mi equipo")}</h1>
        {status && (
          <p role="status">
            {t(
              status === "overlap"
                ? "Hay horarios pasados o solapados. No se ha publicado ningún turno."
                : status === "clockChange"
                  ? "La hora de inicio de alguna semana se salta o se repite por el cambio de hora. Elige otra hora de inicio. No se ha publicado ningún turno."
                  : status === "sent"
                    ? "Revisa el correo del negocio e introduce el código en la ficha del destinatario."
                    : status === "offered"
                      ? "El destinatario tiene 10 minutos para aceptar desde Mi equipo. Mantén tu sesión abierta."
                      : status === "ok"
                        ? "Cambios guardados"
                        : status === "mail"
                          ? "Guardado, pero falló el correo"
                          : "No se pudo guardar",
            )}
          </p>
        )}
        {b && (
          <details>
            <summary>{t("Invitar")}</summary>
            {editor()}
          </details>
        )}
        {b && members.length > 0 && (
          <form action={teamAction}>
            {fields(b.id)}
            <label>
              <input
                name="show"
                type="checkbox"
                value="yes"
                defaultChecked={b.showProfessionals}
              />
              {t("Mostrar nombres y permitir elegir profesional al reservar")}
            </label>
            {button("visibility", "Guardar cambios")}
          </form>
        )}
        {transfersEnabled && b && members.length > 0 && (
          <form action={ownershipAction}>
            {fields(b.id)}
            {button("revoke", "Anular transferencias pendientes")}
          </form>
        )}
        {!members.length && <p>{t("Sin miembros ni invitaciones")}</p>}
        {agendas.length > 1 && (
          <nav className={styles.agendas} aria-label={t("Agenda del negocio")}>
            {agendas.map((m) => (
              <Link
                key={m.id}
                prefetch={false}
                href={"?business=" + encodeURIComponent(m.businessId)}
                aria-current={m.id === selected?.id ? "page" : undefined}
              >
                {m.business.name}
              </Link>
            ))}
          </nav>
        )}
        {visibleMembers.map((m) =>
          b ? (
            <details key={m.id}>
              <summary>
                {m.name} · {t(m.role === "MANAGER" ? "Encargado" : "Empleado")}{" "}
                ·{" "}
                {t(
                  !m.enabled
                    ? "Inactivo"
                    : m.customerId
                      ? "Activo"
                      : m.expires <= now
                        ? "Caducada"
                        : "Pendiente",
                )}
              </summary>
              {editor(m)}
              {transfersEnabled && m.enabled && m.customerId && (
                <details>
                  <summary>{t("Transferir propiedad")}</summary>
                  <p>
                    {t(
                      "Al aceptar, esta persona tendrá acceso total y perderás tu acceso al negocio.",
                    )}{" "}
                    {m.email}
                  </p>
                  <form action={ownershipAction}>
                    {fields(b.id, m.id)}
                    {button("request", "Solicitar código")}
                  </form>
                  <form action={ownershipAction}>
                    {fields(b.id, m.id)}
                    <label>
                      {t("Código")}
                      <input
                        name="code"
                        autoComplete="one-time-code"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        required
                      />
                    </label>
                    <label>
                      <input type="checkbox" required name="ack" value="yes" />
                      {t("Confirmo la transferencia a esta persona")}
                    </label>
                    {button("approve", "Transferir propiedad")}
                  </form>
                </details>
              )}
              <form action={teamAction}>
                {fields(b.id, m.id)}
                {!m.customerId && button("resend", "Reenviar invitación")}
                {m.enabled
                  ? button("disable", m.customerId ? "Desactivar" : "Cancelar")
                  : m.customerId && button("enable", "Activar")}
              </form>
            </details>
          ) : (
            <section key={m.id}>
              <h2>{m.business.name}</h2>
              {offers
                .filter((o) => o.memberId === m.id)
                .map((o) => (
                  <form key={o.offer} action={ownershipAction}>
                    {fields(m.businessId, m.id)}
                    <input type="hidden" name="offer" value={o.offer} />
                    <strong>{t("Aceptar la propiedad del negocio")}</strong>
                    <p>
                      {t(
                        "Entrarás al panel del negocio con este correo y la nueva contraseña.",
                      )}{" "}
                      {m.email}
                    </p>
                    <label>
                      {t("Nueva contraseña")}
                      <input
                        type="password"
                        autoComplete="new-password"
                        name="password"
                        required
                        minLength={10}
                      />
                    </label>
                    <label>
                      {t("Repetir contraseña")}
                      <input
                        type="password"
                        autoComplete="new-password"
                        name="repeat"
                        required
                        minLength={10}
                      />
                    </label>
                    <label>
                      <input type="checkbox" name="ack" value="yes" required />
                      {t("Acepto la responsabilidad de administrar el negocio")}
                    </label>
                    {button("take", "Aceptar la propiedad del negocio")}
                  </form>
                ))}
              {!m.customerId ? (
                <form action={teamAction}>
                  {fields(m.businessId, m.id)}
                  {button("accept", "Aceptar invitación")}
                </form>
              ) : (
                <>
                  {m.permissions.includes("publish") && (
                    <Publish member={m} locale={locale} />
                  )}
                  {m.permissions.includes("services") && (
                    <ServiceForm
                      locale={locale}
                      sector={m.business.sector}
                      businessId={m.businessId}
                      action={teamAction}
                    />
                  )}
                  {m.permissions.includes("reports") &&
                    (report === m.id ? (
                      <>
                        <Link
                          href={"?business=" + encodeURIComponent(m.businessId)}
                        >
                          {t("Volver")}
                        </Link>
                        <Report
                          businessId={m.businessId}
                          locale={locale}
                          restaurant={isRestaurant(m.business.sector)}
                          year={year}
                          month={month}
                          staff={{
                            id: m.id,
                            exportCsv: m.permissions.includes("exportCsv"),
                          }}
                        />
                      </>
                    ) : (
                      <Link href={"?report=" + m.id}>{t("Informes")}</Link>
                    ))}
                  <Schedule id={m.id} session={me!.sessionId} locale={locale} />
                </>
              )}
            </section>
          ),
        )}
        {b && members.length > 0 && (
          <section>
            <h2>{t("Turnos")}</h2>
            <form>
              <input type="hidden" name="admin" value="1" />
              <select
                name="member"
                aria-label={t("Equipo")}
                defaultValue={member}
              >
                <option value="">{t("Equipo")}</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <button>{t("Filtrar")}</button>
            </form>
            {slots.map((s) => (
              <form key={s.id} action={teamAction}>
                {fields(b.id)}
                <input type="hidden" name="slot" value={s.id} />
                <label>
                  {when(s.start, locale)} · {s.service.title}{" "}
                  <select name="id" defaultValue={s.memberId ?? ""}>
                    <option value="">{t("Sin asignar")}</option>
                    {members
                      .filter(
                        (m) =>
                          m.id === s.memberId || (m.enabled && m.customerId),
                      )
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                  </select>
                </label>
                {button("assign", "Guardar cambios")}
              </form>
            ))}
          </section>
        )}
        {b && (
          <History
            businessId={b.id}
            locale={locale}
            members={members}
            filters={await searchParams}
          />
        )}
      </div>
    </Workspace>
  );

  async function Schedule({
    id,
    session,
    locale,
  }: {
    id: string;
    session: string;
    locale: string;
  }) {
    const m = await prisma.teamMember.findFirst({
      where: {
        id,
        enabled: true,
        business: { suspendedAt: null },
        customer: {
          sessions: { some: { id: session, expires: { gt: new Date() } } },
        },
      },
    });
    if (!m) return null;
    const can = (k: string) => m.permissions.includes(k);
    const schedule = await prisma.slot.findMany({
      where: {
        businessId: m.businessId,
        ...(can("all") ? {} : { memberId: id }),
        end: { gt: new Date(+now - 86400000) },
      },
      orderBy: { start: "asc" },
      take: 100,
      select: {
        id: true,
        start: true,
        end: true,
        memberId: true,
        open: true,
        member: { select: { name: true } },
        service: {
          select: {
            title: true,
            cents: can("payments"),
            payment: can("payments"),
          },
        },
        reservations: {
          where: {
            state: { in: ["REQUESTED", "CONFIRMED", "ABSENT", "ATTENDED"] },
          },
          select: {
            id: true,
            state: true,
            name: can("names"),
            email: can("contact") || can("blocks"),
            paid: can("payments"),
            partySize: true,
          },
        },
      },
    });
    const blocked = new Set(
      can("blocks")
        ? (
            await prisma.guestBlock.findMany({
              where: {
                businessId: m.businessId,
                email: {
                  in: schedule.flatMap((s) =>
                    s.reservations.map((r) => r.email),
                  ),
                },
              },
              select: { email: true },
            })
          ).map((b) => b.email)
        : [],
    );
    return schedule.length ? (
      schedule.map((s) => (
        <article key={s.id}>
          <strong>
            {when(s.start, locale)} · {s.service.title}{" "}
            {can("all") && " · " + (s.member?.name ?? t("Sin asignar"))}
            {can("payments") && " · " + price(s.service, locale)}
            {!s.open && " · " + t("Reservas cerradas")}
          </strong>
          {s.start > now &&
            can("availability") &&
            canManageSlot(m, s.memberId) && (
              <form action={teamAction}>
                {fields(m.businessId, s.id)}
                {s.open
                  ? button("close", "Cerrar turno")
                  : button("open", "Abrir turno")}
              </form>
            )}
          {s.reservations.map((r) => (
            <form key={r.id} action={teamAction}>
              {fields(m.businessId, r.id)}
              <span>
                {can("names") && r.name} {can("contact") && r.email} ×{" "}
                {r.partySize} ·{" "}
                {t(
                  (
                    {
                      REQUESTED: "Pendiente",
                      CONFIRMED: "Confirmada",
                      ATTENDED: "Asistió",
                      ABSENT: "No asistió",
                    } as Record<string, string>
                  )[r.state],
                )}
              </span>
              {(Object.keys(operations) as (keyof typeof operations)[])
                .filter(
                  (k) =>
                    canManageSlot(m, s.memberId) &&
                    can(operations[k]) &&
                    (operations[k] === "blocks"
                      ? blocked.has(r.email)
                        ? k === "UNBLOCK"
                        : k === "BLOCK"
                      : operations[k] === "payments"
                        ? r.state !== "REQUESTED" &&
                          (r.paid ? k === "UNPAID" : k === "PAID")
                        : s.start > now
                          ? r.state === "REQUESTED"
                            ? operations[k] === "review"
                            : r.state === "CONFIRMED" && k === "CANCELED"
                          : s.end <= now &&
                            r.state !== "REQUESTED" &&
                            operations[k] === "attendance" &&
                            k !== r.state),
                )
                .map((k) => (
                  <button name="intent" value={k} key={k}>
                    {t(labels[k])}
                  </button>
                ))}
            </form>
          ))}
        </article>
      ))
    ) : (
      <p>{t("Sin turnos")}</p>
    );
  }
}

async function Publish({
  member,
  locale,
}: {
  member: {
    businessId: string;
    id: string;
    permissions: string[];
    serviceIds: string[];
  };
  locale: string;
}) {
  const t = agendaText(locale);
  const team = canManageSlot(member, null);
  const businessId = member.businessId;
  const services = await prisma.service.findMany({
    where: {
      businessId,
      ...(!team && member.serviceIds.length
        ? { id: { in: member.serviceIds } }
        : {}),
    },
    select: { id: true, title: true, minutes: true },
    orderBy: { title: "asc" },
  });
  if (!services.length) return null;
  const people = team
    ? await prisma.teamMember.findMany({
        where: { businessId, enabled: true, customerId: { not: null } },
        select: { id: true, name: true, serviceIds: true },
        orderBy: { name: "asc" },
      })
    : [];
  return (
    <details>
      <summary>{t("Publicar horarios")}</summary>
      <form action={teamAction}>
        <input type="hidden" name="businessId" value={businessId} />
        {!team && <input type="hidden" name="professional" value={member.id} />}
        <SlotFields
          services={services.map((s) => ({
            id: s.id,
            label: s.title + " · " + s.minutes + " min",
            professionals: people
              .filter(
                (m) => !m.serviceIds.length || m.serviceIds.includes(s.id),
              )
              .map(({ id, name }) => ({ id, name })),
          }))}
        >
          <label>
            {t("Primer turno · hora peninsular española")}
            <input required name="local" type="datetime-local" />
          </label>
        </SlotFields>
        <button name="intent" value="publish">
          {t("Publicar horarios")}
        </button>
      </form>
    </details>
  );
}
