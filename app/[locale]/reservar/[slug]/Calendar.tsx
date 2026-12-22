"use client";
import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";
import SubmitButton from "@/app/SubmitButton";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { guestAction } from "@/app/lib/guest-actions";
import {
  canRequest,
  period,
  views,
  type View,
} from "@/app/lib/booking-calendar";
import "./calendar.css";

type Slot = {
  id: string;
  date: string;
  time: string;
  title: string;
  price: string;
  payable?: boolean;
  service: string;
  minutes: number;
  free: number;
  mine: boolean;
  closed: boolean;
};
const bands = ["Todo el día", "Mañana", "Tarde", "Noche"];
function band(s: Slot) {
  return s.time < "12:00" ? 1 : s.time < "20:00" ? 2 : 3;
}

export default function Calendar({
  slots,
  slug,
  verified,
  customerName,
  preference,
  managing,
  startOnBookings,
  demoAction,
  policy,
  legalVersion,
  revision,
  initial,
  today,
  children,
}: {
  slots: Slot[];
  slug: string;
  verified: boolean;
  customerName?: string;
  preference?: string;
  managing: boolean;
  startOnBookings: boolean;
  demoAction?: (id: string, openBookings: () => void) => ReactNode;
  policy: string;
  legalVersion?: string;
  revision: number;
  initial?: string;
  today: string;
  children: ReactNode;
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  function format(
    date: string,
    options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  ) {
    return new Date(date).toLocaleDateString(locale, {
      ...options,
      timeZone: "UTC",
    });
  }
  const [bookings, setBookings] = useState(!managing && startOnBookings);
  function openBookings() {
    setBookings(true);
    document.getElementById("tab-reservas")?.focus();
  }
  const saved = slots.find((s) => s.id === initial);
  const [view, setView] = useState<View>(
    views.find((v) => v === preference) ?? "Semana",
  );
  const [date, setDate] = useState(
    saved?.date ??
      (!managing ? slots.find(canRequest)?.date : undefined) ??
      slots[0]?.date ??
      today,
  );
  const [id, pick] = useState(saved?.id);
  const [service, setService] = useState("");
  const [part, setPart] = useState(0);
  const services = new Map(slots.map((s) => [s.service, s.title]));
  function matches(s: Slot, filter: string, range: number) {
    return (!filter || s.service === filter) && (!range || band(s) === range);
  }
  const filtered = slots.filter((s) => matches(s, service, part));
  const earliest = filtered.find(canRequest);
  const days = new Map<string, Slot[]>();
  for (const s of filtered) {
    if (!days.has(s.date)) days.set(s.date, []);
    days.get(s.date)!.push(s);
  }
  const times = days.get(date) ?? [];
  const selected = times.find((s) => s.id === id);
  const { first, next, previous, days: dates, offset } = period(date, view);
  function choose(day: string) {
    setDate(day);
    pick(undefined);
  }
  function changeFilter(filter: string, range: number) {
    setService(filter);
    setPart(range);
    const options = slots.filter((s) => matches(s, filter, range));
    choose(
      options.find((s) => s.date >= date && (managing || canRequest(s)))
        ?.date ??
        (!managing ? options.find(canRequest)?.date : undefined) ??
        options[0]?.date ??
        date,
    );
  }
  function selectTime(slot: Slot) {
    setDate(slot.date);
    pick(slot.id);
    requestAnimationFrame(() => {
      const summary = document.getElementById("confirmar");
      summary?.focus({ preventScroll: true });
      summary?.scrollIntoView({ block: "nearest" });
    });
  }
  function navigate(start: string) {
    const target = period(start, view);
    choose(target.days.find((d) => days.has(d)) ?? start);
  }
  const heading =
    view === "Día"
      ? format(date)
      : view === "Mes"
        ? format(date, { month: "long", year: "numeric" })
        : format(first, { day: "numeric", month: "short" }) +
          " – " +
          format(dates[6], { day: "numeric", month: "short", year: "numeric" });
  return (
    <>
      {!managing && (
        <div className="bookingTabs" role="tablist" aria-label={t("Agenda")}>
          {[t("Calendario"), t("Mis reservas")].map((label, index) => {
            const mine = index === 1;
            const panel = mine ? "reservas" : "calendario";
            return (
              <button
                key={panel}
                type="button"
                role="tab"
                id={"tab-" + panel}
                aria-controls={panel}
                aria-selected={bookings === mine}
                tabIndex={bookings === mine ? 0 : -1}
                onClick={() => setBookings(mine)}
                onKeyDown={(event) => {
                  if (
                    !["ArrowLeft", "ArrowRight", "Home", "End"].includes(
                      event.key,
                    )
                  )
                    return;
                  event.preventDefault();
                  const next =
                    event.key === "Home"
                      ? false
                      : event.key === "End"
                        ? true
                        : !mine;
                  setBookings(next);
                  document
                    .getElementById(next ? "tab-reservas" : "tab-calendario")
                    ?.focus();
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
      <div
        className="bookingLayout"
        id="calendario"
        hidden={bookings}
        role={managing ? undefined : "tabpanel"}
        aria-labelledby={managing ? undefined : "tab-calendario"}
      >
        <section className="picker" aria-label={t("Disponibilidad")}>
          <div className="row">
            <h2>{managing ? t("Gestionar turnos") : t("Elige tu horario")}</h2>
            <div className="viewSwitch">
              {views.map((v) => (
                <button
                  key={v}
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                >
                  {t(v)}
                </button>
              ))}
            </div>
          </div>
          <div className="filters">
            <label>
              {t("Servicio")}
              <select
                value={service}
                onChange={(e) => changeFilter(e.target.value, part)}
              >
                <option value="">{t("Todos los servicios")}</option>
                {Array.from(services, ([key, title]) => (
                  <option key={key} value={key}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Franja horaria")}
              <select
                value={part}
                onChange={(e) => changeFilter(service, Number(e.target.value))}
              >
                {bands.map((name, i) => (
                  <option key={name} value={i}>
                    {t(name)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="period">
            <button
              aria-label={t("Periodo anterior")}
              disabled={first <= today}
              onClick={() => navigate(previous)}
            >
              ‹
            </button>
            <strong aria-live="polite">{heading}</strong>
            <button
              aria-label={t("Periodo siguiente")}
              disabled={!slots.length || next > slots[slots.length - 1].date}
              onClick={() => navigate(next)}
            >
              ›
            </button>
          </div>
          {view !== "Día" && (
            <div className="dateGrid">
              {[
                t("Lun"),
                t("Mar"),
                t("Mié"),
                t("Jue"),
                t("Vie"),
                t("Sáb"),
                t("Dom"),
              ].map((d) => (
                <small key={d}>{d}</small>
              ))}
              {dates.map((d, i) => {
                const count = days.get(d)?.length ?? 0;
                return (
                  <button
                    key={d}
                    style={
                      i === 0 ? { gridColumnStart: offset + 1 } : undefined
                    }
                    disabled={!count}
                    aria-label={format(d) + ", " + count + " " + t("horarios")}
                    aria-pressed={d === date}
                    aria-current={d === today ? "date" : undefined}
                    onClick={() => choose(d)}
                  >
                    {Number(d.slice(-2))}
                    {count > 0 && <i />}
                  </button>
                );
              })}
            </div>
          )}
          <div className="shortcuts">
            <button disabled={today === date} onClick={() => choose(today)}>
              {t("Hoy")}
            </button>
            {(service || part !== 0) && (
              <button onClick={() => changeFilter("", 0)}>
                {t("Quitar filtros")}
              </button>
            )}
            {earliest && (
              <button onClick={() => selectTime(earliest)}>
                {t("Primera disponibilidad")}
              </button>
            )}
          </div>
          <div aria-live="polite">
            <h3>{format(date)}</h3>
            {!times.length && (
              <p>
                {!slots.length
                  ? t("El centro aún no tiene horarios disponibles.")
                  : !filtered.length
                    ? t(
                        "No hay horarios con estos filtros. Prueba otra franja o servicio.",
                      )
                    : t("No hay horarios disponibles este día.")}
              </p>
            )}
          </div>
          {bands.slice(1).map((label, i) => {
            const group = times.filter((s) => band(s) === i + 1);
            return (
              group.length > 0 && (
                <div className="timeGroup" key={label}>
                  <small>{t(label)}</small>
                  <div className="timeGrid">
                    {group.map((s) => (
                      <button
                        key={s.id}
                        aria-pressed={selected?.id === s.id}
                        onClick={() => selectTime(s)}
                      >
                        <strong>{s.time}</strong> · {s.minutes} min
                        <span>{s.title}</span>
                        <span>
                          {s.closed
                            ? t("Reservas cerradas")
                            : s.free <= 0
                              ? t("Completo")
                              : s.mine
                                ? t("Mi reserva")
                                : s.free === 1
                                  ? t("1 plaza libre")
                                  : s.free + " " + t("plazas libres")}
                        </span>
                        <span>{s.price}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )
            );
          })}
          <small>
            {t("Hora peninsular española · El centro gestiona los cobros.")}
          </small>
        </section>
        <div className="bookingSide">
          {initial && !saved && (
            <p role="status">
              {t("Ese turno ya no está disponible. Elige otro horario.")}
            </p>
          )}
          {selected && (
            <section
              id="confirmar"
              tabIndex={-1}
              aria-label={t("Tu selección")}
              key={selected.id}
            >
              <small>{t("Tu selección")}</small>
              <h2>{selected.title}</h2>
              <strong>
                {format(date)} · {selected.time}
              </strong>
              <p>
                {selected.minutes} min · {selected.price}
              </p>
              {demoAction ? (
                demoAction(selected.id, openBookings)
              ) : managing ? (
                <Link
                  className="manageSlot"
                  href={`/${locale}/empresa?tab=turnos&view=day&day=${selected.date}&slot=${selected.id}`}
                >
                  {t("Gestionar turno →")}
                </Link>
              ) : !verified ? (
                <>
                  <input
                    form="guestAccess"
                    name="slot"
                    type="hidden"
                    value={selected.id}
                  />
                  <button type="button" onClick={openBookings}>
                    {t("Verifica tu correo para continuar")}
                  </button>
                </>
              ) : selected.mine ? (
                <button type="button" onClick={openBookings}>
                  {t("Ver mi reserva")}
                </button>
              ) : (
                <>
                  <p className="policyText">{policy}</p>
                  <form action={guestAction} className="stack">
                    <input type="hidden" name="slug" value={slug} />
                    <input type="hidden" name="id" value={selected.id} />
                    <input
                      type="hidden"
                      name="legalVersion"
                      value={legalVersion}
                    />
                    <input type="hidden" name="revision" value={revision} />
                    <label>
                      {t("Nombre")}
                      <input
                        name="name"
                        defaultValue={customerName}
                        autoComplete="name"
                        minLength={2}
                        maxLength={90}
                        required
                      />
                    </label>
                    <small>
                      {t(
                        "El centro recibirá tu nombre y correo para gestionar la reserva. No incluyas información médica.",
                      )}
                    </small>
                    <small>
                      {t(
                        "Una solicitud pendiente no ocupa plaza. Comprueba el estado en Mis reservas.",
                      )}{" "}
                      <Link
                        target="_blank"
                        rel="noopener noreferrer"
                        href={`/${locale}/legal/privacy`}
                      >
                        {t("Privacidad")} ↗
                      </Link>{" "}
                      ·{" "}
                      <Link
                        target="_blank"
                        rel="noopener noreferrer"
                        href={`/${locale}/legal/terms-and-conditions`}
                      >
                        {t("Condiciones de reserva")}
                      </Link>
                    </small>
                    <label className="check">
                      <input
                        type="checkbox"
                        required
                        name="accept"
                        value="yes"
                      />
                      {t(
                        "Acepto las normas y la tarifa de este turno. La reserva solo es válida cuando figura como confirmada.",
                      )}
                    </label>
                    <strong>
                      {selected.title} · {format(date)} · {selected.time} ·{" "}
                      {selected.minutes} min · {selected.price}
                    </strong>
                    {selected.payable && (
                      <small>
                        {t(
                          "Si se confirma la reserva, pagarás la tarifa al centro. BookMyHour no realiza el cobro.",
                        )}
                      </small>
                    )}
                    <SubmitButton value="reserve">
                      {t(
                        selected.payable
                          ? "Reservar con obligación de pago"
                          : "Solicitar reserva",
                      )}
                    </SubmitButton>
                  </form>
                </>
              )}
            </section>
          )}
          {managing && !selected && (
            <section>
              {t(
                "Selecciona un turno para consultar asistentes y gestionar reservas.",
              )}
            </section>
          )}
          {!demoAction &&
            !managing &&
            (!verified || !selected || selected.mine) && (
              <details>
                <summary>{t("Normas de reserva y cancelación")}</summary>
                <p className="policyText">{policy}</p>
              </details>
            )}
        </div>
      </div>
      {!managing && (
        <div
          className="bookingLayout"
          role="tabpanel"
          id="reservas"
          aria-labelledby="tab-reservas"
          hidden={!bookings}
        >
          {children}
        </div>
      )}
    </>
  );
}
