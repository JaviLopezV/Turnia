"use client";
import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import EventAvailableOutlined from "@mui/icons-material/EventAvailableOutlined";
import AccessTimeRounded from "@mui/icons-material/AccessTimeRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import RadioButtonUncheckedRounded from "@mui/icons-material/RadioButtonUncheckedRounded";
import ChevronLeftRounded from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import SubmitButton from "@/app/SubmitButton";
import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { guestAction } from "@/app/lib/guest-actions";
import { period, views, type View } from "@/app/lib/booking-calendar";
import "./calendar.css";

type Slot = {
  id: string;
  date: string;
  time: string;
  title: string;
  price: string;
  service: string;
  instant: string;
  professional: { id: string; name: string } | null;
  capacity: number;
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
  business,
  slug,
  verified,
  customerName,
  preference,
  managing,
  preview,
  restaurant = false,
  startOnBookings,
  policy,
  revision,
  initial,
  initialProfessional,
  today,
  children,
}: {
  slots: Slot[];
  business: string;
  slug: string;
  verified: boolean;
  customerName?: string;
  preference?: string;
  managing: boolean;
  preview: boolean;
  restaurant?: boolean;
  startOnBookings: boolean;
  policy: string;
  revision: number;
  initial?: string;
  initialProfessional?: string;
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
  const summary = useRef<HTMLElement>(null);
  function openBookings() {
    setBookings(true);
    requestAnimationFrame(() => document.getElementById("reservas")?.focus());
  }
  const saved = slots.find(
    (s) =>
      s.id === initial &&
      (!initialProfessional ||
        initialProfessional === "any" ||
        initialProfessional === s.professional?.id),
  );
  const [view, setView] = useState<View>(
    views.find((v) => v === preference) ?? "Semana",
  );
  const [date, setDate] = useState(saved?.date ?? slots[0]?.date ?? today);
  const [id, pick] = useState(saved?.id);
  const [service, setService] = useState(saved?.service ?? "");
  const [professional, setProfessional] = useState(
    saved && initialProfessional && initialProfessional !== "any"
      ? initialProfessional
      : "",
  );
  const people = new Map(
    slots.flatMap((s) =>
      s.professional && (!service || s.service === service)
        ? [[s.professional.id, s.professional.name] as const]
        : [],
    ),
  );
  const [search, setSearch] = useState("");
  const [name, setName] = useState(customerName ?? "");
  const [part, setPart] = useState(0);
  const services = new Map<string, Slot>();
  for (const s of slots)
    if (!services.has(s.service)) services.set(s.service, s);
  function matches(
    s: Slot,
    filter: string,
    range: number,
    person = professional,
  ) {
    return (
      (!person || s.professional?.id === person) &&
      (!filter || s.service === filter) &&
      (!range || band(s) === range)
    );
  }
  const options = slots.filter((s) => matches(s, service, part));
  const grouped = new Map<string, Slot>();
  for (const s of options) {
    const key = s.service + ":" + s.instant;
    const prev = grouped.get(key);
    if (
      !prev ||
      s.id === id ||
      (prev.id !== id && (s.mine || (!prev.mine && s.free > prev.free)))
    )
      grouped.set(key, s);
  }
  const filtered =
    managing || professional ? options : Array.from(grouped.values());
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
  function changeFilter(
    filter: string,
    range: number,
    person = filter === service ? professional : "",
  ) {
    setProfessional(person);
    setService(filter);
    setPart(range);
    const options = slots.filter((s) => matches(s, filter, range, person));
    if (options.some((slot) => slot.id === id)) return;
    choose(
      options.find((slot) => slot.date >= date)?.date ??
        options[0]?.date ??
        date,
    );
  }
  function navigate(start: string) {
    const target = period(start, view);
    choose(target.days.find((d) => days.has(d)) ?? start);
  }
  function slotStatus(slot: Slot) {
    if (slot.mine) return t("Mi reserva");
    if (slot.closed) return t("Reservas cerradas");
    if (slot.free <= 0) return t("Completo");
    return slot.free === 1
      ? t("1 plaza libre")
      : slot.free + " " + t("plazas libres");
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
                {mine ? (
                  <EventAvailableOutlined fontSize="small" />
                ) : (
                  <CalendarMonthOutlined fontSize="small" />
                )}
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
        {services.size > 0 && (
          <section className="catalog">
            <div className="row">
              <h2>{t("Servicios")}</h2>
              {service && (
                <button
                  className="light"
                  onClick={() => changeFilter("", part)}
                >
                  {t("Todos los servicios")}
                </button>
              )}
            </div>
            {services.size > 5 && (
              <input
                type="search"
                aria-label={t("Buscar servicio")}
                placeholder={t("Buscar servicio")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            )}
            <div className="serviceOptions">
              {Array.from(
                services,
                ([key, s]) =>
                  s.title
                    .toLocaleLowerCase(locale)
                    .includes(search.trim().toLocaleLowerCase(locale)) && (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={key === service}
                      onClick={() =>
                        changeFilter(service === key ? "" : key, part)
                      }
                    >
                      <b>{s.title}</b>
                      {key === service ? (
                        <CheckCircleRounded />
                      ) : (
                        <RadioButtonUncheckedRounded />
                      )}
                      <span>
                        <AccessTimeRounded fontSize="inherit" /> {s.minutes} min
                        ·{" "}
                        {restaurant
                          ? s.capacity +
                            " " +
                            t(s.capacity === 1 ? "comensal" : "comensales")
                          : s.capacity === 1
                            ? t("Individual")
                            : t("Clase grupal")}
                      </span>
                      <strong>{s.price}</strong>
                      <small>
                        {format(s.date, {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}{" "}
                        · {s.time} · {slotStatus(s)}
                      </small>
                    </button>
                  ),
              )}
            </div>
            {search &&
              ![...services.values()].some((s) =>
                s.title
                  .toLocaleLowerCase(locale)
                  .includes(search.trim().toLocaleLowerCase(locale)),
              ) && <p role="status">{t("Sin resultados")}</p>}
          </section>
        )}
        <section className="picker" aria-label={t("Disponibilidad")}>
          <div className="row">
            <h2>{managing ? t("Gestionar turnos") : t("Elige tu horario")}</h2>
            <div
              className="viewSwitch"
              role="group"
              aria-label={t("Vista del calendario")}
            >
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
          {people.size > 0 && (
            <label>
              {t("Profesional")}
              <select
                value={professional}
                onChange={(e) => changeFilter(service, part, e.target.value)}
              >
                <option value="">
                  {t("Cualquier profesional disponible")}
                </option>
                {Array.from(people, ([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="filters">
            <strong>
              {service
                ? services.get(service)?.title
                : t("Todos los servicios")}
            </strong>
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
              <ChevronLeftRounded />
            </button>
            <strong aria-live="polite">{heading}</strong>
            <button
              aria-label={t("Periodo siguiente")}
              disabled={!slots.length || next > slots[slots.length - 1].date}
              onClick={() => navigate(next)}
            >
              <ChevronRightRounded />
            </button>
          </div>
          {view !== "Día" && (
            <div className="dateGrid" data-week={view === "Semana"}>
              {view === "Mes" &&
                [
                  t("Lun"),
                  t("Mar"),
                  t("Mié"),
                  t("Jue"),
                  t("Vie"),
                  t("Sáb"),
                  t("Dom"),
                ].map((d) => <small key={d}>{d}</small>)}
              {dates.map((d, i) => {
                const count = days.get(d)?.length ?? 0;
                return (
                  <button
                    key={d}
                    style={
                      i === 0 ? { gridColumnStart: offset + 1 } : undefined
                    }
                    disabled={!count}
                    aria-label={
                      format(d) +
                      ", " +
                      count +
                      " " +
                      t(count === 1 ? "horario" : "horarios")
                    }
                    aria-pressed={d === date}
                    aria-current={d === today ? "date" : undefined}
                    onClick={() => choose(d)}
                  >
                    {view === "Semana" && (
                      <span>
                        {format(d, { weekday: "short" }).replace(/\.$/, "")}
                      </span>
                    )}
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
            {filtered.length > 0 && (
              <button onClick={() => choose(filtered[0].date)}>
                {t("Primera disponibilidad")}
              </button>
            )}
          </div>
          <div className="calendarTimes" data-month={view === "Mes"}>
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
            {!filtered.length && (service || part !== 0) ? (
              <button
                type="button"
                className="resetFilters"
                onClick={() => changeFilter("", 0)}
              >
                {t("Limpiar filtros")}
              </button>
            ) : null}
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
                          onClick={() => {
                            pick(s.id);
                            requestAnimationFrame(() => {
                              summary.current?.focus({ preventScroll: true });
                              summary.current?.scrollIntoView({
                                block: "nearest",
                              });
                            });
                          }}
                        >
                          <div>
                            <strong>{s.time}</strong> · {s.minutes} min
                          </div>
                          <span>
                            {s.title}
                            {(professional || managing) && s.professional
                              ? " · " + s.professional.name
                              : ""}
                          </span>
                          <span>{slotStatus(s)}</span>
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
          </div>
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
              ref={summary}
              tabIndex={-1}
              aria-label={t("Tu selección")}
              key={selected.id}
            >
              <small>
                {business} · {t("Tu selección")}
              </small>
              <h2>{selected.title}</h2>
              {selected.professional && (
                <p>
                  {professional || managing
                    ? selected.professional.name
                    : t("Cualquier profesional disponible")}
                </p>
              )}
              <strong>
                {format(date)} · {selected.time}
              </strong>
              <p>
                {selected.minutes} min · {selected.price}
              </p>
              {managing ? (
                <Link
                  className="manageSlot"
                  href={`/${locale}/empresa?tab=turnos#turno-${selected.id}`}
                >
                  {t("Gestionar turno →")}
                </Link>
              ) : !selected.mine && (selected.closed || selected.free <= 0) ? (
                <p role="status">{slotStatus(selected)}</p>
              ) : preview ? (
                <p>{t("Vista previa de cliente · Solo lectura")}</p>
              ) : !verified ? (
                <>
                  {["guestAccess", "guestReset"].map((form) => (
                    <input
                      key={form + "choice"}
                      form={form}
                      name="professional"
                      type="hidden"
                      value={professional || "any"}
                    />
                  ))}
                  {["guestAccess", "guestReset"].map((form) => (
                    <input
                      key={form}
                      form={form}
                      name="slot"
                      type="hidden"
                      value={selected.id}
                    />
                  ))}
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
                      name="professional"
                      value={professional || "any"}
                    />
                    <input type="hidden" name="revision" value={revision} />
                    <label>
                      {t("Nombre")}
                      <input
                        name="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        autoComplete="name"
                        minLength={2}
                        maxLength={90}
                        required
                      />
                    </label>
                    {restaurant && (
                      <label>
                        {t("Número de comensales")}
                        <input
                          name="partySize"
                          type="number"
                          min={1}
                          max={selected.free}
                          step={1}
                          defaultValue={1}
                          required
                        />
                      </label>
                    )}
                    <small>
                      {t(
                        "El centro recibirá tu nombre y correo para gestionar la reserva. No incluyas información médica.",
                      )}
                    </small>
                    <small>
                      {t(
                        "Una solicitud pendiente no ocupa plaza. Comprueba el estado en Mis reservas.",
                      )}{" "}
                      <Link href={`/${locale}/legal/terms-and-conditions`}>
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
                    <SubmitButton value="reserve">
                      {t("Solicitar reserva")}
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
          {!managing && (!verified || !selected || selected.mine) && (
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
          tabIndex={0}
          aria-labelledby="tab-reservas"
          hidden={!bookings}
        >
          {children}
        </div>
      )}
    </>
  );
}
