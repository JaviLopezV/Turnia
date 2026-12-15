import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import { price, when } from "@/app/lib/agenda";
import { Frame, Notice } from "../../empresa/ui";
import { reserve } from "../../empresa/actions";
export default async function Agenda({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ msg?: string; confirmed?: string }>;
}) {
  const { slug } = await params;
  const { msg, confirmed } = await searchParams;
  const b = await prisma.business.findUnique({
    where: { slug },
    select: {
      name: true,
      sector: true,
      contact: true,
      slots: {
        where: { open: true, start: { gt: new Date() } },
        include: { service: true, _count: { select: { reservations: true } } },
        orderBy: { start: "asc" },
      },
    },
  });
  if (!b) notFound();
  const available = b.slots.filter(
    (s) => s.service.capacity > s._count.reservations,
  );
  const receipt = (await cookies()).get("agenda-receipt")?.value;
  const success = b.slots.find((s) => s.id === confirmed && s.id === receipt);
  return (
    <Frame>
      <small>{b.sector}</small>
      <h1>{b.name}</h1>
      <p>
        Para cambios, pagos o cancelaciones, contacta con el centro ·{" "}
        {b.contact}
      </p>
      <Notice msg={msg} />
      {success && (
        <p role="status" className="notice">
          Reserva confirmada · {success.service.title} · {when(success.start)} ·{" "}
          {price(success.service)}. Guarda estos datos.
        </p>
      )}
      <h2>Elige tu horario</h2>
      <p>
        Hora peninsular española · El centro gestiona los cobros directamente.
      </p>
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
          <details>
            <summary>Reservar plaza</summary>
            <form action={reserve} className="stack">
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="id" value={s.id} />
              <label>
                Nombre
                <input name="name" minLength={2} maxLength={90} required />
              </label>
              <label>
                Correo electrónico
                <input name="email" type="email" required />
              </label>
              <small>
                El centro recibirá tu nombre y correo para gestionar la reserva.
                No incluyas información médica.
              </small>
              <button>Confirmar reserva</button>
            </form>
          </details>
        </section>
      ))}
    </Frame>
  );
}
