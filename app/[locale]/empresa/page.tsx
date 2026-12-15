import Link from "next/link";
import { prisma } from "@/app/lib/prisma";
import { owner } from "@/app/lib/owner";
import { methods, price, when } from "@/app/lib/agenda";
import { Action, Frame, Profile, Credentials, Notice } from "./ui";
import { manage } from "./actions";

export default async function Panel({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; history?: string }>;
}) {
  const { msg, history } = await searchParams;
  const b = await owner();
  if (!b)
    return (
      <Frame>
        <h1>Tu espacio de trabajo</h1>
        <Notice msg={msg} />
        <div className="split">
          <section id="alta">
            <h2>Registrar empresa</h2>
            <Credentials signup />
          </section>
          <section id="entrar">
            <h2>Ya tengo una agenda</h2>
            <Credentials />
          </section>
        </div>
      </Frame>
    );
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
  const dental = b.sector === "Clínica dental";
  return (
    <Frame logged>
      <small>{b.sector}</small>
      <h1>{b.name}</h1>
      <Link href={"/es/reservar/" + b.slug}>
        Ver y compartir agenda pública · /es/reservar/{b.slug} ↗
      </Link>
      <Notice msg={msg} />
      <details>
        <summary>Editar perfil y contacto</summary>
        <form action={manage} className="stack">
          <Profile b={b} />
          <button name="intent" value="profile">
            Guardar perfil
          </button>
        </form>
      </details>
      <div className="split">
        <section>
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
                saldos se gestionan fuera de la plataforma.
              </small>
              <button name="intent" value="service">
                Añadir servicio
              </button>
            </form>
          </details>
        </section>
        <section>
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
                admite un servicio a la vez.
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
                {s.service.title} · {s.reservations.length}/{s.service.capacity}{" "}
                · {price(s.service)}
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
          {s.reservations.map((r) => (
            <div key={r.id} className="row">
              <div>
                {r.name} · {r.email}
              </div>
              {s.service.payment !== "Gratis" && (
                <Action id={r.id} intent={r.paid ? "pending" : "paid"}>
                  {r.paid ? "✓ Validado · deshacer" : "Validar cobro o saldo"}
                </Action>
              )}
              {!history && (
                <details>
                  <summary>Cancelar</summary>
                  <Action id={r.id} intent="cancel">
                    Confirmar cancelación
                  </Action>
                </details>
              )}
            </div>
          ))}
        </section>
      ))}
    </Frame>
  );
}
