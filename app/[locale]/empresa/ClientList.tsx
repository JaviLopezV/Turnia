"use client";
import { useState } from "react";
import { withoutReturnVisit } from "@/app/lib/client-filters";
import Link from "next/link";
import { useLocale } from "next-intl";
import { agendaText } from "@/app/lib/agenda-language";
import type { ClientSummary } from "@/app/lib/business-clients";
import SubmitButton from "@/app/SubmitButton";
import { releaseBlock } from "./actions";

const clean = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
export function Badges({ row }: { row: ClientSummary }) {
  const t = agendaText(useLocale());
  return (
    <div className="clientBadges">
      {row.channel && (
        <span>
          {t(row.channel === "Cliente" ? "Correo verificado" : row.channel)}
        </span>
      )}
      {row.blocked && <span className="stop">{t("Bloqueado")}</span>}
      {row.pending > 0 && (
        <span className="wait">
          {t("Por aprobar")} · {row.pending}
        </span>
      )}
    </div>
  );
}

export default function ClientList({
  rows,
  cutoff,
}: {
  rows: ClientSummary[];
  cutoff: Date;
}) {
  const locale = useLocale(),
    t = agendaText(locale);
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState("all"),
    [page, setPage] = useState(0),
    [sort, setSort] = useState("priority");
  const filters: [string, string, (r: ClientSummary) => boolean][] = [
    ["all", "Todos", () => true],
    ["new", "Nuevos · 30 días", (r) => !!r.first && r.first >= cutoff],
    ["repeat", "Recurrentes", (r) => r.visits >= 2],
    ["pending", "Por aprobar", (r) => r.pending > 0],
    [
      "inactive",
      "Sin volver · 30 días o más",
      (r) => withoutReturnVisit(r, cutoff),
    ],
    ["registered", "Con cuenta", (r) => r.channel === "Cliente registrado"],
    ["guest", "Invitados", (r) => r.channel === "Invitado"],
    ["verified", "Correo verificado", (r) => !!r.channel],
    ["upcoming", "Con próxima cita", (r) => !!r.next],
    ["absent", "Con ausencias", (r) => r.missed > 0],
    ["blocked", "Bloqueados", (r) => r.blocked],
  ];
  const term = clean(search);
  const matches = filters.find(([key]) => key === filter)![2];
  const list = rows.filter(
    (r) => matches(r) && clean([r.name, r.email].join(" ")).includes(term),
  );
  if (sort === "name")
    list.sort((a, b) =>
      (a.name ?? a.email).localeCompare(b.name ?? b.email, locale),
    );
  if (sort === "visits") list.sort((a, b) => b.visits - a.visits);
  if (sort === "recent") list.sort((a, b) => Number(b.last) - Number(a.last));
  const date = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Madrid",
  });
  const offset = page * 12;
  return (
    <section className="directory">
      <h2>{t("Clientes")}</h2>
      <div className="clientMetrics">
        {filters.slice(0, 4).map(([id, label, match]) => (
          <button
            type="button"
            aria-pressed={filter === id}
            key={id}
            onClick={() => {
              setFilter(id);
              setPage(0);
            }}
          >
            {t(label)}
            <strong>{rows.filter(match).length}</strong>
          </button>
        ))}
      </div>
      <div className="clientTools">
        <label>
          {t("Buscar")}
          <input
            type="search"
            value={search}
            placeholder={t("Nombre o correo")}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <label>
          {t("Filtrar")}
          <select
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(0);
            }}
          >
            {filters.map(([id, label]) => (
              <option key={id} value={id}>
                {t(label)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("Ordenar")}
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(0);
            }}
          >
            {[
              ["priority", "Pendientes y próximas citas"],
              ["name", "Nombre"],
              ["recent", "Última visita"],
              ["visits", "Más visitas"],
            ].map(([id, label]) => (
              <option key={id} value={id}>
                {t(label)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {filter === "inactive" && (
        <p>
          {t(
            "Última asistencia hace al menos 30 días, sin próxima cita ni solicitud pendiente. Se excluyen clientes bloqueados.",
          )}
        </p>
      )}
      <div className="row">
        <p role="status">
          {t("Resultados")} · {list.length}
        </p>
        {(search || filter !== "all") && (
          <button
            type="button"
            className="light"
            onClick={() => {
              setSearch("");
              setFilter("all");
              setPage(0);
            }}
          >
            {t("Quitar filtros")}
          </button>
        )}
      </div>
      {!list.length && (
        <p className="emptyCopy">
          {t(
            rows.length
              ? "Prueba con otro nombre o filtro."
              : "Aquí aparecerán tus clientes cuando recibas reservas.",
          )}
        </p>
      )}
      {list.slice(offset, offset + 12).map((r) =>
        r.id ? (
          <Link
            prefetch={false}
            key={r.id}
            className="clientEntry"
            href={"?tab=clientes&client=" + encodeURIComponent(r.id)}
          >
            <span className="clientAvatar" aria-hidden="true">
              {r.name?.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{r.name}</strong>
              <small>{r.email}</small>
              <Badges row={r} />
            </div>
            <div>
              <small>
                {t("Reservas")} · {r.total}
              </small>
              {t("Visitas")} · {r.visits}
            </div>
            <div>
              <small>{t(r.next ? "Próxima cita" : "Última visita")}</small>
              {r.next || r.last ? date.format(r.next ?? r.last!) : "—"}
            </div>
            <span aria-hidden="true">›</span>
          </Link>
        ) : (
          <details key={r.email}>
            <summary>
              {r.email} · {t("Bloqueado")}
            </summary>
            <form action={releaseBlock}>
              <input type="hidden" name="email" value={r.email} />
              <SubmitButton value="UNBLOCK">
                {t("Desbloquear cliente")}
              </SubmitButton>
            </form>
          </details>
        ),
      )}
      <div className="row">
        {page > 0 && (
          <button className="light" onClick={() => setPage(page - 1)}>
            ← {t("Anterior")}
          </button>
        )}
        {offset + 12 < list.length && (
          <button onClick={() => setPage(page + 1)}>{t("Siguiente")} →</button>
        )}
      </div>
      <p>
        <small>
          {t(
            "Se agrupa por correo. El tipo de acceso corresponde al último registro verificable. Recurrentes son quienes han asistido al menos dos veces.",
          )}
        </small>
      </p>
    </section>
  );
}
