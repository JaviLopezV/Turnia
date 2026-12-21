import Link from "next/link";
import { agendaText } from "@/app/lib/agenda-language";
import { businessClients, clientHistory } from "@/app/lib/business-clients";
import { localSlot } from "@/app/lib/booking-calendar";
import { labels } from "@/app/lib/protection";
import { when } from "@/app/lib/agenda";
import ClientList, { Badges } from "./ClientList";
import { Action } from "./ui";
import "./clients.css";

export default async function Clients({
  businessId,
  locale,
  client,
  page,
}: {
  businessId: string;
  locale: string;
  client?: string;
  page: number;
}) {
  const t = agendaText(locale),
    now = new Date();

  if (!client)
    return (
      <ClientList
        rows={await businessClients(businessId, now)}
        cutoff={new Date(+now - 30 * 86400000)}
      />
    );
  const detail = await clientHistory(businessId, client, page);
  const row = detail?.summary;
  const back = <Link href="?tab=clientes">← {t("Clientes")}</Link>;
  if (!row?.id || !detail)
    return (
      <section>
        {back}
        <p>{t("Ficha no disponible")}</p>
      </section>
    );
  const href = (n: number) =>
    "?tab=clientes&client=" + encodeURIComponent(client) + "&page=" + n;
  return (
    <section className="directory">
      {back}
      <div className="row">
        <div>
          <h2>{row.name}</h2>
          <a
            href={"mailto:" + encodeURIComponent(row.email).replace("%40", "@")}
          >
            {row.email}
          </a>
        </div>
        <Badges row={row} />
      </div>
      <div className="clientMetrics">
        {[
          ["Reservas", row.total],
          ["Visitas", row.visits],
          ["Cancelaciones", row.canceled],
          ["Ausencias", row.missed],
        ].map(([label, count]) => (
          <div key={label}>
            {t(String(label))}
            <strong>{count}</strong>
          </div>
        ))}
      </div>
      {row.next && (
        <p>
          {t("Próxima cita")} · {when(row.next, locale)}
        </p>
      )}
      {row.last && (
        <p>
          {t("Última visita")} · {when(row.last, locale)}
        </p>
      )}
      <details>
        <summary>
          {t(row.blocked ? "Desbloquear cliente" : "Bloquear cliente")}
        </summary>
        <p>
          {detail.block
            ? when(detail.block.createdAt, locale) +
              " · " +
              t("Podrá volver a reservar en tu negocio.")
            : t(
                "El bloqueo impide nuevas reservas en este negocio. Las citas ya confirmadas se mantienen.",
              )}
        </p>
        <Action
          id={row.id}
          context={{ source: "clientes" }}
          intent={row.blocked ? "UNBLOCK" : "BLOCK"}
        >
          {t("Confirmar")}
        </Action>
      </details>
      <h3>
        {t("Historial")} · {detail.count}
      </h3>
      {detail.rows.map((r) => (
        <Link
          className="clientBooking"
          key={r.id}
          href={`?tab=turnos&view=day&day=${localSlot(r.slot.start).date}&slot=${r.slot.id}`}
        >
          <div>
            {r.slot.service.title}
            <small>
              {when(r.slot.start, locale)} · {r.id.slice(-6)}
            </small>
          </div>
          <span>
            {t(
              r.state === "REQUESTED" && r.slot.start <= now
                ? "Solicitud vencida"
                : (labels[r.state] ?? r.state),
            )}
            {r.paid && " · " + t("Cobro validado")} →
          </span>
        </Link>
      ))}
      <div className="row">
        {page > 1 && <Link href={href(page - 1)}>← {t("Anterior")}</Link>}
        {page * 10 < detail.count && (
          <Link href={href(page + 1)}>{t("Siguiente")} →</Link>
        )}
      </div>
    </section>
  );
}
