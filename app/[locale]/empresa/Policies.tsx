import TeamForm, { TeamButton } from "../equipo/TeamForm";
import { agendaText } from "@/app/lib/agenda-language";
import { getLocale } from "next-intl/server";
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
  const locale = await getLocale();
  const t = agendaText(locale);

  const b = await prisma.business.findUniqueOrThrow({
    where: { id: businessId },
  });
  const events = await prisma.agendaEvent.findMany({
    // Team activity is resolved to names and services in the dedicated history.
    where: { businessId, action: { in: Object.keys(labels) } },
    take: 30,
    orderBy: { createdAt: "desc" },
  });
  const members = await prisma.teamMember.findMany({
    where: { businessId },
    select: { id: true, name: true },
  });
  const actors = new Map(members.map((member) => [member.id, member.name]));
  return (
    <section id="politicas">
      {members.length > 0 && (
        <TeamForm>
          <input type="hidden" name="businessId" value={businessId} />
          <input type="hidden" name="admin" value="1" />
          <label className="check">
            <input
              type="checkbox"
              name="show"
              value="yes"
              defaultChecked={b.showProfessionals}
            />
            {t("Mostrar nombres y permitir elegir profesional al reservar")}
          </label>
          <TeamButton value="visibility">{t("Guardar cambios")}</TeamButton>
        </TeamForm>
      )}
      <h2>{t("Protección de reservas")}</h2>
      <p>
        {t("Los clientes deben verificar su correo ·")}{" "}
        {b.review
          ? t("Aprobación manual")
          : t("Aprobación automática con revisión por ausencias")}{" "}
        {t("· Hasta")} {b.maxActive} {t("activas por cliente")}
      </p>
      {localInbox && (
        <small>
          {t(
            "Modo local · Los códigos y avisos se guardan en .local/mail.jsonl. El cliente no recibe correos reales.",
          )}
        </small>
      )}
      <details>
        <summary>{t("Configurar límites y cancelaciones")}</summary>
        <form className="stack" action={manage}>
          <fieldset className="stack">
            <legend>{t("Reservas")}</legend>
            <div className="pair">
              {fields.map(([name, title, min, max]) => (
                <label key={name}>
                  {t(title)}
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
              {t(
                "Los límites se aplican por correo en este negocio. Con 0 horas de antelación se permite reservar hasta el inicio. Con 0 horas de aviso ninguna cancelación previa se marca como tardía.",
              )}
            </small>
            <label className="check">
              <input
                type="checkbox"
                name="review"
                value="yes"
                defaultChecked={b.review}
              />
              {t("Revisar todas las solicitudes antes de confirmar")}
            </label>
            <small>
              {t(
                "Las pendientes cuentan para los límites del cliente y no ocupan plaza. Si desactivas esta opción, se confirman automáticamente las reservas que cumplen los requisitos, salvo cuando se alcanza el umbral de ausencias.",
              )}
            </small>
          </fieldset>
          <fieldset className="stack">
            <legend>{t("Avisos y recordatorios")}</legend>
            <label className="check">
              <input
                type="checkbox"
                name="reminders"
                value="yes"
                defaultChecked={b.reminders}
              />
              {t("Enviar un recordatorio en las 24 horas previas")}
            </label>
            <small>
              {t(
                "Solo para reservas confirmadas creadas hace más de una hora. El envío depende del correo y del proceso de recordatorios. No sustituye a la confirmación.",
              )}
            </small>
          </fieldset>
          <fieldset className="stack">
            <legend>{t("Condiciones de reserva")}</legend>
            <label>
              {t("Condiciones adicionales visibles para el cliente")}
              <textarea
                name="terms"
                maxLength={500}
                defaultValue={b.terms}
                rows={4}
                placeholder={t(
                  "Explica cómo gestionar pagos, cambios o devoluciones con el centro.",
                )}
              />
            </label>
            <small>
              {t(
                "Los cambios se aplican a nuevas reservas. Las cancelaciones tardías quedan registradas. No se cobran penalizaciones ni se emiten reembolsos.",
              )}
            </small>
            <label className="check">
              <input required type="checkbox" name="ack" value="yes" />
              {t(
                "Entiendo que la verificación no garantiza la asistencia y que el centro gestiona los cobros.",
              )}
            </label>
          </fieldset>
          <SubmitButton value="policy">{t("Guardar políticas")}</SubmitButton>
        </form>
      </details>
      <details>
        <summary>{t("Actividad reciente")}</summary>
        {!events.length && <p>{t("Todavía no hay actividad.")}</p>}
        {events.map((e) => (
          <p key={e.id}>
            <b>{t(labels[e.action])}</b> · {actors.get(e.actor) ?? t(e.actor)} ·{" "}
            {when(e.createdAt, locale)}{" "}
            {e.reservationId && "· " + e.reservationId.slice(-6)}
            <br />
            {labels[e.detail] ? t(labels[e.detail]) : e.detail}
          </p>
        ))}
      </details>
    </section>
  );
}
