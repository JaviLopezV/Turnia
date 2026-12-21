"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { agendaText } from "@/app/lib/agenda-language";
import { calendarRange, modes, type Mode } from "@/app/lib/owner-calendar";
import { shift } from "@/app/lib/booking-calendar";
import SubmitButton from "@/app/SubmitButton";
import { manage, preview } from "./actions";
import "./schedule.css";

type Service = {
  id: string;
  title: string;
  minutes: number;
  capacity: number;
  rate: string;
};
type Context = { day: string; view: Mode; filter: string };

export function Calendar({
  context,
  services,
  counts,
  today,
  history,
  paused,
}: {
  context: Context;
  services: Service[];
  counts: Record<string, number>;
  today: string;
  history: boolean;
  paused: boolean;
}) {
  const locale = useLocale(),
    t = agendaText(locale),
    router = useRouter();
  const { day, view, filter } = context;
  const { range } = calendarRange(day, view);
  const href = (changes: Partial<Context> = {}, tab = "turnos") =>
    "?" + new URLSearchParams({ tab, ...context, ...changes });
  const fmt = (date: string, options: Intl.DateTimeFormatOptions) =>
    new Date(date).toLocaleDateString(locale, { timeZone: "UTC", ...options });
  const month = view === "month";
  const previous = view === "day" ? shift(day, -1) : range.previous;
  const next = view === "day" ? shift(day, 1) : range.next;
  return (
    <section className="schedule">
      <div className="row">
        <h2>{t("Mi agenda")}</h2>
        {!paused && (
          <Link
            className="cta"
            href={href(
              { day: day < today || view === "list" ? today : day },
              "horarios",
            )}
          >
            ＋ {t("Crear turno")}
          </Link>
        )}
      </div>
      <div className="scheduleTools">
        <div className="viewChoices">
          {Object.entries(modes).map(([key, title]) => (
            <Link
              key={key}
              href={href({ view: key as Mode })}
              aria-current={key === view ? "page" : undefined}
              onClick={() => {
                document.cookie =
                  "turnia-view=" +
                  key +
                  "; Path=/; Max-Age=31536000; SameSite=Lax";
              }}
            >
              {t(title)}
            </Link>
          ))}
        </div>
        <select
          aria-label={t("Servicio")}
          value={filter}
          onChange={(e) =>
            router.push(
              href(
                { filter: e.target.value },
                history ? "historial" : "turnos",
              ),
            )
          }
        >
          <option value="">{t("Todos los servicios")}</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </div>
      {view === "list" ? (
        <div className="viewChoices">
          <Link aria-current={!history ? "page" : undefined} href={href()}>
            {t("Próximos turnos")}
          </Link>
          <Link
            aria-current={history ? "page" : undefined}
            href={href({}, "historial")}
          >
            {t("Historial")}
          </Link>
        </div>
      ) : (
        <>
          <div className="dateBar">
            <Link aria-label={t("Atrás")} href={href({ day: previous })}>
              ‹
            </Link>
            <strong>
              {view === "week"
                ? fmt(range.first, { day: "numeric", month: "short" }) +
                  " – " +
                  fmt(range.days[6], {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : fmt(day, {
                    day: month ? undefined : "numeric",
                    month: "long",
                    year: "numeric",
                  })}
            </strong>
            <Link aria-label={t("Siguiente")} href={href({ day: next })}>
              ›
            </Link>
            <Link href={href({ day: today })}>{t("Hoy")}</Link>
          </div>
          <div className="dateGrid">
            {Array.from({ length: 7 }, (_, i) => (
              <small key={i}>
                {fmt(shift("2024-01-01", i), { weekday: "short" })}
              </small>
            ))}
            {range.days.map((key, i) => (
              <Link
                key={key}
                scroll={false}
                prefetch={false}
                style={
                  i === 0 ? { gridColumnStart: range.offset + 1 } : undefined
                }
                href={href({ day: key, view: month ? "month" : "day" })}
                aria-label={
                  fmt(key, { dateStyle: "full" }) +
                  " · " +
                  (counts[key] ?? 0) +
                  " " +
                  t("Turnos")
                }
                aria-current={key === day ? "date" : undefined}
                data-today={key === today}
              >
                {Number(key.slice(-2))}
                <span>{counts[key] || ""}</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function SlotDetail({
  initial,
  summary,
  children,
  title,
}: {
  initial: boolean;
  summary: ReactNode;
  children: ReactNode;
  title: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (initial) dialog.current?.showModal();
  }, [initial]);
  const t = agendaText(useLocale());
  return (
    <>
      <button
        className="slotRow"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {summary}
        <span aria-hidden="true">›</span>
      </button>
      <dialog
        className="slotDrawer"
        ref={dialog}
        aria-label={title}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <button className="light" onClick={() => dialog.current?.close()}>
            × {t("Cerrar")}
          </button>
          {children}
        </div>
      </dialog>
    </>
  );
}

export function Composer({
  services,
  context,
  today,
}: {
  services: Service[];
  context: Context;
  today: string;
}) {
  const locale = useLocale(),
    t = agendaText(locale);
  const [id, setId] = useState(context.filter || services[0].id);
  const service = services.find((s) => s.id === id)!;
  const [result, setResult] = useState<Date[] | false>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  async function check() {
    const node = form.current!;
    if (!node.reportValidity()) return;
    setBusy(true);
    setFailed(false);
    try {
      setResult(await preview(new FormData(node)));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="stack composer"
      ref={form}
      action={manage}
      onChange={() => {
        setResult(undefined);
        setFailed(false);
      }}
    >
      {Object.entries(context).map(([key, value]) => (
        <input type="hidden" name={key} value={value} key={key} />
      ))}
      <fieldset disabled={busy} className="stack">
        <label>
          {t("Servicio")}
          <select name="id" value={id} onChange={(e) => setId(e.target.value)}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
          <small>
            {service.minutes} min · {t("Plazas")}: {service.capacity} ·{" "}
            {service.rate}
          </small>
        </label>
        <div className="pair">
          <label>
            {t("Fecha")}
            <input
              type="date"
              name="date"
              min={today}
              defaultValue={context.day < today ? today : context.day}
              required
            />
          </label>
          <label>
            {t("Hora de inicio")}
            <input type="time" required name="time" />
          </label>
        </div>
        <div className="pair">
          {[
            ["count", "Turnos seguidos"],
            ["weeks", "Semanas"],
          ].map(([key, text]) => (
            <label key={key}>
              {t(text)}
              <input
                name={key}
                type="number"
                min={1}
                max={12}
                required
                defaultValue={1}
              />
            </label>
          ))}
        </div>
        <small>
          {t("Hora peninsular española")} ·{" "}
          {t(
            "Se repite el mismo día y a la misma hora cada semana. Una agenda admite un servicio a la vez. Si un turno ya ha pasado o se solapa, no se publica la serie.",
          )}
        </small>
      </fieldset>
      <div aria-live="polite">
        {result === false && (
          <p role="alert">
            {t(
              "No se puede publicar esta serie. Revisa las fechas, los solapamientos y la configuración del negocio.",
            )}
          </p>
        )}
        {failed && (
          <p role="alert">{t("No se pudo comprobar. Inténtalo de nuevo.")}</p>
        )}
        {result && (
          <div className="seriesPreview">
            <strong>
              {t("Turnos")}: {result.length} · {t("Plazas")}:{" "}
              {result.length * service.capacity}
            </strong>
            <ul>
              {result.map((date) => (
                <li key={date.toISOString()}>
                  {date.toLocaleString(locale === "en" ? "en-GB" : locale, {
                    timeZone: "Europe/Madrid",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {result ? (
        <SubmitButton value="publish">{t("Publicar horarios")}</SubmitButton>
      ) : (
        <button type="button" disabled={busy} onClick={check}>
          {busy ? t("Comprobando…") : t("Revisar horarios")}
        </button>
      )}
    </form>
  );
}
