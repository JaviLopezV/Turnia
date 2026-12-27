import { searchDirectory } from "./directory-actions";
import Pricing from "./Pricing";
import Planner from "./Planner";
import Overview from "./Overview";
import Directory from "./Directory";
import { localSlot } from "@/app/lib/booking-calendar";
import PanelNav from "./PanelNav";
import { cookies } from "next/headers";
import SpaceDashboardOutlined from "@mui/icons-material/SpaceDashboardOutlined";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import HistoryOutlined from "@mui/icons-material/HistoryOutlined";
import BarChartOutlined from "@mui/icons-material/BarChartOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import AccessTimeOutlined from "@mui/icons-material/AccessTimeOutlined";
import RuleOutlined from "@mui/icons-material/RuleOutlined";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import ShareOutlined from "@mui/icons-material/ShareOutlined";
import VerifiedUserOutlined from "@mui/icons-material/VerifiedUserOutlined";
import PeopleOutline from "@mui/icons-material/PeopleOutline";
import AddRounded from "@mui/icons-material/AddRounded";
import Report from "./Report";
import PrivacyPanel from "../PrivacyPanel";
import Agreement from "./Agreement";
import { currentAcceptance } from "@/app/lib/legal";
import { allowedBusiness, isRestaurant } from "@/app/lib/sectors";
import { agendaText, partyLabel } from "@/app/lib/agenda-language";
import { getLocale } from "next-intl/server";
import SubmitButton from "@/app/SubmitButton";
import Share from "./Share";
import Welcome from "./Welcome";
import Policies from "./Policies";
import { reservationLabel, active } from "@/app/lib/protection";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/app/lib/prisma";
import { platform } from "@/app/lib/platform";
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
    filter?: string;
    year?: string;
    month?: string;
  }>;
}) {
  const locale = await getLocale();
  const t = agendaText(locale);

  const { msg, history: past, tab, filter, year, month } = await searchParams;
  const b = await owner();
  if (!b) redirect(`/${locale}/empresa/acceso`);
  const restaurant = isRestaurant(b.sector);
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
        suspendedAt: true,
        acceptances: {
          where: currentAcceptance.some,
          orderBy: { acceptedAt: "desc" },
          take: 1,
          select: { acceptedAt: true, locale: true, version: true },
        },
      },
    }),
    prisma.slot.findFirst({ where: { businessId }, select: { id: true } }),
  ]);
  const tabs = [
    ["inicio", t("Inicio"), SpaceDashboardOutlined],
    ["turnos", t("Turnos"), CalendarMonthOutlined],
    ["historial", t("Historial"), HistoryOutlined],
    ["clientes", t("Clientes"), PeopleOutline],
    ["informes", t("Informes"), BarChartOutlined],
    ["servicios", t("Servicios"), Inventory2Outlined],
    ["horarios", t("Horarios"), AccessTimeOutlined],
    ["politicas", t("Políticas"), RuleOutlined],
    ["perfil", t("Perfil"), StorefrontOutlined],
    ["compartir", t("Compartir"), ShareOutlined],
    ["privacy", t("Privacidad"), VerifiedUserOutlined],
  ] as const;
  const current =
    past === "1"
      ? "historial"
      : (tabs.find(([key]) => key === tab)?.[0] ?? "inicio");
  const history = current === "historial";
  const showSlots = current === "turnos" || history;
  const slots = showSlots
    ? await prisma.slot.findMany({
        where: {
          businessId,
          end: history ? { lt: new Date() } : { gte: new Date() },
        },
        include: { service: true, reservations: true },
        orderBy: { start: history ? "desc" : "asc" },
      })
    : [];
  const blocks = showSlots
    ? await prisma.guestBlock.findMany({ where: { businessId } })
    : [];
  const misses = showSlots
    ? await prisma.reservation.groupBy({
        by: ["email"],
        where: { slot: { businessId }, state: "ABSENT" },
        _count: true,
      })
    : [];
  const now = new Date();
  const accepted = policy.acceptances[0];
  const eligible = allowedBusiness(b);
  return (
    <Frame
      logged
      initialDark={(await cookies()).get("panel-theme")?.value === "dark"}
    >
      <div className="desk">
        <aside aria-label={b.name}>
          <div className="businessHeading">
            <small>{t(b.sector)}</small>
            <h1>{b.name}</h1>
          </div>
          <PanelNav current={current} label={t("Panel del negocio")}>
            {tabs.map(([key, label, Icon]) => (
              <Link
                key={key}
                href={`?tab=${key}`}
                aria-current={current === key ? "page" : undefined}
              >
                <Icon fontSize="small" />
                {label}
              </Link>
            ))}
          </PanelNav>
          <Link
            className="publicLink"
            href={`/${locale}/reservar/${b.slug}?preview=1`}
          >
            {t("Página de reservas")} ↗
          </Link>
        </aside>
        <div className="deskBody">
          <Notice msg={msg} />
          {policy.suspendedAt && (
            <p className="notice" role="status">
              {t(
                "La plataforma ha suspendido las reservas nuevas de tu negocio. Puedes gestionar las citas existentes.",
              )}{" "}
              <a href={`mailto:${platform.email}`}>
                {t("Contactar con soporte")}
              </a>
            </p>
          )}
          {(!accepted || !eligible) && (
            <section>
              <h2>{t("Reservas nuevas en pausa")}</h2>
              {!eligible ? (
                <p>
                  {t(
                    "Solo se admiten negocios no sanitarios. Revisa la actividad en tu perfil.",
                  )}{" "}
                  <Link href="?tab=perfil">{t("Perfil")}</Link>
                </p>
              ) : (
                <form className="stack" action={manage}>
                  <Agreement />
                  <SubmitButton value="acceptLegal">
                    {t("Aceptar acuerdos")}
                  </SubmitButton>
                </form>
              )}
            </section>
          )}
          {current === "informes" && (
            <Report
              businessId={businessId}
              locale={locale}
              restaurant={restaurant}
              year={year}
              month={month}
            />
          )}
          {current === "clientes" && (
            <Directory initial={await searchDirectory()} />
          )}
          {current === "inicio" && firstSlot && (
            <Overview businessId={businessId} locale={locale} />
          )}
          {current === "inicio" && (
            <Welcome
              slug={b.slug}
              hasServices={services.length > 0}
              reviewed={policy.revision > 1}
              published={!!firstSlot}
            />
          )}
          {current === "compartir" && (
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
              {accepted && (
                <p>
                  <Link href={`/${accepted.locale}/legal/processing`}>
                    {t("Acuerdos aceptados")} · v{accepted.version.slice(0, 10)}
                  </Link>{" "}
                  · {when(accepted.acceptedAt, locale)}
                </p>
              )}
              <form action={manage} className="stack">
                <Profile b={b} />
                <SubmitButton value="profile">
                  {t("Guardar perfil")}
                </SubmitButton>
              </form>
            </section>
          )}
          {current === "servicios" && (
            <section id="servicios">
              <h2>{t("Servicios y tarifas")}</h2>
              {services.map((s) => (
                <div className="summaryLine" key={s.id}>
                  <span>
                    <strong>{s.title}</strong> · {s.minutes} min · {s.capacity}{" "}
                    {t(
                      restaurant
                        ? s.capacity === 1
                          ? "comensal"
                          : "comensales"
                        : s.capacity === 1
                          ? "plaza"
                          : "plazas",
                    )}
                    <small>
                      {restaurant
                        ? t("Restaurante")
                        : s.capacity === 1
                          ? t("Individual")
                          : t("Clase grupal")}
                    </small>
                  </span>
                  <b>{price(s, locale, restaurant)}</b>
                </div>
              ))}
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
                      {t(restaurant ? "Aforo por turno" : "Plazas")}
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
                  <Pricing methods={methods} />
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
            </section>
          )}
          {current === "horarios" && (
            <section id="horarios">
              <h2>{t("Disponibilidad")}</h2>
              {services.length ? (
                <form action={manage} className="stack">
                  <label>
                    {t("Servicio")}
                    <select name="id">
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title} · {s.minutes} min · {price(s, locale)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("Primer turno · hora peninsular española")}
                    <input required name="local" type="datetime-local" />
                  </label>
                  <div className="pair">
                    <label>
                      {t("Turnos seguidos")}
                      <input
                        type="number"
                        name="count"
                        min={1}
                        max={12}
                        required
                        defaultValue={1}
                      />
                    </label>
                    <label>
                      {t("Semanas")}
                      <input
                        name="weeks"
                        type="number"
                        min={1}
                        max={12}
                        defaultValue={1}
                        required
                      />
                    </label>
                  </div>
                  <small>
                    {t(
                      "Se repite el mismo día y a la misma hora cada semana. Una agenda admite un servicio a la vez. Si un turno ya ha pasado o se solapa, no se publica la serie.",
                    )}
                  </small>
                  <SubmitButton value="publish">
                    {t("Publicar horarios")}
                  </SubmitButton>
                </form>
              ) : (
                <p>
                  <Link href="?tab=servicios">
                    {t("Añade tu primer servicio")}
                  </Link>{" "}
                  {t("para publicar horarios.")}
                </p>
              )}
            </section>
          )}
          {showSlots && (
            <>
              <div className="row">
                <h2>{history ? t("Historial") : t("Próximos turnos")}</h2>
                {!history && (
                  <Link className="publishSlots" href="?tab=horarios">
                    <AddRounded fontSize="small" />
                    {t("Publicar horarios")}
                  </Link>
                )}
              </div>
              {!slots.length && <p>{t("No hay turnos en esta vista.")}</p>}
              {!!slots.length && (
                <Planner
                  key={current + String(filter)}
                  pendingOnly={!history && filter === "pending"}
                  now={now.toISOString()}
                  history={history}
                  events={slots.map((s) => ({
                    id: s.id,
                    title: s.service.title,
                    startsAt: s.start.toISOString(),
                    ...localSlot(s.start),
                    end: localSlot(s.end).time,
                    endsAt: s.end.toISOString(),
                    capacity: s.service.capacity,
                    open: s.open,
                    used: s.reservations
                      .filter((r) =>
                        ["CONFIRMED", "ATTENDED", "ABSENT"].includes(r.state),
                      )
                      .reduce((n, r) => n + r.partySize, 0),
                    pending:
                      s.start > now
                        ? s.reservations.filter((r) => r.state === "REQUESTED")
                            .length
                        : 0,
                    search: s.reservations
                      .map((r) => r.name + " " + r.email)
                      .join(" "),
                    detail: (
                      <section
                        className="slotCard"
                        key={s.id}
                        id={`turno-${s.id}`}
                        tabIndex={-1}
                      >
                        <div className="row">
                          <div className="slotInfo">
                            <time dateTime={s.start.toISOString()}>
                              <AccessTimeOutlined fontSize="small" />
                              {when(s.start, locale)} · {s.service.minutes} min
                            </time>
                            <h3>{s.service.title}</h3>
                            <div className="slotMeta">
                              <span>
                                <PeopleOutline fontSize="small" />
                                {s.reservations
                                  .filter((r) =>
                                    [
                                      "CONFIRMED",
                                      "ATTENDED",
                                      "ABSENT",
                                    ].includes(r.state),
                                  )
                                  .reduce((sum, r) => sum + r.partySize, 0)}
                                /{s.service.capacity}
                              </span>
                              {price(s.service, locale, restaurant)}
                            </div>
                          </div>
                          {!history && (
                            <>
                              <Action
                                id={s.id}
                                intent={s.open ? "close" : "open"}
                              >
                                {s.open
                                  ? t("Cerrar reservas")
                                  : t("Reabrir reservas")}
                              </Action>
                              {!s.open && !s.reservations.length && (
                                <Action id={s.id} intent="remove">
                                  {t("Eliminar turno")}
                                </Action>
                              )}
                            </>
                          )}
                        </div>
                        {s.reservations.map((r) => {
                          const blocked = blocks.some(
                            (x) => x.email === r.email,
                          );
                          const pending = r.state === "REQUESTED";
                          const action = (intent: string, title: string) => (
                            <Action
                              id={r.id}
                              intent={intent}
                              history={!!history}
                            >
                              {title}
                            </Action>
                          );
                          return (
                            <div
                              key={r.id}
                              className="reservation"
                              data-state={r.state}
                            >
                              <b>{r.name}</b> ·{" "}
                              <strong>
                                {t(reservationLabel(r.state, s.start, now))}{" "}
                                {r.paid && t("· Cobro validado")}
                              </strong>
                              <p>
                                {r.email} ·{" "}
                                {(restaurant || r.partySize > 1) &&
                                  partyLabel(r.partySize, locale) + " · "}
                                {misses.find((x) => x.email === r.email)
                                  ?._count || 0}{" "}
                                {t("ausencias · Ref.")} {r.id.slice(-6)}
                              </p>
                              <div className="row">
                                {pending &&
                                  !policy.suspendedAt &&
                                  s.start > now &&
                                  !blocked &&
                                  s.open &&
                                  action("CONFIRMED", t("Aprobar"))}
                                {pending &&
                                  s.start > now &&
                                  action("DECLINED", t("Rechazar"))}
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
                                    : t(
                                        "Reserva anterior a la verificación",
                                      )}{" "}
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
                                  {active.includes(r.state) &&
                                    s.start > now && (
                                      <details>
                                        <summary>{t("Cancelar")}</summary>
                                        {action(
                                          "CANCELED",
                                          t("Confirmar cancelación"),
                                        )}
                                      </details>
                                    )}
                                </div>
                              </details>
                            </div>
                          );
                        })}
                      </section>
                    ),
                  }))}
                />
              )}
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}
