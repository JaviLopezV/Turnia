import { BusinessSidebar } from "../empresa/BusinessNavigation";
import PanelNav from "../empresa/PanelNav";
import Planner from "../empresa/Planner";
import { localSlot } from "@/app/lib/booking-calendar";
import TeamForm, { TeamButton, TeamFeedback, Editor } from "./TeamForm";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import PeopleOutline from "@mui/icons-material/PeopleOutline";
import BarChartOutlined from "@mui/icons-material/BarChartOutlined";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";
import PersonOutline from "@mui/icons-material/PersonOutline";
import ArrowBack from "@mui/icons-material/ArrowBack";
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
import { ownershipAction } from "./actions";
import styles from "./team.module.css";

export default async function Team({
  searchParams,
}: {
  searchParams: Promise<{
    admin?: string;
    status?: string;
    view?: string;
    business?: string;
    report?: string;
    year?: string;
    month?: string;
    actor?: string;
    day?: string;
    event?: string;
  }>;
}) {
  const { admin, status, view, report, year, month, business } =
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
    <TeamButton value={intent}>{t(label)}</TeamButton>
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
  if (me && !members.length) redirect(home);
  const pending = members.filter((m) => !m.customerId);
  const can = (permission: string) =>
    selected?.permissions.includes(permission);
  const base = "?business=" + encodeURIComponent(selected?.businessId ?? "");
  const menus = [
    { id: "turnos", label: "Turnos", icon: CalendarMonthOutlined },
    ...(can("names") || can("contact")
      ? [{ id: "clients", label: "Clientes", icon: PeopleOutline }]
      : []),
    ...(can("services")
      ? [{ id: "services", label: "Servicios", icon: SettingsOutlined }]
      : []),
    ...(can("reports")
      ? [{ id: "reports", label: "Informes", icon: BarChartOutlined }]
      : []),
  ];
  const current =
    menus.find(
      (x) =>
        x.id ===
        (report && report === selected?.id
          ? "reports"
          : view === "history" || view === "publish"
            ? "turnos"
            : view),
    ) ?? menus[0];
  const role = (r: string) => t(r === "MANAGER" ? "Encargado" : "Empleado");
  const title = t(b ? "Equipo" : selected ? current.label : "Invitaciones");
  const adminTab =
    view === "activity" || view === "invitations" ? view : "members";
  const visibleMembers = b
    ? members.filter((m) =>
        adminTab === "invitations"
          ? !m.customerId
          : adminTab === "members" && !!m.customerId,
      )
    : members.filter((m) => !m.customerId || m.id === selected?.id);
  const services = b
    ? await prisma.service.findMany({
        where: { businessId: b.id },
        select: { id: true, title: true },
      })
    : [];
  const editor = (m?: (typeof members)[number]) => (
    <TeamForm>
      {fields(b!.id, m?.id)}
      <label>
        {t("Nombre")}
        <input
          name="name"
          minLength={1}
          required
          maxLength={80}
          defaultValue={m?.name}
        />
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
    </TeamForm>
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
      name={b?.name ?? selected?.business.name ?? me!.name}
      subtitle={selected ? role(selected.role) : t("Equipo")}
      profile={home + "?tab=" + (b ? "perfil" : "profile")}
      section={title}
      logout={b ? manage : account}
      business={!!(b || selected)}
      navigation={
        b ? (
          <BusinessSidebar business={b} current="equipo" />
        ) : (
          <>
            <small className="railLabel">
              {selected
                ? selected.business.name + " · " + role(selected.role)
                : t("Área profesional")}
            </small>
            <PanelNav current={current.id} label={t("Área profesional")}>
              {selected &&
                menus.map(({ id, label, icon: Icon }) => (
                  <Link
                    key={id}
                    href={base + "&view=" + id}
                    aria-current={current.id === id ? "page" : undefined}
                  >
                    <Icon fontSize="small" />
                    {t(label)}
                  </Link>
                ))}
              <Link href={home + "?tab=profile"}>
                <PersonOutline fontSize="small" />
                {t("Mi perfil")}
              </Link>
              <Link href={home}>
                <ArrowBack fontSize="small" />
                <span className="fullLabel">{t("Área de clientes")}</span>
                <span className="mobileLabel">{t("Mi cuenta")}</span>
              </Link>
            </PanelNav>
          </>
        )
      }
    >
      <div className="deskBody">
        <TeamFeedback />
        <div className={"row " + styles.heading}>
          <h1 className="sectionTitle">{title}</h1>
          {b && (
            <Editor
              primary
              title={t("Invitar empleado")}
              label={"+ " + t("Invitar empleado")}
            >
              {editor()}
            </Editor>
          )}
        </div>
        {b && (
          <nav className="sectionNav" aria-label={title}>
            {Object.entries({
              members: "Miembros",
              invitations: "Invitaciones",
              activity: "Historial de actividad",
            }).map(([id, label]) => (
              <Link
                key={id}
                href={"?admin=1&view=" + id}
                aria-current={id === adminTab ? "page" : undefined}
              >
                {t(label)}
                {id === "invitations" && pending.length > 0
                  ? " (" + pending.length + ")"
                  : ""}
              </Link>
            ))}
          </nav>
        )}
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
        {transfersEnabled && b && members.length > 0 && (
          <form action={ownershipAction}>
            {fields(b.id)}
            {button("revoke", "Anular transferencias pendientes")}
          </form>
        )}
        {b && adminTab !== "activity" && !visibleMembers.length && (
          <p className="notice">
            {t(adminTab === "members" ? "Sin miembros" : "Sin invitaciones")}
          </p>
        )}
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
        {selected && (
          <p className={styles.context}>
            {selected.business.name} · {role(selected.role)}
          </p>
        )}
        {visibleMembers.map((m) =>
          b ? (
            <div key={m.id} className={styles.member}>
              <div>
                <strong>{m.name}</strong>
                <small>{m.email}</small>
              </div>
              <span>{role(m.role)}</span>
              <span>
                {t(
                  !m.enabled
                    ? "Inactivo"
                    : m.customerId
                      ? "Activo"
                      : m.expires <= now
                        ? "Caducada"
                        : "Pendiente",
                )}
              </span>
              <Editor title={m.name} label={t("Editar")}>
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
                        <input
                          type="checkbox"
                          required
                          name="ack"
                          value="yes"
                        />
                        {t("Confirmo la transferencia a esta persona")}
                      </label>
                      {button("approve", "Transferir propiedad")}
                    </form>
                  </details>
                )}
                <TeamForm>
                  {fields(b.id, m.id)}
                  {!m.customerId && button("resend", "Reenviar invitación")}
                  {m.enabled
                    ? button(
                        "disable",
                        m.customerId ? "Desactivar" : "Cancelar",
                      )
                    : m.customerId && button("enable", "Activar")}
                </TeamForm>
              </Editor>
            </div>
          ) : (
            <div key={m.id}>
              {!m.customerId && (
                <h2>
                  {t("Invitación al equipo")} · {m.business.name}
                </h2>
              )}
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
                <TeamForm>
                  {fields(m.businessId, m.id)}
                  {button("accept", "Aceptar invitación")}
                </TeamForm>
              ) : (
                <>
                  {current.id === "turnos" && (
                    <nav className="sectionNav" aria-label={t("Turnos")}>
                      <Link
                        href={base}
                        aria-current={
                          view !== "history" &&
                          !(view === "publish" && can("publish"))
                            ? "page"
                            : undefined
                        }
                      >
                        {t("Próximos")}
                      </Link>
                      <Link
                        href={base + "&view=history"}
                        aria-current={view === "history" ? "page" : undefined}
                      >
                        {t("Historial")}
                      </Link>
                      {can("publish") && (
                        <Link
                          className="publishSlots"
                          href={base + "&view=publish"}
                          aria-current={view === "publish" ? "page" : undefined}
                        >
                          + {t("Publicar horarios")}
                        </Link>
                      )}
                    </nav>
                  )}
                  {current.id === "services" && can("services") && (
                    <ServiceForm
                      open
                      locale={locale}
                      sector={m.business.sector}
                      businessId={m.businessId}
                    />
                  )}
                  {current.id === "reports" && can("reports") && (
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
                  )}
                  {current.id === "turnos" &&
                  view === "publish" &&
                  can("publish") ? (
                    <Publish member={m} locale={locale} />
                  ) : (
                    (current.id === "turnos" || current.id === "clients") && (
                      <Schedule
                        id={m.id}
                        session={me!.sessionId}
                        locale={locale}
                      />
                    )
                  )}
                </>
              )}
            </div>
          ),
        )}
        {b && adminTab === "activity" && (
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
        end: view === "history" ? { lt: now } : { gte: now },
      },
      orderBy: { start: view === "history" ? "desc" : "asc" },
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
            capacity: true,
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
    if (current.id === "clients") {
      const clients = schedule.flatMap((s) =>
        s.reservations.map((r) => (
          <div key={r.id} className={styles.member}>
            <strong>{can("names") && r.name}</strong>
            <span>{can("contact") && r.email}</span>
            <span>{s.service.title}</span>
            <time>{when(s.start, locale)}</time>
          </div>
        )),
      );
      return clients.length ? (
        <>
          <h2>{t("Próximos turnos")}</h2>
          {clients}
        </>
      ) : (
        <p>{t("Sin turnos")}</p>
      );
    }
    const options =
      can("publish") && view !== "history" ? await staffServices(m) : [];
    return (
      <Planner
        key={id + view}
        allowCreate={options.length > 0}
        staff={{
          businessId: m.businessId,
          professional: canManageSlot(m, null) ? undefined : m.id,
        }}
        services={options}
        history={view === "history"}
        now={now.toISOString()}
        pendingOnly={false}
        events={schedule.map((s) => ({
          id: s.id,
          title: [
            s.service.title,
            can("all") && (s.member?.name ?? t("Sin asignar")),
          ]
            .filter(Boolean)
            .join(" · "),
          memberId: s.memberId,
          professional: can("all") ? s.member?.name : undefined,
          ...localSlot(s.start),
          startsAt: s.start.toISOString(),
          endsAt: s.end.toISOString(),
          end: localSlot(s.end).time,
          capacity: s.service.capacity,
          open: s.open,
          used: s.reservations.reduce(
            (n, r) => n + (r.state === "REQUESTED" ? 0 : r.partySize),
            0,
          ),
          pending: s.reservations.filter(
            (r) => r.state === "REQUESTED" && s.start > now,
          ).length,
          search: s.reservations
            .map((r) =>
              [can("names") && r.name, can("contact") && r.email]
                .filter(Boolean)
                .join(" "),
            )
            .join(" "),
          detail: (
            <article className="slotCard" key={s.id}>
              <strong>
                {when(s.start, locale)} · {s.service.title}{" "}
                {can("all") && " · " + (s.member?.name ?? t("Sin asignar"))}
                {can("payments") && " · " + price(s.service, locale)}
                {!s.open && " · " + t("Reservas cerradas")}
              </strong>
              {s.start > now &&
                can("availability") &&
                canManageSlot(m, s.memberId) && (
                  <TeamForm>
                    {fields(m.businessId, s.id)}
                    {s.open
                      ? button("close", "Cerrar turno")
                      : button("open", "Abrir turno")}
                  </TeamForm>
                )}
              {s.reservations.map((r) => (
                <TeamForm key={r.id}>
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
                      <TeamButton value={k} key={k}>
                        {t(labels[k])}
                      </TeamButton>
                    ))}
                </TeamForm>
              ))}
            </article>
          ),
        }))}
      />
    );
  }
}

type StaffMember = {
  businessId: string;
  id: string;
  permissions: string[];
  serviceIds: string[];
};
async function staffServices(member: StaffMember) {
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
  const people = team
    ? await prisma.teamMember.findMany({
        where: { businessId, enabled: true, customerId: { not: null } },
        select: { id: true, name: true, serviceIds: true },
        orderBy: { name: "asc" },
      })
    : [];
  return services.map((s) => ({
    id: s.id,
    label: s.title + " · " + s.minutes + " min",
    professionals: people
      .filter((m) => !m.serviceIds.length || m.serviceIds.includes(s.id))
      .map(({ id, name }) => ({ id, name })),
  }));
}
async function Publish({
  member,
  locale,
}: {
  member: StaffMember;
  locale: string;
}) {
  const t = agendaText(locale),
    services = await staffServices(member),
    businessId = member.businessId,
    team = canManageSlot(member, null);
  if (!services.length)
    return (
      <p>
        {t("Revisa el servicio y los acuerdos del negocio antes de publicar.")}
      </p>
    );
  return (
    <section>
      <TeamForm>
        <input type="hidden" name="businessId" value={businessId} />
        {!team && <input type="hidden" name="professional" value={member.id} />}
        <SlotFields services={services}>
          <label>
            {t("Primer turno · hora peninsular española")}
            <input required name="local" type="datetime-local" />
          </label>
        </SlotFields>
        <TeamButton value="publish">{t("Publicar horarios")}</TeamButton>
      </TeamForm>
    </section>
  );
}
