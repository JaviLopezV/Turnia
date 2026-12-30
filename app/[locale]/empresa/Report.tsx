import { prisma } from "@/app/lib/prisma";
import { agendaText } from "@/app/lib/agenda-language";
import {
  businessReport,
  localYear,
  reportCsv,
} from "@/app/lib/business-report";

export default async function Report(props: {
  businessId: string;
  locale: string;
  restaurant: boolean;
  year?: string;
  month?: string;
  staff?:{id:string;exportCsv:boolean};
}) {
  const { businessId, locale } = props;
  const t = agendaText(locale);
  const now = new Date();
  const bounds = await prisma.slot.aggregate({
    where: { businessId },
    _min: { start: true },
    _max: { start: true },
  });
  const current = localYear(now);
  const first = Math.min(current, localYear(bounds._min.start ?? now));
  const last = Math.max(current, localYear(bounds._max.start ?? now));
  const years = Array.from({ length: last - first + 1 }, (_, i) => last - i);
  const year = years.includes(Number(props.year))
    ? Number(props.year)
    : current;
  const month = /^([1-9]|1[012])$/.test(props.month ?? "")
    ? Number(props.month)
    : 0;
  // Madrid is UTC+1 at midnight on January 1.
  const january = (y: number) => new Date(Date.UTC(y, 0, 1, -1));
  const entries = await prisma.reservation.findMany({
    where: {
      slot: {
        businessId,
        start: { gte: january(year), lt: january(year + 1) },
      },
      state: { in: ["CONFIRMED", "ATTENDED", "ABSENT", "CANCELED", "LATE"] },
    },
    select: {
      state: true,
      email: true,
      partySize: true,
      slot: {
        select: { start: true, service: { select: { id: true, title: true } } },
      },
    },
  });
  const includeGuests =
    props.restaurant || entries.some((entry) => entry.partySize > 1);
  const report = businessReport(entries, month, includeGuests);
  const formatter = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "Europe/Madrid",
  });
  const months = report.months.map((_, i) =>
    formatter.format(new Date(Date.UTC(year, i, 15))),
  );
  const title = month ? months[month - 1] + " " + year : String(year);
  const metrics = [
    "Reservas",
    "Clientes únicos",
    "Clientes recurrentes",
    "Asistencias",
    "Ausencias",
    "Cancelaciones",
    ...(includeGuests ? ["Comensales reservados"] : []),
  ].map(t);
  const trend = t("Reservas por mes");
  const ranking = t("Servicios más reservados");
  const csv = (!props.staff || props.staff.exportCsv) && reportCsv([
    [t("Periodo"), t("Detalle"), ...metrics],
    [title, t("Total"), ...report.period],
    ...report.months.map((values, i) => [year, months[i], ...values]),
    ...report.services.map((s) => [title, s.name, ...s.values]),
  ]);
  function bars(rows: { id: string; name: string; values: number[] }[]) {
    const max = rows.reduce((n, r) => Math.max(n, r.values[0]), 1);
    return (
      <ol className="reportBars">
        {rows.map(({ id, name, values }) => (
          <li key={id}>
            <span>{name}</span>
            <div>
              <div style={{ width: (values[0] / max) * 100 + "%" }} />
            </div>
            <strong>{values[0]}</strong>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <>
      <section>
        <div className="row">
          <h2>{title}</h2>
          {csv && <a
            className="cta light"
            download={`bookmyhour-${year}${month ? "-" + month : ""}.csv`}
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
          >
            {t("Descargar CSV")}
          </a>}
        </div>
        <form className="reportFilters" key={title}>
          {props.staff?<input type="hidden" name="report" value={props.staff.id}/>:<input type="hidden" name="tab" value="informes" />}
          <label>
            {t("Año")}
            <select name="year" defaultValue={year}>
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
          <label>
            {t("Mes")}
            <select name="month" defaultValue={month}>
              <option value={0}>{t("Todo el año")}</option>
              {months.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <button className="cta">{t("Ver informe")}</button>
        </form>
        <dl className="reportStats">
          {metrics.map((label, i) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{report.period[i]}</dd>
            </div>
          ))}
        </dl>
        <p>
          {t(
            "Por fecha del turno (Madrid). Las reservas incluyen confirmadas, asistencias y ausencias. Las cancelaciones se cuentan aparte.",
          )}
        </p>
        <small>
          {t(
            "Cada correo cuenta como un cliente. Con dos o más reservas en el periodo se considera recurrente.",
          )}
        </small>
        {includeGuests && (
          <p>
            {t(
              "Los comensales reservados suman las plazas de esas reservas, incluidas las ausencias.",
            )}
          </p>
        )}
      </section>
      <section>
        <h2>
          {ranking} · {title}
        </h2>
        {report.services.length ? (
          bars(report.services)
        ) : (
          <p>{t("No hay reservas en este periodo.")}</p>
        )}
      </section>
      <section>
        <h2>
          {trend} · {year}
        </h2>
        {bars(
          report.months.map((values, i) => ({
            id: months[i],
            name: months[i],
            values,
          })),
        )}
      </section>
    </>
  );
}
