import CustomerSidebar from "../../cliente/CustomerSidebar";
import CalendarArt from "../../components/CalendarArt";
import Workspace from "../../components/Workspace";
import { BusinessSidebar } from "../../empresa/BusinessNavigation";
import { manage } from "../../empresa/actions";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import ContactMailOutlined from "@mui/icons-material/ContactMailOutlined";
import { customer } from "@/app/lib/customer";
import { account } from "../../cliente/actions";
import { allowedBusiness, isRestaurant, nonMedical } from "@/app/lib/sectors";
import { currentAcceptance } from "@/app/lib/legal";
import { agendaText, partyLabel } from "@/app/lib/agenda-language";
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
import {
  guest,
  hour,
  currentReservations,
  reservationLabel,
  rules,
  active,
} from "@/app/lib/protection";
import { localInbox } from "@/app/lib/guest-mail";
import { guestAction } from "@/app/lib/guest-actions";
import { Frame, Notice } from "../../empresa/ui";
import { origin } from "@/app/lib/public-site";
import { platform } from "@/app/lib/platform";
import type { Metadata } from "next";
import { cache } from "react";
import CalendarDownload from "../../components/CalendarDownload";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{
    msg?: string;
    slot?: string;professional?:string;
    preview?: string;
    tab?: string;
  }>;
};

const findAgenda = cache(async (slug: string) =>
  prisma.business.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      name: true,
      sector: true,
      contact: true,
      terms: true,
      leadHours: true,
      cancelHours: true,
      maxActive: true,
      maxDaily: true,
      revision: true,
      review: true,
      reviewAfter: true,
      suspendedAt: true,showProfessionals:true,
      acceptances: { where: currentAcceptance.some, select: { id: true } },
    },
  }),
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const b = await findAgenda(slug);
  const robots = { index: false, follow: true };
  if (!b?.name) {
    return { title: agendaText(locale)("Agenda no encontrada"), robots };
  }
  const t = agendaText(locale);
  const title = b.name + " | " + platform.name;
  const description =
    !b.suspendedAt &&
    allowedBusiness(b) &&
    b.acceptances.length > 0 &&
    nonMedical(b.terms)
      ? t("Consulta horarios y reserva con tu correo, sin crear una cuenta.")
      : t("Consulta la agenda del negocio.");
  const url =
    origin && `${origin}/${locale}/reservar/${encodeURIComponent(b.slug)}`;
  return {
    title,
    description,
    robots,
    alternates: url ? { canonical: url } : undefined,
    openGraph: { title, description, url, siteName: platform.name },
  };
}

export default async function Agenda({ params, searchParams }: Props) {
  const locale = await getLocale();
  const t = agendaText(locale);
  const { slug } = await params;
  const { msg, slot, preview, tab,professional } = await searchParams;
  const b = await findAgenda(slug);
  if (!b?.name) notFound();
  const restaurant = isRestaurant(b.sector);
  const accepting =
    !b.suspendedAt &&
    allowedBusiness(b) &&
    b.acceptances.length > 0 &&
    nonMedical(b.terms);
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
  const { id: businessId, name: businessName } = b;
  const now = new Date();
  const slots = await prisma.slot.findMany({
    where: {
      businessId,
      ...(managing
        ? { end: { gte: now } }
        : {OR:[{memberId:null},{member:{enabled:true,customerId:{not:null}}}], open: true, start: { gt: new Date(+now + b.leadHours * hour) } }),
    },
    include: {
      member:{select:{name:true}},service: true,
      reservations: {
        where: { state: "CONFIRMED" },
        select: { partySize: true },
      },
    },
    orderBy: { start: "asc" },
  });
  const available = slots
    .map((s) => ({
      ...s,
      free:
        s.service.capacity -
        s.reservations.reduce((sum, r) => sum + r.partySize, 0),
    }))
    .filter(
      (s) =>
        managing || (accepting && nonMedical(s.service.title) && s.free > 0),
    );
  const include = { slot: { include: { service: true } } };
  const [mine, history] = user
    ? await Promise.all([
        prisma.reservation.findMany({
          where: {
            email: user.email,
            ...currentReservations(now),
            slot: { businessId },
          },
          include,
          orderBy: { slot: { start: "asc" } },
        }),
        prisma.reservation.findMany({
          where: {
            email: user.email,
            slot: { businessId },
            NOT: currentReservations(now),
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
          <small>{price(service, locale, restaurant)}</small>
          <br />
          <span>
            <b>
              {localSlot(start).time} – {localSlot(end).time}
            </b>{" "}
            · {weekday.format(start)} · {localSlot(start).date.slice(0, 4)}
            {(restaurant || r.partySize > 1) &&
              " · " + partyLabel(r.partySize, locale)}
          </span>
        </div>
        <span className="visitStatus" data-state={r.state}>
          {t(reservationLabel(r.state, start, now))}
        </span>
        <div className="visitActions">
          {r.state === "CONFIRMED" && start > now && (
            <CalendarDownload
              locale={locale}
              event={{
                id: r.id,
                start,
                end,
                createdAt: r.createdAt,
                title: service.title,
                business: businessName,
              }}
            />
          )}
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
  const booking = (
    <div className="bookingPage">
      {isOwner && (
        <div className="ownerBar">
          <strong>
            <VisibilityOutlined fontSize="small" />
            {managing
              ? t("Vista de propietario")
              : t("Vista previa de cliente · Solo lectura")}
          </strong>
          <Link href={managing ? "?preview=1" : "?preview=0"}>
            {managing ? t("Vista previa como cliente") : t("Volver a gestión")}
          </Link>
          <Link href={`/${locale}/empresa`}>
            <ArrowBackRounded fontSize="small" />
            {t("Panel del negocio")}
          </Link>
        </div>
      )}
      {me && favorite && <Link href={`/${locale}/cliente?tab=favorites`}>← {t("Favoritos")}</Link>}
<div className="bookingIntro">
        <div>
          <small>
            <StorefrontOutlined fontSize="small" />
            {t(b.sector)}
          </small>
          <h1>{businessName}</h1>
          <p>
            <ContactMailOutlined fontSize="small" />
            <span>
              <span className="visually-hidden">
                {t("Contacto del centro ·")}{" "}
              </span>
              {b.contact}
            </span>
          </p>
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
        {!me && <CalendarArt />}
      </div>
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
      <Calendar
        business={businessName}
        managing={managing}
        preview={isOwner && !managing}
        restaurant={restaurant}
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
        initialProfessional={typeof professional==="string"?professional:undefined}
        initial={
          tab === "reservas" && mine.some((r) => r.slotId === slot)
            ? undefined
            : slot
        }
        revision={b.revision}
        policy={rules(b, locale)}
        today={localSlot(now).date}
        slots={available.map((s) => ({
          id: s.id,
          service: s.serviceId,
          instant:s.start.toISOString(),
          professional:(b.showProfessionals||managing)&&s.member&&s.memberId?{id:s.memberId,name:s.member.name}:null,
          title: s.service.title,
          capacity: s.service.capacity,
          minutes: s.service.minutes,
          price: price(s.service, locale, restaurant),
          closed: !s.open,
          free: s.free,
          mine: booked.has(s.id),
          ...localSlot(s.start),
        }))}
      >
        <section id="acceso">
          {isOwner ? (
            <p className="notice">{t("Vista previa de cliente · Solo lectura")}</p>
          ) : user ? (
            <>
              <div className="row">
                <h2>
                  {t("Citas activas")}{" "}
                  <span className="visitCount">{mine.length}</span>
                </h2>
                {!me&&<form action={guestAction}>
                  {hidden}
                  <SubmitButton className="light" value="logout">
                    {t("Cerrar sesión")}
                  </SubmitButton>
                </form>}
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
              {mine
                .filter((r) => r.slotId === slot)
                .map((r) => (
                  <div
                    key={r.id}
                    role="status"
                    className="receiptBanner"
                    data-pending={r.state === "REQUESTED"}
                  >
                    <h2>{t(reservationLabel(r.state, r.slot.start, now))}</h2>
                    <strong>
                      {businessName} · {r.slot.service.title}
                    </strong>
                    <p>
                      {r.slot.start.toLocaleDateString(locale, {
                        ...dateOptions,
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}{" "}
                      · {localSlot(r.slot.start).time} ·{" "}
                      {(restaurant || r.partySize > 1) && partyLabel(r.partySize, locale) + " · "}
                      {price(r.slot.service, locale, restaurant)}
                    </p>
                    {r.state === "REQUESTED" && (
                      <p>
                        {t(
                          "Una solicitud pendiente no ocupa plaza. Comprueba el estado en Mis reservas.",
                        )}
                      </p>
                    )}
                    {r.conditions && (
                      <details>
                        <summary>{t("Condiciones aceptadas")}</summary>
                        <p className="policyText">{r.conditions}</p>
                      </details>
                    )}
                    <a href={"#visit-" + r.id}>{t("Mi reserva")} ↓</a>
                  </div>
                ))}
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
                      maxLength={6}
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
                <form id="guestReset" action={guestAction}>
                  {hidden}
                  <SubmitButton value="reset" className="light">
                    {t("Cambiar correo o solicitar otro código")}
                  </SubmitButton>
                </form>
              )}
            </>
          )}
          {!isOwner && <p className="accessNote">
            {t(
              "Usamos tu correo para verificar el acceso y gestionar tus reservas.",
            )}{" "}
            <Link href={`/${locale}/legal/privacy`}>{t("Privacidad")}</Link> ·{" "}
            <Link href={`/${locale}/ayuda#clientes`}>
              {t("Ayuda para reservar")}
            </Link>
          </p>}
        </section>
      </Calendar>
    </div>
  );
  if(me) return <Workspace name={me.name} subtitle={t("Mi cuenta")} profile={`/${locale}/cliente?tab=profile`} section={businessName} logout={account} navigation={<CustomerSidebar me={me} locale={locale} current={favorite?"favorites":"reserve"}/>}>
<div className="deskBody customerBooking">{booking}</div></Workspace>
  if (!isOwner) return <Frame>{booking}</Frame>;
  return (
    <Workspace
      name={businessName}
      subtitle={t(b.sector)}
      profile={`/${locale}/empresa?tab=perfil`}
      section={t("Página de reservas")}
      logout={manage}
      business
      navigation={<BusinessSidebar business={b} current="ver" />}
    >
      {booking}
    </Workspace>
  );
}
