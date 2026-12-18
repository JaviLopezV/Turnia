import { owner } from "@/app/lib/owner";
import SubmitButton from "@/app/SubmitButton";
import Calendar from "./Calendar";
import { localSlot } from "@/app/lib/booking-calendar";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import { price, when } from "@/app/lib/agenda";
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
  const { slug } = await params;
  const { msg, slot, preview, tab } = await searchParams;
  const b = await prisma.business.findUnique({ where: { slug } });
  if (!b) notFound();
  const jar = await cookies();
  const key = "visit-" + b.id;
  const isOwner = (await owner())?.id === b.id;
  const managing = isOwner && preview !== "1";
  const user = isOwner ? null : await guest(b.id, jar.get(key)?.value || "");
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
    (s) => managing || s.service.capacity > s._count.reservations,
  );
  const mine = user
    ? await prisma.reservation.findMany({
        where: { email: user.email, slot: { businessId, end: { gt: now } } },
        include: { slot: { include: { service: true } } },
        orderBy: { slot: { start: "asc" } },
      })
    : [];
  const hidden = <input type="hidden" name="slug" value={slug} />;
  const booked = new Set(
    mine.filter((r) => active.includes(r.state)).map((r) => r.slotId),
  );
  return (
    <Frame>
      <div className="bookingIntro">
        <small>{b.sector}</small>
        <h1>{b.name}</h1>
        <p>Contacto del centro · {b.contact}</p>
      </div>
      <Notice msg={msg} />
      {localInbox && (
        <small>
          Modo local · Los mensajes se guardan en .local/mail.jsonl en el Mac.
          No se envían correos reales.
        </small>
      )}
      {isOwner && (
        <div className="row ownerBar">
          <strong>
            {managing
              ? "Vista de propietario"
              : "Vista previa de cliente · Solo lectura"}
          </strong>
          <Link href={managing ? "?preview=1" : "?preview=0"}>
            {managing ? "Vista previa como cliente" : "Volver a gestión"}
          </Link>
          <Link href="/es/empresa">Panel del negocio</Link>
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
        initial={slot}
        revision={b.revision}
        policy={rules(b)}
        today={localSlot(now).date}
        slots={available.map((s) => ({
          id: s.id,
          service: s.serviceId,
          title: s.service.title,
          minutes: s.service.minutes,
          price: price(s.service),
          closed: !s.open,
          free: s.service.capacity - s._count.reservations,
          mine: booked.has(s.id),
          ...localSlot(s.start),
        }))}
      >
        <section id="acceso" inert={isOwner}>
          <p>
            Usamos tu correo para verificar el acceso y gestionar tus reservas.{" "}
            <Link href="/es/legal/privacy">Privacidad</Link> ·{" "}
            <Link href="/es/ayuda#clientes">Ayuda para reservar</Link>
          </p>
          {user ? (
            <>
              <div className="row">
                <h2>Mis reservas</h2>
                <form action={guestAction}>
                  {hidden}
                  <SubmitButton className="light" value="logout">
                    Cerrar sesión
                  </SubmitButton>
                </form>
              </div>
              <p>{user.email} · Acceso temporal de una hora</p>
              {!mine.length && (
                <p>No tienes reservas próximas en este centro.</p>
              )}
              {mine.map((r) => (
                <div key={r.id} className="reservation">
                  <strong>{labels[r.state]}</strong>
                  <h3>
                    {r.slot.service.title} · {when(r.slot.start)}
                  </h3>
                  {r.conditions && (
                    <details>
                      <summary>Condiciones aceptadas</summary>
                      <p className="policyText">{r.conditions}</p>
                    </details>
                  )}
                  {active.includes(r.state) && r.slot.start > now && (
                    <details>
                      <summary>
                        {r.state === "REQUESTED"
                          ? "Retirar solicitud"
                          : "Cancelar reserva"}
                      </summary>
                      {r.state === "CONFIRMED" &&
                        +r.slot.start - +now < r.cancelHours * hour && (
                          <p>
                            Se registrará como cancelación tardía. Consulta al
                            centro sobre los pagos.
                          </p>
                        )}
                      <form action={guestAction}>
                        {hidden}
                        <input type="hidden" name="id" value={r.id} />
                        <SubmitButton value="cancel">
                          Confirmar cancelación
                        </SubmitButton>
                      </form>
                    </details>
                  )}
                </div>
              ))}
            </>
          ) : (
            <>
              <h2>{sent ? "Introduce el código" : "Verifica tu correo"}</h2>
              <p>
                {sent
                  ? "El código caduca en 10 minutos. Tienes cinco intentos."
                  : "Necesitas un código para reservar o consultar tus citas. No necesitas crear una cuenta."}
              </p>
              <form id="guestAccess" action={guestAction} className="stack">
                {hidden}
                {sent ? (
                  <label>
                    Código de seis cifras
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
                      Correo electrónico
                      <input
                        type="email"
                        name="email"
                        required
                        autoComplete="email"
                        maxLength={254}
                      />
                    </label>
                    <label className="trap" aria-hidden="true">
                      Dejar vacío
                      <input name="website" tabIndex={-1} autoComplete="off" />
                    </label>
                  </>
                )}
                <SubmitButton value={sent ? "verify" : "send"}>
                  {sent ? "Verificar código" : "Enviar código"}
                </SubmitButton>
              </form>
              {sent && (
                <form action={guestAction}>
                  {hidden}
                  <SubmitButton value="reset" className="light">
                    Cambiar correo o solicitar otro código
                  </SubmitButton>
                </form>
              )}
            </>
          )}
        </section>
      </Calendar>
    </Frame>
  );
}
