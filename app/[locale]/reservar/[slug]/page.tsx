import CalendarDownload from "@/app/CalendarDownload";
import DataNotice from "../../components/DataNotice";
import { customer } from "@/app/lib/customer";
import { account } from "../../cliente/actions";
import { bookingPauseReason, nonMedical } from "@/app/lib/sectors";
import { currentAcceptance, legalVersion } from "@/app/lib/legal";
import { agendaText } from "@/app/lib/agenda-language";
import { getLocale } from "next-intl/server";
import { owner } from "@/app/lib/owner";
import SubmitButton from "@/app/SubmitButton";
import Calendar from "./Calendar";
import { localSlot } from "@/app/lib/booking-calendar";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import { price } from "@/app/lib/agenda";
import { guest, hour, labels, rules, active } from "@/app/lib/protection";
import { localInbox } from "@/app/lib/guest-mail";
import { guestAction } from "@/app/lib/guest-actions";
import { Frame, Notice } from "../../empresa/ui";

export default async function Agenda({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    msg?: string;
    slot?: string;
    preview?: string;
    tab?: string;
  }>;
}) {
  const locale = await getLocale();
  const t = agendaText(locale);

  const { slug } = await params;
  const { msg, slot, preview, tab } = await searchParams;
  const b = await prisma.business.findUnique({
    where: { slug },
    include: {
      acceptances: { where: currentAcceptance.some, select: { id: true } },
    },
  });
  if (!b?.name) notFound();
  const accepting = !bookingPauseReason(b, b.acceptances.length > 0);
  const jar = await cookies();
  const key = "visit-" + b.id;
  const isOwner = (await owner())?.id === b.id;
  const managing = isOwner && preview !== "1";
  const me = isOwner ? null : await customer();
  const user = isOwner
    ? null
    : (me ?? (await guest(b.id, jar.get(key)?.value || "")));
  const favorite =
    me &&
    (await prisma.customerFavorite.findUnique({
      where: { customerId_businessId: { customerId: me.id, businessId: b.id } },
    }));
  const portal = "/" + locale + "/cliente";
  const sent = !isOwner && jar.has(key + "-code");
  const businessId = b.id;
  const now = new Date();
  const slots = await prisma.slot.findMany({
    where: {
      businessId,
      ...(managing
        ? { end: { gte: now } }
        : { open: true, start: { gt: new Date(+now + b.leadHours * hour) } }),
    },
    include: {
      service: true,
      _count: { select: { reservations: { where: { state: "CONFIRMED" } } } },
    },
    orderBy: { start: "asc" },
  });
  const available = slots.filter(
    (s) =>
      managing ||
      (accepting &&
        nonMedical(s.service.title) &&
        s.service.capacity > s._count.reservations),
  );
  const include = { slot: { include: { service: true } } };
  const [mine, history] = user
    ? await Promise.all([
        prisma.reservation.findMany({
          where: {
            email: user.email,
            state: { in: active },
            slot: { businessId, end: { gt: now } },
          },
          include,
          orderBy: { slot: { start: "asc" } },
        }),
        prisma.reservation.findMany({
          where: {
            email: user.email,
            slot: { businessId },
            OR: [{ state: { notIn: active } }, { slot: { end: { lte: now } } }],
          },
          include,
          orderBy: { slot: { start: "desc" } },
          take: 20,
        }),
      ])
    : [[], []];
  const dateOptions = { timeZone: "Europe/Madrid" } as const;
  const month = new Intl.DateTimeFormat(locale, {
    ...dateOptions,
    month: "short",
  });
  const weekday = new Intl.DateTimeFormat(locale, {
    ...dateOptions,
    weekday: "long",
  });
  const hidden = <input type="hidden" name="slug" value={slug} />;
  const booked = new Set(mine.map((r) => r.slotId));
  const businessName = b.name;
  function appointment(r: (typeof mine)[number]) {
    const { start, end, service } = r.slot;
    return (
      <article key={r.id} id={"visit-" + r.id} className="visitCard">
        <time className="visitDate" dateTime={start.toISOString()}>
          <span>{month.format(start).replace(".", "")}</span>
          <b>{localSlot(start).date.slice(-2)}</b>
        </time>
        <div className="visitInfo">
          <h3>{service.title}</h3>
          <span>
            <b>
              {localSlot(start).time} – {localSlot(end).time}
            </b>{" "}
            · {weekday.format(start)} · {localSlot(start).date.slice(0, 4)}
          </span>
        </div>
        <span className="visitStatus" data-state={r.state}>
          {t(labels[r.state])}
        </span>
        <div className="visitActions">
          <CalendarDownload
            locale={locale}
            now={now}
            id={r.id}
            state={r.state}
            start={start}
            end={end}
            service={service.title}
            business={businessName}
          />
          {r.conditions && (
            <details>
              <summary>{t("Condiciones aceptadas")}</summary>
              <p className="policyText">{r.conditions}</p>
            </details>
          )}
          {active.includes(r.state) && r.slot.start > now && (
            <details className="visitCancel">
              <summary>
                {r.state === "REQUESTED"
                  ? t("Retirar solicitud")
                  : t("Cancelar reserva")}
              </summary>
              {r.state === "CONFIRMED" &&
                +r.slot.start - +now < r.cancelHours * hour && (
                  <p>
                    {t(
                      "Se registrará como cancelación tardía. Consulta al centro sobre los pagos.",
                    )}
                  </p>
                )}
              <form action={guestAction}>
                {hidden}
                <input type="hidden" name="id" value={r.id} />
                <SubmitButton value="cancel">
                  {t("Confirmar cancelación")}
                </SubmitButton>
              </form>
            </details>
          )}
        </div>
      </article>
    );
  }
  return (
    <Frame>
      <div className="bookingIntro">
        <small>{t(b.sector)}</small>
        <div className="row">
          <h1>{b.name}</h1>
          {me && (
            <form action={account}>
              {hidden}
              <SubmitButton
                className="light"
                value={favorite ? "unstar" : "star"}
              >
                {favorite
                  ? "★ " + t("Quitar de favoritos")
                  : "☆ " + t("Añadir a favoritos")}
              </SubmitButton>
            </form>
          )}
        </div>
        <p>
          {t("Contacto del centro ·")} {b.contact}
        </p>
      </div>
      <DataNotice business={{ name: b.name, contact: b.contact }} />
      <Notice msg={msg} />
      {!accepting && (
        <p className="notice">
          {t(
            "Reservas nuevas en pausa. Puedes consultar o cancelar tus citas en Mis reservas.",
          )}
        </p>
      )}
      {localInbox && (
        <small>
          {t(
            "Modo local · Los mensajes se guardan en .local/mail.jsonl en el Mac. No se envían correos reales.",
          )}
        </small>
      )}
      {isOwner && (
        <div className="row ownerBar">
          <strong>
            {managing
              ? t("Vista de propietario")
              : t("Vista previa de cliente · Solo lectura")}
          </strong>
          <Link href={managing ? "?preview=1" : "?preview=0"}>
            {managing ? t("Vista previa como cliente") : t("Volver a gestión")}
          </Link>
          <Link href={`/${locale}/empresa`}>{t("Panel del negocio")}</Link>
        </div>
      )}
      <Calendar
        managing={managing}
        startOnBookings={tab === "reservas"}
        key={
          String(tab) +
          String(managing) +
          slug +
          ":" +
          (slot || "") +
          ":" +
          Boolean(user)
        }
        slug={slug}
        verified={!!user}
        customerName={me?.name}
        preference={me?.calendarView}
        initial={slot}
        revision={b.revision}
        policy={rules(b, locale)}
        legalVersion={legalVersion}
        today={localSlot(now).date}
        slots={available.map((s) => ({
          id: s.id,
          service: s.serviceId,
          title: s.service.title,
          minutes: s.service.minutes,
          price: price(s.service, locale),
          payable:
            s.service.cents > 0 &&
            !["Gratis", "Bono", "Cuota"].includes(s.service.payment),
          closed: !s.open || !accepting || !nonMedical(s.service.title),
          free: s.service.capacity - s._count.reservations,
          mine: booked.has(s.id),
          ...localSlot(s.start),
        }))}
      >
        <section id="acceso" inert={isOwner}>
          {user ? (
            <>
              <div className="row">
                <h2>
                  {t("Citas activas")}{" "}
                  <span className="visitCount">{mine.length}</span>
                </h2>
                <form action={guestAction}>
                  {hidden}
                  <SubmitButton className="light" value="logout">
                    {t("Cerrar sesión")}
                  </SubmitButton>
                </form>
              </div>
              <p>
                {user.email}{" "}
                {me ? (
                  <Link href={portal}>{t("Mi cuenta")} →</Link>
                ) : (
                  t("· Acceso temporal de una hora")
                )}
              </p>
              {!me && mine.length > 0 && (
                <p className="notice">
                  {t(
                    "Guarda tus citas de todos los negocios en una cuenta opcional.",
                  )}{" "}
                  <Link href={portal + "?tab=signup&slug=" + slug}>
                    {t("Crear cuenta")} →
                  </Link>
                </p>
              )}
              <div className="visitList">
                {mine.length ? (
                  mine.map(appointment)
                ) : (
                  <p>{t("No tienes reservas próximas en este centro.")}</p>
                )}
              </div>
              {!!history.length && (
                <details className="visitHistory" open={!mine.length}>
                  <summary>
                    {t("Historial")} · {t("Últimas 20 citas y cancelaciones")}
                  </summary>
                  <div className="visitList">{history.map(appointment)}</div>
                </details>
              )}
            </>
          ) : (
            <>
              <h2>
                {sent ? t("Introduce el código") : t("Verifica tu correo")}
              </h2>
              <p>
                {sent
                  ? t("El código caduca en 10 minutos. Tienes cinco intentos.")
                  : t(
                      "Necesitas un código para reservar o consultar tus citas. No necesitas crear una cuenta.",
                    )}
              </p>
              {!sent && (
                <p>
                  <Link href={portal + "?slug=" + slug}>
                    {t("Iniciar sesión")}
                  </Link>{" "}
                  ·{" "}
                  <Link href={portal + "?tab=signup&slug=" + slug}>
                    {t("Crear cuenta")}
                  </Link>
                </p>
              )}
              <form id="guestAccess" action={guestAction} className="stack">
                {hidden}
                {sent ? (
                  <label>
                    {t("Código de seis cifras")}
                    <input
                      name="code"
                      autoComplete="one-time-code"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      required
                    />
                  </label>
                ) : (
                  <>
                    <label>
                      {t("Correo electrónico")}
                      <input
                        type="email"
                        name="email"
                        required
                        autoComplete="email"
                        maxLength={254}
                      />
                    </label>
                    <label className="trap" aria-hidden="true">
                      {t("Dejar vacío")}
                      <input name="website" tabIndex={-1} autoComplete="off" />
                    </label>
                  </>
                )}
                <SubmitButton value={sent ? "verify" : "send"}>
                  {sent ? t("Verificar código") : t("Enviar código")}
                </SubmitButton>
              </form>
              {sent && (
                <form action={guestAction}>
                  {hidden}
                  <SubmitButton value="reset" className="light">
                    {t("Cambiar correo o solicitar otro código")}
                  </SubmitButton>
                </form>
              )}
            </>
          )}
          <p className="accessNote">
            {t(
              "Usamos tu correo para verificar el acceso y gestionar tus reservas.",
            )}{" "}
            <Link href={`/${locale}/legal/privacy`}>{t("Privacidad")}</Link> ·{" "}
            <Link href={`/${locale}/ayuda#clientes`}>
              {t("Ayuda para reservar")}
            </Link>
          </p>
        </section>
      </Calendar>
    </Frame>
  );
}
