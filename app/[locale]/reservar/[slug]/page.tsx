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
  searchParams: Promise<{ msg?: string }>;
}) {
  const { slug } = await params;
  const { msg } = await searchParams;
  const b = await prisma.business.findUnique({ where: { slug } });
  if (!b) notFound();
  const jar = await cookies();
  const key = "visit-" + b.id;
  const user = await guest(b.id, jar.get(key)?.value || "");
  const sent = jar.has(key + "-code");
  const businessId = b.id;
  const now = new Date();
  const slots = await prisma.slot.findMany({
    where: {
      businessId,
      open: true,
      start: { gt: new Date(+now + b.leadHours * hour) },
    },
    include: {
      service: true,
      _count: { select: { reservations: { where: { state: "CONFIRMED" } } } },
    },
    orderBy: { start: "asc" },
  });
  const available = slots.filter(
    (s) => s.service.capacity > s._count.reservations,
  );
  const mine = user
    ? await prisma.reservation.findMany({
        where: { email: user.email, slot: { businessId, end: { gt: now } } },
        include: { slot: { include: { service: true } } },
        orderBy: { slot: { start: "asc" } },
      })
    : [];
  const hidden = <input type="hidden" name="slug" value={slug} />;
  return (
    <Frame>
      <small>{b.sector}</small>
      <h1>{b.name}</h1>
      <p>Contacto del centro · {b.contact}</p>
      <Notice msg={msg} />
      {localInbox && (
        <small>
          Modo local · Los mensajes se guardan en .local/mail.jsonl en el Mac.
          No se envían correos reales.
        </small>
      )}
      <p>
        Usamos tu correo para verificar el acceso y gestionar tus reservas.{" "}
        <Link href="/es/legal/privacy">Privacidad</Link> ·{" "}
        <Link href="/es/ayuda#clientes">Ayuda para reservar</Link>
      </p>
      <section id="acceso">
        {user ? (
          <>
            <div className="row">
              <h2>Mis reservas</h2>
              <form action={guestAction}>
                {hidden}
                <button className="light" name="intent" value="logout">
                  Cerrar sesión
                </button>
              </form>
            </div>
            <p>{user.email} · Acceso temporal de una hora</p>
            {!mine.length && <p>No tienes reservas próximas en este centro.</p>}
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
                      <button name="intent" value="cancel">
                        Confirmar cancelación
                      </button>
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
            <form action={guestAction} className="stack">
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
              <button name="intent" value={sent ? "verify" : "send"}>
                {sent ? "Verificar código" : "Enviar código"}
              </button>
            </form>
            {sent && (
              <form action={guestAction}>
                {hidden}
                <button name="intent" value="reset" className="light">
                  Cambiar correo o solicitar otro código
                </button>
              </form>
            )}
          </>
        )}
      </section>
      <h2>Elige tu horario</h2>
      <p>Hora peninsular española · El centro gestiona los cobros.</p>
      <p className="policyText">{rules(b)}</p>
      {!available.length && (
        <section>No hay plazas disponibles en este momento.</section>
      )}
      {available.map((s) => (
        <section key={s.id}>
          <small>
            {when(s.start)} · {s.service.minutes} min
          </small>
          <h2>{s.service.title}</h2>
          <p>
            {price(s.service)} · {s.service.capacity - s._count.reservations}{" "}
            plazas libres
          </p>
          {!user ? (
            <a href="#acceso">Verificar correo para reservar ↑</a>
          ) : mine.some(
              (r) => r.slotId === s.id && active.includes(r.state),
            ) ? (
            <a href="#acceso">Ver mi reserva ↑</a>
          ) : (
            <details>
              <summary>Reservar plaza</summary>
              <form action={guestAction} className="stack">
                {hidden}
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="revision" value={b.revision} />
                <label>
                  Nombre
                  <input
                    name="name"
                    autoComplete="name"
                    minLength={2}
                    maxLength={90}
                    required
                  />
                </label>
                <small>
                  El centro recibirá tu nombre y correo para gestionar la
                  reserva. No incluyas información médica.
                </small>
                <small>
                  Una solicitud pendiente no ocupa plaza. Comprueba el estado en
                  Mis reservas.{" "}
                  <Link href="/es/legal/terms-and-conditions">
                    Condiciones de reserva
                  </Link>
                </small>
                <label className="check">
                  <input type="checkbox" required name="accept" value="yes" />
                  Acepto las normas y la tarifa de este turno. La reserva solo
                  es válida cuando figura como confirmada.
                </label>
                <button name="intent" value="reserve">
                  Solicitar reserva
                </button>
              </form>
            </details>
          )}
        </section>
      ))}
    </Frame>
  );
}
