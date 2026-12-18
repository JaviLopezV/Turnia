import SubmitButton from "@/app/SubmitButton";
import { prisma } from "@/app/lib/prisma";
import { when } from "@/app/lib/agenda";
import { labels } from "@/app/lib/protection";
import { localInbox } from "@/app/lib/guest-mail";
import { manage } from "./actions";
const fields = [
  ["maxActive", "Reservas activas por cliente", 1, 50],
  ["maxDaily", "Reservas por día", 1, 20],
  ["leadHours", "Antelación mínima (horas)", 0, 168],
  ["cancelHours", "Aviso para cancelar (horas)", 0, 168],
  ["reviewAfter", "Revisar tras estas ausencias", 1, 20],
] as const;
export default async function Policies({ businessId }: { businessId: string }) {
  const b = await prisma.business.findUniqueOrThrow({
    where: { id: businessId },
  });
  const events = await prisma.agendaEvent.findMany({
    where: { businessId },
    take: 30,
    orderBy: { createdAt: "desc" },
  });
  return (
    <section id="politicas">
      <h2>Protección de reservas</h2>
      <p>
        Los clientes deben verificar su correo ·{" "}
        {b.review
          ? "Aprobación manual"
          : "Aprobación automática con revisión por ausencias"}{" "}
        · Hasta {b.maxActive} activas por cliente
      </p>
      {localInbox && (
        <small>
          Modo local · Los códigos y avisos se guardan en .local/mail.jsonl. El
          cliente no recibe correos reales.
        </small>
      )}
      <details>
        <summary>Configurar límites y cancelaciones</summary>
        <form className="stack" action={manage}>
          <div className="pair">
            {fields.map(([name, title, min, max]) => (
              <label key={name}>
                {title}
                <input
                  name={name}
                  type="number"
                  defaultValue={b[name]}
                  min={min}
                  max={max}
                  required
                />
              </label>
            ))}
          </div>
          <small>
            Los límites se aplican por correo en este negocio. Con 0 horas de
            antelación se permite reservar hasta el inicio. Con 0 horas de aviso
            ninguna cancelación previa se marca como tardía.
          </small>
          <label className="check">
            <input
              type="checkbox"
              name="review"
              value="yes"
              defaultChecked={b.review}
            />
            Revisar todas las solicitudes antes de confirmar
          </label>
          <small>
            Las pendientes cuentan para los límites del cliente y no ocupan
            plaza. Si desactivas esta opción, se confirman automáticamente las
            reservas que cumplen los requisitos, salvo cuando se alcanza el
            umbral de ausencias.
          </small>
          <label className="check">
            <input
              type="checkbox"
              name="reminders"
              value="yes"
              defaultChecked={b.reminders}
            />
            Enviar un recordatorio en las 24 horas previas
          </label>
          <small>
            Solo para reservas confirmadas creadas hace más de una hora. El
            envío depende del correo y del proceso de recordatorios. No
            sustituye a la confirmación.
          </small>
          <label>
            Condiciones adicionales visibles para el cliente
            <textarea
              name="terms"
              maxLength={500}
              defaultValue={b.terms}
              rows={4}
              placeholder="Explica cómo gestionar pagos, cambios o devoluciones con el centro."
            />
          </label>
          <small>
            Los cambios se aplican a nuevas reservas. Las cancelaciones tardías
            quedan registradas. No se cobran penalizaciones ni se emiten
            reembolsos.
          </small>
          <label className="check">
            <input required type="checkbox" name="ack" value="yes" />
            Entiendo que la verificación no garantiza la asistencia y que el
            centro gestiona los cobros.
          </label>
          <SubmitButton value="policy">Guardar políticas</SubmitButton>
        </form>
      </details>
      <details>
        <summary>Actividad reciente</summary>
        {!events.length && <p>Todavía no hay actividad.</p>}
        {events.map((e) => (
          <p key={e.id}>
            <b>{labels[e.action]}</b> · {e.actor} · {when(e.createdAt)}{" "}
            {e.reservationId && "· " + e.reservationId.slice(-6)}
            <br />
            {labels[e.detail] || e.detail}
          </p>
        ))}
      </details>
    </section>
  );
}
