import CalendarDownload from "@/app/CalendarDownload";
import DataNotice from "../components/DataNotice";
import BusinessSearch, { SearchBox } from "./BusinessSearch";
import { Workspace, DateTile } from "../components/Workspace";
import { AreaSwitch, PanelNav } from "../empresa/AreaNav";
import PasswordInput from "../empresa/PasswordInput";
import PrivacyPanel from "../PrivacyPanel";
import { views, localSlot, period } from "@/app/lib/booking-calendar";
import Link from "next/link";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { Frame } from "../empresa/ui";
import SubmitButton from "@/app/SubmitButton";
import { prisma } from "@/app/lib/prisma";
import { hash, labels, active } from "@/app/lib/protection";
import { agendaText } from "@/app/lib/agenda-language";
import { when } from "@/app/lib/agenda";
import { customer, codeKey, googleEnabled } from "@/app/lib/customer";
import { account } from "./actions";
import "./customer.css";
import "../reservar/[slug]/calendar.css";

export default async function CustomerPage({
  searchParams,
}: {
  searchParams: Promise<{
    result?: string;
    tab?: string;
    slug?: string;
    msg?: string;
    page?: string;
    date?: string;
    q?: string;
    free?: string;
  }>;
}) {
  const {
    tab = "",
    slug = "",
    msg = "",
    page,
    date,
    q,
    free,
  } = await searchParams;
  const locale = await getLocale(),
    t = agendaText(locale);
  const L = (es: string, en: string, ca: string) =>
    locale === "en" ? en : locale === "ca" ? ca : es;
  const root = "/" + locale;
  const home = root + "/cliente";
  const back = /^[a-z0-9-]{1,60}$/.test(slug) ? slug : "";
  const link = (tab: string) =>
    home + "?tab=" + tab + (back ? "&slug=" + back : "");
  const me = await customer();
  const nonce = (await cookies()).get(codeKey)?.value;
  const challenge =
    tab === "verify" && nonce
      ? await prisma.customerCode.findFirst({
          where: {
            id: hash(nonce),
            expires: { gt: new Date() },
            attempts: { lt: 5 },
          },
          select: { purpose: true },
        })
      : null;
  const verify =
    challenge &&
    (me ? challenge.purpose === "delete" : challenge.purpose !== "delete");
  const signup = tab === "signup",
    reset = tab === "reset";
  const messages: Record<string, string> = {
    sent: L(
      "Te hemos enviado un código. Caduca en 10 minutos.",
      "We sent a code. It expires in 10 minutes.",
      "T’hem enviat un codi. Caduca en 10 minuts.",
    ),
    wrong: L(
      "Código incorrecto o caducado.",
      "Invalid or expired code.",
      "Codi incorrecte o caducat.",
    ),
    invalid: L(
      "Revisa el correo y la contraseña.",
      "Check your email and password.",
      "Revisa el correu i la contrasenya.",
    ),
    fields: L(
      "Revisa los campos y la longitud de la contraseña.",
      "Check the fields and password length.",
      "Revisa els camps i la longitud de la contrasenya.",
    ),
    mail: L(
      "No se pudo enviar el código. Inténtalo más tarde.",
      "Could not send code. Try later.",
      "No s’ha pogut enviar el codi. Torna-ho a provar més tard.",
    ),
    limit: L(
      "Demasiados intentos. Espera unos minutos.",
      "Too many attempts. Try later.",
      "Massa intents. Espera uns minuts.",
    ),
    saved: t("Cambios guardados."),
    deleted: L("Cuenta eliminada.", "Account deleted.", "Compte eliminat."),
    changed: L(
      "Contraseña actualizada. Vuelve a entrar.",
      "Password updated. Sign in again.",
      "Contrasenya actualitzada. Torna a entrar.",
    ),
    exists: L(
      "Ya tienes cuenta. Inicia sesión.",
      "You have an account. Sign in.",
      "Ja tens compte. Inicia sessió.",
    ),
    missing: L(
      "Crea una cuenta para empezar.",
      "Create an account first.",
      "Crea un compte per començar.",
    ),
    google: L(
      "No se pudo conectar con Google.",
      "Could not connect to Google.",
      "No s’ha pogut connectar amb Google.",
    ),
  };
  const notice =
    tab === "verify" && !verify
      ? messages.wrong
      : Object.hasOwn(messages, msg)
        ? messages[msg]
        : null;
  const login = t("Iniciar sesión"),
    create = t("Crear cuenta"),
    recover = t("Recuperar contraseña");
  const name = (
    <label>
      {t("Nombre")}
      <input
        name="name"
        required
        minLength={2}
        maxLength={90}
        autoComplete="name"
        defaultValue={me?.name}
      />
    </label>
  );
  const password = (
    <PasswordInput
      label={L("Nueva contraseña", "New password", "Contrasenya nova")}
      hint={L(
        "Mínimo 10 caracteres, máximo 72 bytes.",
        "At least 10 characters, up to 72 bytes.",
        "Mínim 10 caràcters, màxim 72 bytes.",
      )}
      name="password"

      autoComplete="new-password"
      minLength={10}
      maxLength={72}
      required
    />
  );
  const remove = L("Eliminar cuenta", "Delete account", "Eliminar compte");
  const warning = L(
    "Se borrarán tu perfil, favoritos y sesiones. Tus citas seguirán vigentes y podrás gestionarlas con un código desde el enlace del negocio.",
    "Your profile, favorites and sessions will be deleted. Bookings remain valid and accessible by code from each business link.",
    "S’esborraran el perfil, els favorits i les sessions. Les cites es mantindran i hi podràs accedir amb un codi des de l’enllaç del negoci.",
  );
  if (!me || verify)
    return (
      <Frame>
        <div className="customer authCard">
          <section className="stack">
            {!me && !verify && !reset && !back ? (
              <AreaSwitch />
            ) : (
              <small>{t("Área de clientes")}</small>
            )}
            <h1>
              {verify
                ? me
                  ? remove
                  : t("Verifica tu correo")
                : signup
                  ? create
                  : reset
                    ? recover
                    : login}
            </h1>
            {notice && (
              <p role="status" className="notice">
                {notice}
              </p>
            )}
            {me && <p>{warning}</p>}
            {!me && !verify && (
              <p>
                {L(
                  "Consulta tus citas de todos los negocios con el correo que usas al reservar.",
                  "See bookings across businesses with the email you use to book.",
                  "Consulta les cites de tots els negocis amb el correu que fas servir per reservar.",
                )}
              </p>
            )}
            <DataNotice />
            <form action={account} className="stack">
              <input type="hidden" name="slug" value={back} />
              {verify ? (
                <>
                  <label>
                    {t("Código de seis cifras")}
                    <input
                      required
                      name="code"
                      autoComplete="one-time-code"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      placeholder="000000"
                    />
                  </label>
                  {challenge.purpose === "link" && (
                    <p>
                      {L(
                        "Introduce el código para vincular Google a tu cuenta de BookMyHour.",
                        "Enter your code to link Google to your BookMyHour account.",
                        "Introdueix el codi per vincular Google al compte de BookMyHour.",
                      )}
                    </p>
                  )}
                  {!me && challenge.purpose !== "link" && (
                    <>
                      {challenge.purpose !== "reset" && name}
                      {password}
                      {challenge.purpose !== "reset" && (
                        <label className="check">
                          <input
                            type="checkbox"
                            required
                            name="accept"
                            value="yes"
                          />
                          <span>
                            {L("Acepto las", "I accept the", "Accepto les")}{" "}
                            <Link
                              target="_blank"
                              href={root + "/legal/use-terms"}
                            >
                              {L(
                                "condiciones de uso",
                                "terms of use",
                                "condicions d’ús",
                              )}
                            </Link>
                          </span>
                        </label>
                      )}
                    </>
                  )}
                </>
              ) : (
                <>
                  <label>
                    {t("Correo electrónico")}
                    <input
                      required
                      type="email"
                      name="email"
                      maxLength={254}
                      autoComplete="email"
                    />
                  </label>
                  {!signup && !reset && (
                    <PasswordInput
                      label={t("Contraseña")}
                      name="password"

                      required
                      autoComplete="current-password"
                    />
                  )}
                </>
              )}
              <SubmitButton
                value={
                  verify
                    ? "verify"
                    : signup
                      ? "signup"
                      : reset
                        ? "recover"
                        : "login"
                }
              >
                {verify
                  ? me
                    ? remove
                    : t("Verificar código")
                  : signup || reset
                    ? t("Enviar código")
                    : login}
              </SubmitButton>
            </form>
            {!verify && !reset && googleEnabled && (
              <a
                className="googleLink"
                href={"/api/customer/google/callback?start=" + locale}
              >
                {L(
                  "Continuar con Google",
                  "Continue with Google",
                  "Continua amb Google",
                )}
              </a>
            )}
            <div className="row">
              {me ? (
                <Link href={home}>{t("Volver")}</Link>
              ) : (
                <>
                  <Link href={link(signup || reset || verify ? "" : "signup")}>
                    {signup || reset || verify ? login : create}
                  </Link>
                  {!reset && <Link href={link("reset")}>{recover}</Link>}
                </>
              )}
            </div>
            {back && (
              <Link href={root + "/reservar/" + back}>
                {L("Volver a la agenda", "Back to booking", "Torna a l’agenda")}
              </Link>
            )}
            <small>
              {L(
                "Sesión de hasta 30 días.",
                "Sessions last up to 30 days.",
                "Sessió de fins a 30 dies.",
              )}{" "}
              · <Link href={root + "/legal/privacy"}>{t("Privacidad")}</Link>
            </small>
          </section>
        </div>
      </Frame>
    );
  const allTabs = [
    ["", t("Inicio")],
    ["bookings", t("Mis reservas")],
    ["history", t("Historial")],
    ["favorites", t("Favoritos")],
    ["profile", t("Mi perfil")],
    ["security", t("Seguridad")],
    ["privacy", t("Privacidad")],
  ];
  const searchTab = ["search", t("Negocios")];
  const tabs = [
    allTabs[0],
    searchTab,
    allTabs[1],
    allTabs[3],
    ["profile", t("Mi cuenta")],
  ];
  const current = [...allTabs, searchTab].find(([id]) => id === tab)?.[0] ?? "";
  const accountTab = allTabs.slice(4).some(([id]) => id === current);
  const subTabs = accountTab
    ? allTabs.slice(4)
    : current === "history" || current === "bookings"
      ? [["bookings", t("Próximas")], allTabs[2]]
      : [];
  const history = current === "history",
    start = current === "";
  const index = Math.max(
    0,
    Math.min(10000, parseInt(page || "1", 10) - 1 || 0),
  );
  const now = new Date();
  const today = localSlot(now).date;
  const dateKey =
    typeof date === "string" &&
    /^20\d{2}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date))
      ? date
      : today;
  const month = period(dateKey, "Mes");
  const calendar = current === "bookings" && !!date;
  const showMonth = (key: string) => link("bookings") + "&date=" + key;
  const range = calendar
    ? {
        start: {
          gte: new Date(Date.parse(month.first) - 86400000),
          lt: new Date(month.next),
        },
      }
    : {};
  const rows =
    start || history || current === "bookings"
      ? await prisma.reservation.findMany({
          where: {
            email: me.email,
            ...(history
              ? {
                  OR: [
                    { state: { notIn: active } },
                    { slot: { end: { lte: now } } },
                  ],
                }
              : {
                  state: { in: active },
                  slot: { end: { gt: now }, ...range },
                }),
          },
          orderBy: [
            { slot: { start: history ? "desc" : "asc" } },
            { id: "asc" },
          ],
          take: start ? 1 : calendar ? undefined : 11,
          skip: start || calendar ? 0 : index * 10,
          select: {
            id: true,
            state: true,
            slot: {
              select: {
                start: true,
                end: true,
                business: { select: { name: true, slug: true } },
                service: { select: { title: true } },
              },
            },
          },
        })
      : [];
  const counts = new Map<string, number>();
  if (calendar)
    for (const r of rows) {
      const key = localSlot(r.slot.start).date;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  const displayed = calendar
    ? rows.filter((r) => localSlot(r.slot.start).date === dateKey)
    : rows.slice(0, 10);
  const favorites =
    start || current === "favorites"
      ? await prisma.customerFavorite.findMany({
          where: { customerId: me.id },
          select: {
            business: { select: { slug: true, name: true, sector: true } },
          },
          orderBy: { business: { name: "asc" } },
          take: start ? 3 : undefined,
        })
      : [];
  const sessions =
    current === "security"
      ? await prisma.customerSession.findMany({
          where: { customerId: me.id, expires: { gt: now } },
          orderBy: { createdAt: "desc" },
        })
      : [];
  return (
    <Frame>
      <div className={start ? "customer customerHome" : "customer"}>
        <Workspace
          customer
          name={me.name}
          caption={t("Área de clientes")}
          action={
            <form action={account}>
              <SubmitButton className="light" value="logout">
                {t("Cerrar sesión")}
              </SubmitButton>
            </form>
          }
        />
        <PanelNav
          label={t("Área de clientes")}
          current={accountTab ? "profile" : history ? "bookings" : current}
          items={tabs.map(([id, title]) => ({ id, title, href: link(id) }))}
        />
        {!!subTabs.length && (
          <nav
            className="viewChoices"
            aria-label={accountTab ? t("Mi cuenta") : t("Mis reservas")}
          >
            {subTabs.map(([id, title]) => (
              <Link
                key={id}
                href={link(id)}
                aria-current={current === id ? "page" : undefined}
              >
                {title}
              </Link>
            ))}
          </nav>
        )}
        {notice && (
          <p role="status" className="notice">
            {notice}
          </p>
        )}
        {start && <SearchBox compact />}
        {current === "search" && (
          <BusinessSearch
            locale={locale}
            customerId={me.id}
            q={q}
            page={index + 1}
            available={free === "1"}
          />
        )}
        {(start || history || current === "bookings") && (
          <section>
            <div className="row">
              <h2>
                {start
                  ? L("Próxima cita", "Next booking", "Propera cita")
                  : history
                    ? t("Historial")
                    : t("Mis reservas")}
              </h2>
              {start && (
                <Link href={link("bookings")}>{t("Mis reservas")} →</Link>
              )}
            </div>
            {current === "bookings" && (
              <Link
                href={
                  calendar
                    ? link("bookings")
                    : showMonth(
                        rows[0] ? localSlot(rows[0].slot.start).date : today,
                      )
                }
              >
                {calendar ? L("Lista", "List", "Llista") : t("Calendario")}
              </Link>
            )}
            {calendar && (
              <div className="customerMonth">
                <div className="row">
                  <Link
                    aria-label={t("Atrás")}
                    href={showMonth(month.previous)}
                  >
                    ‹
                  </Link>
                  <strong>
                    {new Date(dateKey).toLocaleDateString(locale, {
                      month: "long",
                      year: "numeric",
                      timeZone: "UTC",
                    })}
                  </strong>
                  <Link
                    aria-label={t("Siguiente")}
                    href={showMonth(month.next)}
                  >
                    ›
                  </Link>
                </div>
                <div className="customerDays">
                  {[
                    "Lunes",
                    "Martes",
                    "Miércoles",
                    "Jueves",
                    "Viernes",
                    "Sábado",
                    "Domingo",
                  ].map((d) => (
                    <small key={d}>{t(d).slice(0, 2)}</small>
                  ))}
                  {month.days.map((day, i) => (
                    <Link
                      key={day}
                      href={showMonth(day)}
                      aria-current={day === dateKey ? "date" : undefined}
                      style={
                        i === 0
                          ? { gridColumnStart: month.offset + 1 }
                          : undefined
                      }
                      className={counts.has(day) ? "hasBookings" : ""}
                      aria-label={day + " · " + (counts.get(day) ?? 0)}
                    >
                      {Number(day.slice(-2))}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {!displayed.length && (
              <p className="emptyCopy">
                {L(
                  "Aquí no hay citas.",
                  "No bookings here.",
                  "Aquí no hi ha cites.",
                )}{" "}
                <Link href={link("search")}>{t("Buscar negocios")} →</Link>
              </p>
            )}
            {displayed.map(({ id, slot, state }) => (
              <div className="row customerRow" key={id}>
                <DateTile date={slot.start} />
                <div>
                  <small>{slot.business.name}</small>
                  <h3>{slot.service.title}</h3>
                  <time dateTime={slot.start.toISOString()}>
                    {when(slot.start, locale)}
                  </time>
                  <CalendarDownload
                    locale={locale}
                    now={now}
                    id={id}
                    state={state}
                    start={slot.start}
                    end={slot.end}
                    service={slot.service.title}
                    business={slot.business.name}
                  />
                </div>
                <span className="visitStatus" data-state={state}>
                  {t(labels[state])}
                </span>
                <Link
                  href={
                    root +
                    "/reservar/" +
                    slot.business.slug +
                    (history ? "" : "?tab=reservas#visit-" + id)
                  }
                >
                  {history
                    ? t("Calendario")
                    : L("Gestionar", "Manage", "Gestiona")}{" "}
                  →
                </Link>
              </div>
            ))}
            {!start && !calendar && (
              <div className="row">
                {index > 0 && (
                  <Link href={link(current) + "&page=" + index}>
                    ← {t("Atrás")}
                  </Link>
                )}
                {rows.length > 10 && (
                  <Link href={link(current) + "&page=" + (index + 2)}>
                    {t("Siguiente")} →
                  </Link>
                )}
              </div>
            )}
          </section>
        )}
        {(start || current === "favorites") && (
          <section>
            <div className="row">
              <h2>{t("Favoritos")}</h2>
              <Link href={link("search")}>{t("Buscar negocios")} →</Link>
            </div>
            {!favorites.length && (
              <p className="emptyCopy">
                {L(
                  "Guarda un negocio desde su calendario para volver a reservar.",
                  "Save a business from its calendar to book again.",
                  "Desa un negoci des del calendari per tornar a reservar.",
                )}
              </p>
            )}
            {favorites.map(({ business: b }) => (
              <div key={b.slug} className="row customerRow">
                <Link href={root + "/reservar/" + b.slug}>{b.name} ↗</Link>
                <small>{t(b.sector)}</small>
                {!start && (
                  <form action={account}>
                    <input type="hidden" name="from" value="favorites" />
                    <input type="hidden" name="slug" value={b.slug} />
                    <SubmitButton className="light" value="unstar">
                      {t("Quitar de favoritos")}
                    </SubmitButton>
                  </form>
                )}
              </div>
            ))}
          </section>
        )}
        {current === "privacy" && (
          <PrivacyPanel
            scope="cliente"
            user={me}
            result={(await searchParams).result}
          >
            <details>
              <summary>{remove}</summary>
              <p>{warning}</p>
              <form action={account}>
                <SubmitButton value="delete">{t("Enviar código")}</SubmitButton>
              </form>
            </details>
          </PrivacyPanel>
        )}
        {current === "profile" && (
          <section className="stack">
            <h2>{t("Mi perfil")}</h2>
            <p>{me.email}</p>
            <form className="stack" action={account}>
              {name}
              <label>
                {L(
                  "Vista inicial del calendario",
                  "Default calendar view",
                  "Vista inicial del calendari",
                )}
                <select name="view" defaultValue={me.calendarView}>
                  {views.map((view) => (
                    <option key={view} value={view}>
                      {t(view)}
                    </option>
                  ))}
                </select>
              </label>
              <SubmitButton value="profile">
                {t("Guardar cambios")}
              </SubmitButton>
            </form>
            <Link href={link("privacy")}>{remove}</Link>
          </section>
        )}
        {current === "security" && (
          <>
            <section>
              <h2>
                {L("Sesiones activas", "Active sessions", "Sessions actives")}
              </h2>
              {sessions.map((s) => (
                <p key={s.id}>
                  {s.id === me.sessionId ? "● " : ""}
                  {when(s.createdAt, locale)} → {when(s.expires, locale)}
                </p>
              ))}
              {sessions.length > 1 && (
                <form action={account}>
                  <SubmitButton className="light" value="revoke">
                    {L(
                      "Cerrar otras sesiones",
                      "Sign out other sessions",
                      "Tanca les altres sessions",
                    )}
                  </SubmitButton>
                </form>
              )}
            </section>
            <section>
              <form className="stack" action={account}>
                <PasswordInput
                  label={L(
                    "Contraseña actual",
                    "Current password",
                    "Contrasenya actual",
                  )}

                  required
                  name="current"
                  autoComplete="current-password"
                />
                {password}
                <SubmitButton value="password">
                  {L(
                    "Cambiar contraseña y cerrar sesiones",
                    "Change password and sign out everywhere",
                    "Canvia la contrasenya i tanca les sessions",
                  )}
                </SubmitButton>
              </form>
            </section>
          </>
        )}
      </div>
    </Frame>
  );
}
