"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { agendaText } from "@/app/lib/agenda-language";
import { localSlot, period, shift } from "@/app/lib/booking-calendar";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import Close from "@mui/icons-material/Close";
import AddRounded from "@mui/icons-material/AddRounded";
import NewSlot from "./NewSlot";
import type { ServiceOption } from "./SlotFields";

type EventRow = {
  id: string;
  memberId: string | null;
  professional?: string;
  title: string;
  date: string;
  time: string;
  end: string;
  startsAt: string;
  endsAt: string;
  open: boolean;
  capacity: number;
  used: number;
  pending: number;
  search: string;
  detail: ReactNode;
};

export default function Planner({
  events,
  services,
  history,
  now,
  pendingOnly,
  allowCreate = true,
  staff,
}: {
  pendingOnly: boolean;
  allowCreate?: boolean;
  staff?: { businessId: string; professional?: string };
  events: EventRow[];
  services: ServiceOption[];
  history: boolean;
  now: string;
}) {
  const locale = useLocale(),
    t = agendaText(locale);
  const [clock, setClock] = useState(now);
  const today = localSlot(new Date(clock));
  const [week, setWeek] = useState<string | null>(
    history || pendingOnly ? null : (events[0]?.date ?? today.date),
  );
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState(pendingOnly ? "pending" : "");
  const [person, setPerson] = useState("");
  const people = new Map(
    events.flatMap((e) =>
      e.memberId && e.professional
        ? [[e.memberId, e.professional] as const]
        : [],
    ),
  );
  const [selected, select] = useState("");
  const [newDate, setNewDate] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const previous = useRef(now);
  useEffect(() => {
    if (previous.current !== now) {
      previous.current = now;
      dialog.current?.close();
    }
  }, [now]);
  const active = events.find((e) => e.id === selected);
  useEffect(() => {
    function locate() {
      if (
        location.hash.startsWith("#turno-") &&
        events.some((e) => e.id === location.hash.slice(7))
      )
        select(location.hash.slice(7));
    }
    locate();
    window.addEventListener("hashchange", locate);
    const timer = setInterval(() => setClock(new Date().toISOString()), 60000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("hashchange", locate);
    };
  }, [events]);
  const visibleId = active?.id;
  useEffect(() => {
    if (visibleId || newDate) dialog.current?.showModal();
  }, [visibleId, newDate]);
  const range = period(week ?? today.date, "Semana");
  const groups = new Map<string, EventRow[]>();
  if (week)
    for (const d of history ? [...range.days].reverse() : range.days)
      groups.set(d, []);
  const dateLabel = (date: string) =>
    new Date(date).toLocaleDateString(locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  const needle = query.trim().toLocaleLowerCase(locale);
  let count = 0;
  for (const e of events) {
    if (
      person &&
      people.size &&
      (e.memberId ?? "none") !== person &&
      (person === "none" || people.has(person))
    )
      continue;
    if (week && !groups.has(e.date)) continue;
    if (
      needle &&
      !(e.title + " " + e.search).toLocaleLowerCase(locale).includes(needle)
    )
      continue;
    if (
      (status === "pending" && !e.pending) ||
      (status === "closed" && e.open) ||
      (status === "full" && e.used < e.capacity) ||
      (status === "open" && (!e.open || e.used >= e.capacity))
    )
      continue;
    if (!groups.has(e.date)) groups.set(e.date, []);
    groups.get(e.date)!.push(e);
    count++;
  }
  return (
    <section className="planner">
      <div className="tools">
        <div className="weekTools">
          <button
            className="light"
            aria-label={t("Periodo anterior")}
            onClick={() => setWeek(range.previous)}
          >
            <ChevronLeft />
          </button>
          <button className="light" onClick={() => setWeek(today.date)}>
            {t("Hoy")}
          </button>
          <button
            className="light"
            aria-label={t("Periodo siguiente")}
            onClick={() => setWeek(range.next)}
          >
            <ChevronRight />
          </button>
          <button
            className="light"
            aria-pressed={!week}
            onClick={() =>
              setWeek(week ? null : (events[0]?.date ?? today.date))
            }
          >
            {week ? t("Todos los turnos") : t("Semana")}
          </button>
        </div>
        <input
          type="search"
          aria-label={t("Buscar servicio o cliente")}
          placeholder={t("Buscar servicio o cliente")}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value) setWeek(null);
          }}
        />
        {people.size > 0 && (
          <select
            aria-label={t("Profesional")}
            value={person}
            onChange={(e) => setPerson(e.target.value)}
          >
            <option value="">{t("Todos los profesionales")}</option>
            {events.some((e) => !e.memberId) && (
              <option value="none">{t("Sin asignar")}</option>
            )}
            {Array.from(people, ([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}
        <select
          value={status}
          aria-label={t("Estado")}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">{t("Todos los estados")}</option>
          {!history && (
            <option value="pending">{t("Pendiente de aprobación")}</option>
          )}
          <option value="open">{t("Con plazas")}</option>
          <option value="full">{t("Completo")}</option>
          <option value="closed">{t("Reservas cerradas")}</option>
        </select>
      </div>
      <div className="row planCaption">
        <strong>
          {week
            ? dateLabel(range.first) + " – " + dateLabel(shift(range.first, 6))
            : t("Todos los turnos")}
        </strong>
        <small aria-live="polite">
          {!count && week && allowCreate && !history && range.next > today.date
            ? t("Pulsa un día para crear un turno.")
            : count + " · " + t("Turnos")}
          {!history && " · " + t("Ahora") + " " + today.time}
        </small>
      </div>
      {!count &&
        (!allowCreate ||
          !week ||
          history ||
          range.next <= today.date ||
          query ||
          status) && (
          <p className="emptyPlan">{t("No hay turnos en esta vista.")}</p>
        )}
      <div className={week ? "weekBoard" : "planList"}>
        {Array.from(groups, ([d, rows]) => (
          <div key={d} data-empty={!rows.length} data-today={d === today.date}>
            <h3>
              {allowCreate && !history && d >= today.date ? (
                <button
                  type="button"
                  className="light addSlot"
                  aria-label={t("Crear turno") + " · " + dateLabel(d)}
                  aria-haspopup="dialog"
                  onClick={() => setNewDate(d)}
                >
                  {dateLabel(d)}
                  <AddRounded fontSize="small" />
                </button>
              ) : (
                dateLabel(d)
              )}
            </h3>
            {rows.map((e) => (
              <button
                key={e.id}
                className="event light"
                data-tone={
                  !e.open
                    ? "closed"
                    : e.pending
                      ? "pending"
                      : e.used >= e.capacity
                        ? "full"
                        : e.capacity === 1
                          ? "single"
                          : "group"
                }
                onClick={() => select(e.id)}
              >
                <time>
                  {e.time} – {e.end}
                </time>
                <b>{e.title}</b>
                <span>
                  {e.used}/{e.capacity}{" "}
                  {t(e.capacity === 1 ? "plaza" : "plazas")}
                </span>
                {e.startsAt <= clock && e.endsAt > clock && (
                  <strong>{t("En curso")}</strong>
                )}
                {!e.open && <strong>{t("Reservas cerradas")}</strong>}
                {e.pending > 0 && (
                  <strong>
                    {e.pending} · {t("Pendiente")}
                  </strong>
                )}
                {e.used >= e.capacity && <strong>{t("Completo")}</strong>}
              </button>
            ))}
          </div>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label={newDate ? t("Crear turno") : active?.title}
        onClose={() => {
          select("");
          setNewDate("");
          if (location.hash.startsWith("#turno-"))
            window.history.replaceState(
              window.history.state,
              "",
              location.pathname + location.search,
            );
        }}
      >
        <button
          className="light dismiss"
          aria-label={t("Cerrar")}
          onClick={() => dialog.current?.close()}
        >
          <Close />
        </button>
        {newDate ? (
          <NewSlot
            staff={staff}
            date={newDate}
            services={services}
            onPublished={() => {
              setWeek(newDate);
              setQuery("");
              setPerson("");
              setStatus("");
              dialog.current?.close();
            }}
          />
        ) : (
          active?.detail
        )}
      </dialog>
    </section>
  );
}
