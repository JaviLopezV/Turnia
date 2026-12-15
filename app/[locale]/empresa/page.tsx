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
  searchParams: Promise<{ msg?: string; history?: string }>;
}) {
  const { msg, history } = await searchParams;
  const b = await owner();
  if (!b) redirect("/es/empresa/acceso");
  const businessId = b.id;
  const services = await prisma.service.findMany({
    where: { businessId },
    orderBy: { title: "asc" },
  });
  const slots = await prisma.slot.findMany({
    where: {
      businessId,
      end: history ? { lt: new Date() } : { gte: new Date() },
    },
    include: { service: true, reservations: true },
    orderBy: { start: history ? "desc" : "asc" },
  });
  const blocks = await prisma.guestBlock.findMany({ where: { businessId } });
  const misses = await prisma.reservation.groupBy({
    by: ["email"],
    where: { slot: { businessId }, state: "ABSENT" },
    _count: true,
  });
  const [policy, firstSlot] = await Promise.all([
    prisma.business.findUniqueOrThrow({
      where: { id: businessId },
      select: { revision: true },
    }),
    prisma.slot.findFirst({ where: { businessId }, select: { id: true } }),
  ]);
  const now = new Date();
  const dental = b.sector === "Clínica dental";
  return (
    <Frame logged>
      <small>{b.sector}</small>
      <h1>{b.name}</h1>
      <Notice msg={msg} />
      {!history && (
        <Welcome
          slug={b.slug}
          hasServices={services.length > 0}
          reviewed={policy.revision > 1}
          published={!!firstSlot}
        />
      )}
      <Policies businessId={businessId} />
      <details id="perfil">
        <summary>Editar perfil y contacto</summary>
        <form action={manage} className="stack">
          <Profile b={b} />
          <button name="intent" value="profile">
            Guardar perfil
          </button>
        </form>
      </details>
      <div className="split">
        <section id="servicios">
          <h2>1. Servicios y tarifas</h2>
          {services.map((s) => (
            <p key={s.id}>
              <strong>{s.title}</strong> · {s.minutes} min · {s.capacity} plazas
              <br />
              {price(s)}
            </p>
          ))}
          <details open={!services.length}>
            <summary>+ Nuevo servicio</summary>
            <form action={manage} className="stack">
              <label>
                Nombre público
                <input
                  name="title"
                  required
                  minLength={2}
                  maxLength={90}
                  placeholder={dental ? "Consulta" : "Clase de iniciación"}
                />
              </label>
              <div className="pair">
                <label>
                  Minutos
                  <input
                    name="minutes"
                    type="number"
                    min={5}
                    max={480}
                    required
                    defaultValue={dental ? 30 : 60}
                  />
                </label>
                <label>
                  Plazas
                  <input
                    type="number"
                    name="capacity"
                    min={1}
                    max={500}
                    required
                    defaultValue={
                      dental || b.sector === "Escuela de música" ? 1 : 10
                    }
                  />
                </label>
              </div>
              <label>
                Forma de cobro
                <select name="payment">
                  {methods.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              <label>
                Precio por plaza (€)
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
                Para bono, cuota o gratis se ignora el precio. Los pagos y
                saldos se gestionan fuera de la plataforma. Para cambiar el
                precio, crea otro servicio. Los turnos anteriores mantienen su
                tarifa.
              </small>
              <button name="intent" value="service">
                Añadir servicio
              </button>
            </form>
          </details>
        </section>
        <section id="horarios">
          <h2>2. Disponibilidad</h2>
          {services.length ? (
            <form action={manage} className="stack">
              <label>
                Servicio
                <select name="id">
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} · {s.minutes} min · {price(s)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Primer turno · hora peninsular española
                <input required name="local" type="datetime-local" />
              </label>
              <div className="pair">
                <label>
                  Turnos seguidos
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
                  Semanas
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
                Se repite el mismo día y a la misma hora cada semana. Una agenda
                admite un servicio a la vez. Si un turno ya ha pasado o se
                solapa, no se publica la serie.
              </small>
              <button name="intent" value="publish">
                Publicar horarios
              </button>
            </form>
          ) : (
            <p>Añade tu primer servicio para publicar horarios.</p>
          )}
        </section>
      </div>
      <div className="row">
        <h2>{history ? "Historial" : "Próximos turnos"}</h2>
        <Link href={history ? "/es/empresa" : "/es/empresa?history=1"}>
          {history ? "Ver próximos" : "Ver historial"}
        </Link>
      </div>
      {!slots.length && <p>No hay turnos en esta vista.</p>}
      {slots.map((s) => (
        <section key={s.id}>
          <div className="row">
            <div>
              <small>
                {when(s.start)} · {s.service.minutes} min
              </small>
              <h3>
                {s.service.title} ·{" "}
                {
                  s.reservations.filter((r) =>
                    ["CONFIRMED", "ATTENDED", "ABSENT"].includes(r.state),
                  ).length
                }
                /{s.service.capacity} · {price(s.service)}
              </h3>
            </div>
            {!history && (
              <>
                <Action id={s.id} intent={s.open ? "close" : "open"}>
                  {s.open ? "Cerrar reservas" : "Reabrir reservas"}
                </Action>
                {!s.open && !s.reservations.length && (
                  <Action id={s.id} intent="remove">
                    Eliminar turno
                  </Action>
                )}
              </>
            )}
          </div>
          {s.reservations.map((r) => {
            const blocked = blocks.some((x) => x.email === r.email);
            const pending = r.state === "REQUESTED";
            const action = (intent: string, title: string) => (
              <Action id={r.id} intent={intent} history={!!history}>
                {title}
              </Action>
            );
            return (
              <div key={r.id} className="reservation">
                <strong>
                  {pending && s.start <= now
                    ? "Solicitud vencida"
                    : labels[r.state]}{" "}
                  {r.paid && "· Cobro validado"}
                </strong>
                <p>
                  {r.name} · {r.email} ·{" "}
                  {misses.find((x) => x.email === r.email)?._count || 0}{" "}
                  ausencias · Ref. {r.id.slice(-6)}
                </p>
                <div className="row">
                  {pending &&
                    s.start > now &&
                    !blocked &&
                    s.open &&
                    action("CONFIRMED", "Aprobar")}
                  {pending && action("DECLINED", "Rechazar")}
                  {s.end <= now &&
                    ["CONFIRMED", "ATTENDED", "ABSENT"].includes(r.state) && (
                      <>
                        {r.state !== "ATTENDED" &&
                          action("ATTENDED", "Asistió")}
                        {r.state !== "ABSENT" &&
                          action("ABSENT", "No se presentó")}
                      </>
                    )}
                  {s.service.payment !== "Gratis" &&
                    ["CONFIRMED", "ATTENDED", "ABSENT"].includes(r.state) &&
                    action(
                      r.paid ? "UNPAID" : "PAID",
                      r.paid ? "Retirar validación" : "Validar cobro o saldo",
                    )}
                </div>
                <details>
                  <summary>Condiciones y gestión del cliente</summary>
                  <p>
                    {r.acceptedAt
                      ? when(r.acceptedAt)
                      : "Reserva anterior a la verificación"}{" "}
                    · {r.conditions}
                  </p>
                  <p>
                    El bloqueo impide nuevas reservas en este negocio. Las citas
                    ya confirmadas se mantienen.
                  </p>
                  <div className="row">
                    {action(
                      blocked ? "UNBLOCK" : "BLOCK",
                      blocked ? "Desbloquear cliente" : "Bloquear cliente",
                    )}
                    {active.includes(r.state) && s.start > now && (
                      <details>
                        <summary>Cancelar</summary>
                        {action("CANCELED", "Confirmar cancelación")}
                      </details>
                    )}
                  </div>
                </details>
              </div>
            );
          })}
        </section>
      ))}
    </Frame>
  );
}
