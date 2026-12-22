import Clients from "./Clients";
import { Workspace, Upcoming } from "../components/Workspace";
import { googleEnabled } from "@/app/lib/customer";
import { cookies, headers } from "next/headers";
import { localSlot } from "@/app/lib/booking-calendar";
import {
  calendarRange,
  isMode,
  validDay,
  occupancy,
  slotStatus,
} from "@/app/lib/owner-calendar";
import { Calendar, Composer, SlotDetail } from "./Schedule";
import { PanelNav } from "./AreaNav";
import PrivacyPanel from "../PrivacyPanel";
import Agreement from "./Agreement";
import { legalVersion } from "@/app/lib/legal";
import { bookingPauseReason, nonMedical } from "@/app/lib/sectors";
import { agendaText } from "@/app/lib/agenda-language";
import { getLocale } from "next-intl/server";
import SubmitButton from "@/app/SubmitButton";
import Share from "./Share";
import Welcome from "./Welcome";
import Policies from "./Policies";
import { labels, active } from "@/app/lib/protection";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/app/lib/prisma";
import { owner } from "@/app/lib/owner";
import { methods, price, when } from "@/app/lib/agenda";
import { Action, Frame, Profile, Notice } from "./ui";
import { manage } from "./actions";

export default async function Panel({
  searchParams,
}: {
  searchParams: Promise<{
    msg?: string;
    history?: string;
    result?: string;
    tab?: string;
    day?: string;
    view?: string;
    filter?: string;
    slot?: string;
    page?: string;
    client?: string;
  }>;
}) {
  const locale = await getLocale();
  const t = agendaText(locale);

  const query = await searchParams;
  const { msg, history: past, tab } = query;
  const b = await owner();
  if (!b) redirect(`/${locale}/empresa/acceso`);
  const businessId = b.id;
  const services = await prisma.service.findMany({
    where: { businessId },
    orderBy: { title: "asc" },
  });
  const [policy, firstSlot] = await Promise.all([
    prisma.business.findUniqueOrThrow({
      where: { id: businessId },
      select: {
        revision: true,
        terms: true,
        googleId: true,
        acceptances: {
          where: { version: legalVersion },
          select: { acceptedAt: true, locale: true },
        },
      },
    }),
    prisma.slot.findFirst({ where: { businessId }, select: { id: true } }),
  ]);
  const settings = [
    ["perfil", t("Perfil")],
    ["politicas", t("Políticas")],
    ["privacy", t("Privacidad")],
  ];
  const tabs = [
    ["inicio", t("Inicio")],
    ["turnos", t("Mi agenda")],
    ["clientes", t("Clientes")],
    ["servicios", t("Servicios")],
    ["compartir", t("Compartir")],
    ["perfil", t("Configuración")],
  ];
  const current =
    past === "1"
      ? "historial"
      : ([...tabs, ...settings, ["historial"], ["horarios"]].find(
          ([id]) => id === tab,
        )?.[0] ?? (firstSlot ? "turnos" : "inicio"));
  const configuring = settings.some(([key]) => key === current);
  const history = current === "historial";
  const showSlots = current === "turnos" || history;
  const now = new Date();
  const today = localSlot(now).date;
  const day = validDay(query.day) ? query.day : today;
  const preferred = (await cookies()).get("turnia-view")?.value;
  const mobile = /Mobile|Android/i.test(
    (await headers()).get("user-agent") ?? "",
  );
  const view = history
    ? "list"
    : isMode(query.view)
      ? query.view
      : isMode(preferred)
        ? preferred
        : mobile
          ? "day"
          : "week";
  const filter = services.find((s) => s.id === query.filter)?.id ?? "";
  const context = { day, view, filter } as const;
  const { range, visible } = calendarRange(day, view);
  const where = { businessId, serviceId: filter || undefined };
  // Fetch only timestamps for the calendar markers. Madrid dates can start on the preceding UTC date.
  const starts =
    showSlots && view !== "list"
      ? await prisma.slot.findMany({
          where: {
            ...where,
            start: {
              gte: new Date(Date.parse(range.first) - 86400000),
              lt: new Date(range.next),
            },
          },
          select: { start: true },
        })
      : [];
  const counts: Record<string, number> = {};
  const selected = starts.filter(({ start }) => {
    const key = localSlot(start).date;
    counts[key] = (counts[key] ?? 0) + 1;
    return visible.includes(key);
  });
  const pageSize = 25;
  const page =
    view === "list" &&
    typeof query.page === "string" &&
    /^[1-9]\d{0,4}$/.test(query.page)
      ? Number(query.page)
      : 1;
  const actionContext = { ...context, page: String(page) };
  const listPage = (n: number) =>
    "?" + new URLSearchParams({ ...context, tab: current, page: String(n) });
  const fetched = showSlots
    ? await prisma.slot.findMany({
        where: {
          ...where,
          ...(view === "list"
            ? { end: history ? { lt: now } : { gte: now } }
            : { start: { in: selected.map((s) => s.start) } }),
        },
        ...(view === "list"
          ? { skip: (page - 1) * pageSize, take: pageSize + 1 }
          : {}),
        include: { service: true, reservations: true },
        orderBy: { start: history ? "desc" : "asc" },
      })
    : [];
  const more = view === "list" && fetched.length > pageSize;
  const slots = more ? fetched.slice(0, pageSize) : fetched;
  const options = services.map(
    ({ id, title, minutes, capacity, cents, payment }) => ({
      id,
      title,
      minutes,
      capacity,
      rate: price({ cents, payment }, locale),
    }),
  );
  const rows = slots.map((s) => ({
    s,
    ...occupancy(
      s.reservations.map((r) => r.state),
      s.start > now,
    ),
  }));
  const emails = [
    ...new Set(slots.flatMap((s) => s.reservations.map((r) => r.email))),
  ];
  const blocks = emails.length
    ? await prisma.guestBlock.findMany({
        where: { businessId, email: { in: emails } },
        select: { email: true },
      })
    : [];
  const misses = emails.length
    ? await prisma.reservation.groupBy({
        by: ["email"],
        where: { slot: { businessId }, state: "ABSENT", email: { in: emails } },
        _count: true,
      })
    : [];

  const blockedEmails = new Set(blocks.map((row) => row.email));
  const absences = new Map(misses.map((row) => [row.email, row._count]));
  const accepted = policy.acceptances[0];
  const reason = bookingPauseReason({ ...b, terms: policy.terms }, !!accepted);
  const paused = reason !== null;
  const upcoming =
    current === "inicio"
      ? await prisma.slot.findMany({
          where: { businessId, start: { gt: now } },
          orderBy: [{ start: "asc" }, { id: "asc" }],
          take: 3,
          select: {
            id: true,
            start: true,
            service: { select: { title: true, minutes: true } },
          },
        })
      : [];
  return (
    <Frame logged>
      <Workspace name={b.name} caption={t(b.sector)} />
      <PanelNav
        label={t("Panel del negocio")}
        current={
          configuring
            ? "perfil"
            : showSlots || current === "horarios"
              ? "turnos"
              : current
        }
        items={tabs.map(([id, title]) => ({ id, title, href: "?tab=" + id }))}
      />
      {configuring && (
        <nav className="viewChoices" aria-label={t("Configuración")}>
          {settings.map(([key, title]) => (
            <Link
              key={key}
              href={"?tab=" + key}
              aria-current={current === key ? "page" : undefined}
            >
              {title}
            </Link>
          ))}
        </nav>
      )}
      <Notice msg={msg} />
      {paused && (
        <section className="pauseNotice" aria-labelledby="pause-title">
          <h2 id="pause-title">{t("Reservas nuevas en pausa")}</h2>
          <p>
            {t(
              "Tu negocio no aparece en el buscador. Puedes gestionar las citas existentes, pero no publicar turnos ni aprobar solicitudes.",
            )}
          </p>
          {reason === "profile" ? (
            <>
              <p>
                {t(
                  "BookMyHour solo admite actividades no sanitarias. Si el nombre o la actividad son incorrectos, corrígelos en el perfil y guarda los cambios. Si prestas servicios sanitarios, la pausa se mantendrá.",
                )}
              </p>
              <Link href="?tab=perfil#perfil">{t("Revisar perfil")} →</Link>
            </>
          ) : reason === "slug" ? (
            <p>
              {t(
                "El enlace permanente contiene un término sanitario. Si se trata de un error, contacta con soporte para revisarlo.",
              )}{" "}
              <Link href={`/${locale}/ayuda#negocios`}>{t("Ayuda")} →</Link>
            </p>
          ) : reason === "terms" ? (
            <p>
              {t(
                "Las condiciones contienen términos sanitarios. Revisa el texto si se trata de un error.",
              )}{" "}
              <Link href="?tab=politicas#politicas">{t("Políticas")} →</Link>
            </p>
          ) : (
            <form className="stack" action={manage}>
              <p>
                {t(
                  "Revisa las condiciones y el acuerdo de tratamiento para reactivar las reservas. Las citas existentes se mantienen.",
                )}
              </p>
              <Agreement />
              <SubmitButton value="acceptLegal">
                {t("Aceptar acuerdos")}
              </SubmitButton>
            </form>
          )}
        </section>
      )}
      {current === "inicio" && (
        <div className="dashboardGrid">
          <Upcoming slots={upcoming} paused={paused} />
          <Welcome
            paused={paused}
            slug={b.slug}
            hasServices={services.length > 0}
            reviewed={policy.revision > 1}
            published={!!firstSlot}
          />
        </div>
      )}
      {current === "clientes" && (
        <Clients
          businessId={businessId}
          locale={locale}
          client={typeof query.client === "string" ? query.client : undefined}
          page={
            typeof query.page === "string" && /^[1-9]\d{0,4}$/.test(query.page)
              ? Number(query.page)
              : 1
          }
        />
      )}
      {!paused && current === "compartir" && (
        <section>
          <h2>{t("Comparte tu agenda")}</h2>
          <Share slug={b.slug} name={b.name} />
        </section>
      )}
      {current === "politicas" && <Policies businessId={businessId} />}
      {current === "privacy" && (
        <PrivacyPanel
          scope="empresa"
          user={b}
          result={(await searchParams).result}
        />
      )}
      {current === "perfil" && (
        <section id="perfil">
          <h2>{t("Perfil y contacto")}</h2>
          {policy.googleId ? (
            <p>
              <strong>{t("Google vinculado")}</strong> ·{" "}
              {t(
                "Si no creaste una contraseña, cierra sesión y usa «¿Has olvidado tu contraseña?» para definirla.",
              )}
            </p>
          ) : (
            googleEnabled && (
              <p>
                {t(
                  "Para vincular Google, cierra sesión y elige «Continuar con Google» con el correo de tu negocio. Necesitarás tu contraseña de BookMyHour.",
                )}
              </p>
            )
          )}
          {accepted && (
            <p>
              <Link href={`/${accepted.locale}/legal/processing`}>
                {t("Acuerdos aceptados")} · v{legalVersion.slice(0, 10)}
              </Link>{" "}
              · {when(accepted.acceptedAt, locale)}
            </p>
          )}
          <form action={manage} className="stack">
            <Profile b={b} />
            <SubmitButton value="profile">{t("Guardar perfil")}</SubmitButton>
          </form>
        </section>
      )}
      {current === "servicios" && (
        <section id="servicios">
          <h2>{t("Servicios y tarifas")}</h2>
          {services.map((s) => (
            <p key={s.id}>
              <strong>{s.title}</strong> · {s.minutes} min · {s.capacity}{" "}
              {t("plazas")}
              <br />
              {price(s, locale)}
            </p>
          ))}
          {!paused && (
            <details open={!services.length}>
              <summary>{t("+ Nuevo servicio")}</summary>
              <form action={manage} className="stack">
                <label>
                  {t("Nombre público")}
                  <input
                    name="title"
                    required
                    minLength={2}
                    maxLength={90}
                    placeholder={t("Clase de iniciación")}
                  />
                </label>
                <div className="pair">
                  <label>
                    {t("Minutos")}
                    <input
                      name="minutes"
                      type="number"
                      min={5}
                      max={480}
                      required
                      defaultValue={60}
                    />
                  </label>
                  <label>
                    {t("Plazas")}
                    <input
                      type="number"
                      name="capacity"
                      min={1}
                      max={500}
                      required
                      defaultValue={b.sector === "Escuela de música" ? 1 : 10}
                    />
                  </label>
                </div>
                <label>
                  {t("Forma de cobro")}
                  <select name="payment">
                    {methods.map((m) => (
                      <option key={m} value={m}>
                        {t(m)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("Precio por plaza (€)")}
                  <input
                    type="number"
                    step=".01"
                    min="0"
                    max="999999.99"
                    name="amount"
                    required
                    defaultValue={0}
                  />
                </label>
                <small>
                  {t(
                    "Para bono, cuota o gratis se ignora el precio. Los pagos y saldos se gestionan fuera de la plataforma. Para cambiar el precio, crea otro servicio. Los turnos anteriores mantienen su tarifa.",
                  )}
                </small>
                <SubmitButton value="service">
                  {t("Añadir servicio")}
                </SubmitButton>
              </form>
            </details>
          )}
        </section>
      )}
      {paused && (current === "horarios" || current === "compartir") && (
        <Link href="?tab=turnos">← {t("Mi agenda")}</Link>
      )}
      {!paused && current === "horarios" && (
        <section id="horarios">
          <div className="row">
            <h2>{t("Crear turno")}</h2>
            <Link
              href={"?" + new URLSearchParams({ tab: "turnos", ...context })}
            >
              ← {t("Mi agenda")}
            </Link>
          </div>
          {services.length ? (
            <Composer context={context} today={today} services={options} />
          ) : (
            <p>
              <Link href="?tab=servicios">{t("Añade tu primer servicio")}</Link>{" "}
              {t("para publicar horarios.")}
            </p>
          )}
        </section>
      )}
      {showSlots && (
        <>
          <Calendar
            context={context}
            today={today}
            services={options}
            counts={counts}
            paused={paused}
            history={history}
          />
          {(more || page > 1) && (
            <div className="row">
              {page > 1 && (
                <Link href={listPage(page - 1)}>← {t("Atrás")}</Link>
              )}
              <small>
                {t("Página")} {page} · {t("Resumen de esta página")}
              </small>
              {more && (
                <Link href={listPage(page + 1)}>{t("Siguiente")} →</Link>
              )}
            </div>
          )}
          <div className="slotTotals">
            <h2>
              {view === "list"
                ? history
                  ? t("Historial")
                  : t("Próximos turnos")
                : view === "week"
                  ? t("Semana")
                  : new Date(day).toLocaleDateString(locale, {
                      timeZone: "UTC",
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
            </h2>
            <span>
              {t("Turnos")} <b>{rows.length}</b>
            </span>
            <span>
              {t("Reservas")} <b>{rows.reduce((n, r) => n + r.booked, 0)}</b>
            </span>
            <span>
              {t("Pendientes")} <b>{rows.reduce((n, r) => n + r.pending, 0)}</b>
            </span>
          </div>
          {!slots.length && (
            <section>
              <p>{t("No hay turnos en esta vista.")}</p>
              {!paused && !history && (view === "list" || day >= today) && (
                <Link
                  href={
                    "?" +
                    new URLSearchParams({
                      tab: "horarios",
                      ...context,
                      day: view === "list" ? today : day,
                    })
                  }
                >
                  ＋ {t("Crear turno")}
                </Link>
              )}
            </section>
          )}
          {rows.map(({ s, booked, pending }) => {
            const ended = s.end <= now;
            const restricted = paused || !nonMedical(s.service.title);
            const state = slotStatus(s, now, booked, restricted);
            return (
              <SlotDetail
                key={s.id}
                initial={query.slot === s.id}
                title={s.service.title}
                summary={
                  <>
                    <time dateTime={s.start.toISOString()}>
                      {localSlot(s.start).time}
                      <small>
                        {s.start.toLocaleDateString(locale, {
                          timeZone: "Europe/Madrid",
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}
                      </small>
                    </time>
                    <span className="slotTitle">
                      {s.service.title}
                      <small>
                        {s.service.minutes} min · {booked}/{s.service.capacity}{" "}
                        {t("Plazas")}
                      </small>
                      <progress
                        value={booked}
                        max={s.service.capacity}
                        aria-label={t("Reservas")}
                      />
                    </span>
                    <span
                      className="slotState"
                      data-open={state === "Disponible"}
                      data-paused={state === "En pausa"}
                    >
                      {t(state)}
                      {pending > 0 && (
                        <small>
                          {t("Pendientes")}: {pending}
                        </small>
                      )}
                    </span>
                  </>
                }
              >
                <div id={`turno-${s.id}`}>
                  <div className="row">
                    <div>
                      <small>
                        {when(s.start, locale)} · {s.service.minutes} min
                      </small>
                      <h3>
                        {s.service.title} · {booked}/{s.service.capacity} ·{" "}
                        {price(s.service, locale)}
                      </h3>
                    </div>
                    {!ended && (
                      <>
                        {restricted && (
                          <strong>{t("Reservas nuevas en pausa")}</strong>
                        )}
                        {(s.open || !restricted) && (
                          <Action
                            context={actionContext}
                            id={s.id}
                            intent={s.open ? "close" : "open"}
                          >
                            {s.open
                              ? t("Cerrar reservas")
                              : t("Reabrir reservas")}
                          </Action>
                        )}
                        {!s.open && !s.reservations.length && (
                          <Action
                            context={actionContext}
                            id={s.id}
                            intent="remove"
                          >
                            {t("Eliminar turno")}
                          </Action>
                        )}
                      </>
                    )}
                  </div>
                  {s.reservations.map((r) => {
                    const blocked = blockedEmails.has(r.email);
                    const pending = r.state === "REQUESTED";
                    const action = (intent: string, title: string) => (
                      <Action
                        context={actionContext}
                        id={r.id}
                        intent={intent}
                        history={!!history}
                      >
                        {title}
                      </Action>
                    );
                    return (
                      <div key={r.id} className="reservation">
                        <strong>
                          {pending && s.start <= now
                            ? t("Solicitud vencida")
                            : t(labels[r.state])}{" "}
                          {r.paid && "· Cobro validado"}
                        </strong>
                        <p>
                          <Link href={`?tab=clientes&client=${r.id}`}>
                            {r.name}
                          </Link>{" "}
                          · {r.email} · {absences.get(r.email) ?? 0}{" "}
                          {t("ausencias · Ref.")} {r.id.slice(-6)}
                        </p>
                        <div className="row">
                          {pending &&
                            s.start > now &&
                            !restricted &&
                            !blocked &&
                            s.open &&
                            action("CONFIRMED", t("Aprobar"))}
                          {pending && action("DECLINED", t("Rechazar"))}
                          {s.end <= now &&
                            ["CONFIRMED", "ATTENDED", "ABSENT"].includes(
                              r.state,
                            ) && (
                              <>
                                {r.state !== "ATTENDED" &&
                                  action("ATTENDED", t("Asistió"))}
                                {r.state !== "ABSENT" &&
                                  action("ABSENT", t("No se presentó"))}
                              </>
                            )}
                          {s.service.payment !== "Gratis" &&
                            ["CONFIRMED", "ATTENDED", "ABSENT"].includes(
                              r.state,
                            ) &&
                            action(
                              r.paid ? "UNPAID" : "PAID",
                              r.paid
                                ? t("Retirar validación")
                                : t("Validar cobro o saldo"),
                            )}
                        </div>
                        <details>
                          <summary>
                            {t("Condiciones y gestión del cliente")}
                          </summary>
                          <p>
                            {r.acceptedAt
                              ? when(r.acceptedAt, locale)
                              : t("Reserva anterior a la verificación")}{" "}
                            · {r.conditions}
                          </p>
                          <p>
                            {t(
                              "El bloqueo impide nuevas reservas en este negocio. Las citas ya confirmadas se mantienen.",
                            )}
                          </p>
                          <div className="row">
                            {action(
                              blocked ? "UNBLOCK" : "BLOCK",
                              blocked
                                ? t("Desbloquear cliente")
                                : t("Bloquear cliente"),
                            )}
                            {active.includes(r.state) && s.start > now && (
                              <details>
                                <summary>{t("Cancelar")}</summary>
                                {action("CANCELED", t("Confirmar cancelación"))}
                              </details>
                            )}
                          </div>
                        </details>
                      </div>
                    );
                  })}
                </div>
              </SlotDetail>
            );
          })}
        </>
      )}
    </Frame>
  );
}
