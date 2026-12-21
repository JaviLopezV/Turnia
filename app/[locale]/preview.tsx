"use client";
import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";
import BookingCalendar from "./reservar/[slug]/Calendar";
import { demoDates, weekdays } from "@/app/lib/demo-calendar";
import Store from "@mui/icons-material/StorefrontOutlined";
import Person from "@mui/icons-material/PersonOutlineRounded";
import Check from "@mui/icons-material/CheckRounded";
import { localSlot } from "@/app/lib/booking-calendar";
import "./empresa/agenda.css";
import { useState } from "react";
import Calendar from "@mui/icons-material/CalendarMonthOutlined";
import Reset from "@mui/icons-material/RestartAltRounded";
import East from "@mui/icons-material/EastRounded";

const examples = [
  {
    sector: "Pilates",
    name: "Estudio Alba",
    services: ["Pilates reformer", "Pilates suelo"],
    minutes: 50,
    capacity: 8,
  },
  {
    sector: "Peluquería",
    name: "Salón Norte",
    services: ["Corte", "Peinado"],
    minutes: 45,
    capacity: 1,
  },
  {
    sector: "Música",
    name: "Escuela Tempo",
    services: ["Piano individual", "Guitarra"],
    minutes: 60,
    capacity: 1,
  },
  {
    sector: "Gimnasio",
    name: "Club Forma",
    services: ["Fuerza en grupo", "Movilidad"],
    minutes: 55,
    capacity: 12,
  },
  {
    sector: "Otro",
    name: "Tu negocio",
    services: ["Tu servicio"],
    minutes: 45,
    capacity: 1,
  },
];
const steps = [
  [
    "Servicio",
    "Define tu servicio",
    "Elige qué ofreces y cuántas personas puedes atender a la vez.",
  ],
  [
    "Cobro",
    "Establece cómo cobrar",
    "El cliente verá las condiciones al reservar. Tú gestionas el cobro y validas el pago o el saldo.",
  ],
  [
    "Horarios",
    "Organiza tu semana",
    "Elige el primer turno y repítelo cada semana. En tu agenda puedes cerrar o reabrir turnos.",
  ],
  [
    "Reglas",
    "Decide cómo aceptar reservas",
    "El cliente verifica su correo. Tú decides si revisas cada solicitud y cuándo se considera tardía una cancelación.",
  ],
  [
    "Reservas",
    "Gestiona tu primera reserva",
    "Prueba la reserva de Ana. Los cambios también se verán en la vista de cliente.",
  ],
];

function Choice({
  label,
  value,
  options,
  change,
}: {
  label: string;
  value: string;
  options: string[];
  change: (v: string) => void;
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {options.map((option) => (
          <option key={option} value={option}>
            {t(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function Preview({
  now,
  signup,
  logged,
}: {
  now: number;
  signup: string;
  logged: boolean;
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  const [client, setClient] = useState(false);
  function switchView(next: boolean) {
    setClient(next);
    requestAnimationFrame(() => {
      const panel = document.getElementById("demo-panel");
      panel?.focus({ preventScroll: true });
      panel?.scrollIntoView({ block: "start" });
    });
  }
  const [sector, setSector] = useState(0);
  const [activity, setActivity] = useState("");
  const [customService, setCustomService] = useState("");
  const custom = examples[sector].sector === "Otro";
  const business = custom
    ? {
        ...examples[sector],
        name: activity.trim() || t("Tu actividad"),
        services: [customService.trim() || t("Tu servicio")],
      }
    : examples[sector];
  function clearCustom() {
    setActivity("");
    setCustomService("");
  }
  const [restart, reset] = useState(0);
  return (
    <section id="como-funciona" className="demo">
      <div className="demoHead">
        <div>
          <span className="kicker">
            {t("Cómo funciona · Demo interactiva")}
          </span>
          <h2>{t("Prueba los dos lados de una reserva.")}</h2>
        </div>
        <p>
          {t(
            "Configura un turno, reserva como Ana y vuelve al negocio para aprobar la solicitud. Sin registro ni correos reales.",
          )}
        </p>
      </div>
      <div
        className="demoModes"
        role="group"
        aria-label={t("Vista de la demo")}
      >
        <button aria-pressed={!client} onClick={() => setClient(false)}>
          <Store />
          {t("Panel del negocio")}
        </button>
        <button aria-pressed={client} onClick={() => setClient(true)}>
          <Person />
          {t("Vista de cliente")}
        </button>
      </div>
      <div className="sectors" role="group" aria-label={t("Tipo de negocio")}>
        {examples.map((item, i) => (
          <button
            key={t(item.sector)}
            aria-pressed={i === sector}
            onClick={() => {
              if (i !== sector) clearCustom();
              setSector(i);
            }}
          >
            {t(item.sector)}
          </button>
        ))}
      </div>
      {custom && (
        <div className="tourFields customDemo">
          <label>
            {t("Actividad")}
            <input
              type="text"
              maxLength={90}
              value={activity}
              placeholder={t("Ej. Estudio de cerámica")}
              onChange={(e) => setActivity(e.target.value)}
            />
          </label>
          <label>
            {t("Servicio")}
            <input
              type="text"
              maxLength={90}
              value={customService}
              placeholder={t("Ej. Taller de torno")}
              onChange={(e) => setCustomService(e.target.value)}
            />
          </label>
        </div>
      )}
      <div id="demo-panel" tabIndex={-1}>
        <Simulator
          now={now}
          client={client}
          switchView={switchView}
          logged={logged}
          key={sector + "-" + restart}
          business={business}
          signup={signup}
          reset={() => {
            clearCustom();
            switchView(false);
            reset(restart + 1);
          }}
        />
      </div>

      <small className="disclaimer">
        {t(
          "Simulación sin registro. Al reiniciar, cambiar de sector o salir de la página se borran los cambios.",
        )}
      </small>
    </section>
  );
}

function Simulator({
  now,
  client,
  switchView,
  business,
  signup,
  logged,
  reset,
}: {
  now: number;
  client: boolean;
  switchView: (client: boolean) => void;
  business: (typeof examples)[number];
  signup: string;
  logged: boolean;
  reset: () => void;
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  const [step, setStep] = useState(0);
  const [booking, setBooking] = useState<number | null>(null);
  function go(i: number) {
    if (i === steps.length - 1 && booking === null) setBooking(0);
    setStep(i);
    requestAnimationFrame(() => {
      const title = document.getElementById("demo-step");
      title?.focus({ preventScroll: true });
      if (title && title.getBoundingClientRect().top < 0)
        document
          .getElementById("demo-panel")
          ?.scrollIntoView({ block: "start" });
    });
  }
  const [choice, setService] = useState(business.services[0]);
  const custom = business.sector === "Otro";
  const service = custom ? business.services[0] : choice;
  const [duration, setDuration] = useState(business.minutes + " min");
  const [capacity, setCapacity] = useState(String(business.capacity));
  const [payment, setPayment] = useState("En el centro");
  const [price, setPrice] = useState("25 €");
  const [day, setDay] = useState("Martes");
  const [time, setTime] = useState("10:30");
  const [repeat, setRepeat] = useState("4 semanas");
  const [cancel, setCancel] = useState("12 h");
  const [lead, setLead] = useState("2 h");
  const [manual, setManual] = useState(true);
  const [remind, setRemind] = useState(true);
  const [status, setStatus] = useState("Pendiente");
  const [paid, setPaid] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const priced = ["En el centro", "Transferencia", "Bizum"].includes(payment);
  const occupied = ["Confirmada", "Asistió", "Ausencia"].includes(status);
  const last = step === steps.length - 1;
  function restartBooking(review = manual) {
    setBooking(0);
    setStatus(review ? "Pendiente" : "Confirmada");
    setPaid(false);
    setBlocked(false);
  }
  const dates = demoDates(now, day, time, parseInt(repeat), parseInt(lead));
  const index = Math.min(booking ?? 0, dates.length - 1);
  const date = dates[index];
  const format = (key: string) =>
    new Date(key).toLocaleDateString(locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  const title = custom ? service : t(service);
  const businessName = custom ? business.name : t(business.name);
  const cost = (priced ? price + " · " : "") + t(payment);
  const active = booking !== null && (occupied || status === "Pendiente");
  const slots = dates.map((date, i) => ({
    id: String(i),
    date,
    time,
    title,
    price: cost,
    service: "demo",
    minutes: parseInt(duration),
    free: Number(capacity) - Number(active && occupied && index === i),
    mine: active && index === i,
    closed: false,
  }));
  function manageBooking() {
    setStep(steps.length - 1);
    switchView(false);
  }
  if (client)
    return (
      <div className="agenda clientDemo">
        <div className="row">
          <strong>{businessName}</strong>
          <small>{t("Demo sin correos ni reservas reales.")}</small>
          <button className="light" onClick={reset}>
            <Reset />
            {t("Reiniciar demo")}
          </button>
        </div>
        <BookingCalendar
          slots={slots}
          initial={String(index)}
          today={localSlot(new Date(now)).date}
          managing={false}
          verified
          slug=""
          revision={0}
          policy=""
          startOnBookings={booking !== null}
          demoAction={(id, openBookings) => (
            <div className="demoReserve">
              <p>
                {t("Confirmación")} · {manual ? t("Manual") : t("Automática")}
                <br />
                {t("Aviso para cancelar")} · {cancel}
              </p>
              {active ? (
                <button onClick={openBookings}>
                  {t("Mis reservas")} · {format(date)}
                </button>
              ) : blocked ? (
                <button onClick={manageBooking}>
                  {t("Desbloquear cliente")}
                </button>
              ) : (
                <button
                  onClick={() => {
                    setBooking(Number(id));
                    setStatus(manual ? "Pendiente" : "Confirmada");
                    setPaid(false);
                    openBookings();
                  }}
                >
                  {t("Simular reserva")} · Ana Ruiz
                </button>
              )}
            </div>
          )}
        >
          <section>
            {booking === null ? (
              <p>{t("No tienes reservas próximas en este centro.")}</p>
            ) : (
              <>
                <div className="row">
                  <div>
                    <strong>{title} · Ana Ruiz</strong>
                    <p>
                      {format(date)} · {time} · {duration} · {cost}
                    </p>
                  </div>
                  <span
                    className="visitStatus"
                    data-state={
                      status === "Pendiente"
                        ? "REQUESTED"
                        : status === "Confirmada"
                          ? "CONFIRMED"
                          : status === "Asistió"
                            ? "ATTENDED"
                            : status === "Ausencia"
                              ? "ABSENT"
                              : status === "Rechazada"
                                ? "DECLINED"
                                : "CANCELED"
                    }
                  >
                    {t(status)}
                  </span>
                </div>
                {paid && occupied && <p>{t("Cobro validado")}</p>}
                <div className="row">
                  <button onClick={manageBooking}>
                    {t("Gestionar como negocio")} →
                  </button>
                  {["Pendiente", "Confirmada"].includes(status) && (
                    <button
                      className="light"
                      onClick={() => {
                        setStatus("Cancelada");
                        setPaid(false);
                      }}
                    >
                      {t("Cancelar reserva")}
                    </button>
                  )}
                </div>
              </>
            )}
          </section>
        </BookingCalendar>
      </div>
    );
  return (
    <div className="simulator">
      <div
        className="tourSteps"
        role="group"
        aria-label={t("Pasos de la demo")}
      >
        {steps.map(([name], i) => (
          <button
            key={t(name)}
            aria-label={t(name)}
            aria-current={step === i ? "step" : undefined}
            onClick={() => go(i)}
          >
            <b>{i < step ? <Check fontSize="small" /> : i + 1}</b>
            <span>{t(name)}</span>
          </button>
        ))}
      </div>
      <div className="tourBody">
        <div className="tourEditor">
          <div aria-live="polite">
            <span className="kicker">
              {t("Paso")} {step + 1} {t("de 5 ·")} {t(steps[step][0])}
            </span>
            <h3 id="demo-step" tabIndex={-1}>
              {t(steps[step][1])}
            </h3>
            <p>{t(steps[step][2])}</p>
          </div>
          <div className="tourFields" key={step}>
            {step === 0 && (
              <>
                {!custom && (
                  <Choice
                    label={t("Servicio")}
                    value={service}
                    options={business.services}
                    change={setService}
                  />
                )}
                <Choice
                  label={t("Duración")}
                  value={duration}
                  options={[30, 45, 50, 55, 60].map((n) => n + " min")}
                  change={setDuration}
                />
                <Choice
                  label={t("Plazas por turno")}
                  value={capacity}
                  options={["1", "4", "8", "12", "16"]}
                  change={setCapacity}
                />
              </>
            )}
            {step === 1 && (
              <>
                <Choice
                  label={t("Forma de cobro")}
                  value={payment}
                  options={[
                    "En el centro",
                    "Transferencia",
                    "Bizum",
                    "Bono",
                    "Cuota",
                    "Gratis",
                  ]}
                  change={(v) => {
                    setPayment(v);
                    setPaid(false);
                  }}
                />
                {priced && (
                  <Choice
                    label={t("Precio por persona")}
                    value={price}
                    options={["10 €", "15 €", "25 €", "40 €", "60 €", "90 €"]}
                    change={(v) => {
                      setPrice(v);
                      setPaid(false);
                    }}
                  />
                )}
              </>
            )}
            {step === 2 && (
              <>
                <Choice
                  label={t("Día")}
                  value={day}
                  options={weekdays}
                  change={setDay}
                />
                <Choice
                  label={t("Hora de inicio")}
                  value={time}
                  options={["09:00", "10:30", "12:00", "17:00", "19:00"]}
                  change={setTime}
                />
                <Choice
                  label={t("Publicar durante")}
                  value={repeat}
                  options={[
                    "1 semana",
                    "2 semanas",
                    "4 semanas",
                    "8 semanas",
                    "12 semanas",
                  ]}
                  change={(v) => {
                    setRepeat(v);
                    if (booking !== null)
                      setBooking(Math.min(booking, parseInt(v) - 1));
                  }}
                />
              </>
            )}
            {step === 3 && (
              <>
                <Choice
                  label={t("Antelación para reservar")}
                  value={lead}
                  options={["0 h", "1 h", "2 h", "12 h", "24 h"]}
                  change={setLead}
                />
                <Choice
                  label={t("Aviso para cancelar")}
                  value={cancel}
                  options={["0 h", "2 h", "6 h", "12 h", "24 h", "48 h"]}
                  change={setCancel}
                />
                <label>
                  <input
                    type="checkbox"
                    checked={manual}
                    onChange={(e) => {
                      setManual(e.target.checked);
                      if (status === "Pendiente" && !e.target.checked)
                        setStatus("Confirmada");
                    }}
                  />
                  {t("Revisar cada solicitud antes de confirmar")}
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={remind}
                    onChange={(e) => setRemind(e.target.checked)}
                  />
                  {t(
                    "Enviar al cliente un recordatorio por correo en las 24 horas previas",
                  )}
                </label>
                <p>
                  {t(
                    "También puedes limitar las reservas por cliente, definir condiciones y exigir revisión tras varias ausencias.",
                  )}
                </p>
              </>
            )}
            {last && (
              <>
                <strong className="demoPerson" role="status">
                  <span aria-hidden="true">AR</span>Ana Ruiz · {format(date)} ·{" "}
                  {time} · {t(status)}
                  {blocked && " · " + t("Bloqueado")}
                </strong>
                {status === "Pendiente" && (
                  <>
                    <p>{t("La solicitud aún no ocupa plaza.")}</p>
                    <button
                      disabled={blocked}
                      onClick={() => setStatus("Confirmada")}
                    >
                      {t("Aprobar")}
                    </button>
                    <button onClick={() => setStatus("Rechazada")}>
                      {t("Rechazar")}
                    </button>
                  </>
                )}
                {occupied && payment !== "Gratis" && (
                  <button onClick={() => setPaid(!paid)}>
                    {paid
                      ? t("Retirar validación")
                      : t("Validar cobro o saldo")}
                  </button>
                )}
                {status === "Confirmada" && (
                  <>
                    <button onClick={() => setStatus("Cancelada")}>
                      {t("Cancelar reserva")}
                    </button>
                    <p>{t("Simula el día de la cita")}</p>
                    <button onClick={() => setStatus("Asistió")}>
                      {t("Asistió")}
                    </button>
                    <button onClick={() => setStatus("Ausencia")}>
                      {t("No se presentó")}
                    </button>
                  </>
                )}
                <button onClick={() => setBlocked(!blocked)}>
                  {blocked
                    ? t("Desbloquear cliente")
                    : t("Bloquear nuevas reservas")}
                </button>
                <button onClick={() => restartBooking()}>
                  {t("Repetir ejemplo")}
                </button>
              </>
            )}
          </div>
          <div className="tourActions">
            {step > 0 && (
              <button onClick={() => go(step - 1)}>{t("Atrás")}</button>
            )}
            {last ? (
              <a className="solid" href={signup}>
                {logged ? t("Ir a mi agenda") : t("Registrar mi negocio")}{" "}
                <East />
              </a>
            ) : (
              <button className="solid" onClick={() => go(step + 1)}>
                {t("Siguiente")} <East />
              </button>
            )}
          </div>
        </div>
        <aside className="tourSummary" aria-label={t("Resumen de la agenda")}>
          <span className="kicker">
            <Calendar />{" "}
            {business.sector === "Otro" ? business.name : t(business.name)}
          </span>

          <h3>{title}</h3>
          <div
            className="demoWeek"
            role="group"
            aria-label={t("Cambiar el día del turno")}
          >
            {weekdays.map((label, i) => {
              const d = new Date(Date.UTC(2026, 0, 5 + i));
              return (
                <button
                  key={label}
                  aria-label={t(label)}
                  aria-pressed={day === label}
                  onClick={() => setDay(label)}
                >
                  {d
                    .toLocaleDateString(locale, {
                      weekday: "short",
                      timeZone: "UTC",
                    })
                    .slice(0, 2)}
                  <b>{day === label ? "●" : "·"}</b>
                </button>
              );
            })}
          </div>
          <p>
            {format(date)} · {time} · {duration}
          </p>
          <button className="demoTry" onClick={() => switchView(true)}>
            <Person />
            {t(
              booking === null ? "Reservar como cliente" : "Ver como cliente",
            )}{" "}
            <East />
          </button>
          <dl aria-live="polite">
            <dt>{t("Plazas ocupadas")}</dt>
            <dd>
              {booking !== null && occupied ? 1 : 0} / {capacity}
            </dd>
            <dt>{t("Cobro")}</dt>
            <dd>
              {priced && price + " · "}
              {t(payment)}
            </dd>
            <dt>{t("Antelación para reservar")}</dt>
            <dd>{lead}</dd>
            <dt>{t("Aviso para cancelar")}</dt>
            <dd>{cancel}</dd>
            <dt>{t("Agenda")}</dt>
            <dd>{t(repeat)}</dd>
            <dt>{t("Confirmación")}</dt>
            <dd>{manual ? "Manual" : t("Automática")}</dd>
            <dt>{t("Recordatorio al cliente")}</dt>
            <dd>{remind ? t("Activado") : t("Desactivado")}</dd>
            {booking !== null && (
              <>
                <dt>Ana Ruiz</dt>
                <dd>{t(status)}</dd>
                {occupied && payment !== "Gratis" && (
                  <>
                    <dt>{t("Pago o saldo")}</dt>
                    <dd>{paid ? t("Validado") : t("Sin validar")}</dd>
                  </>
                )}
              </>
            )}
          </dl>

          <button onClick={reset}>
            <Reset /> {t("Reiniciar demo")}
          </button>
        </aside>
      </div>
    </div>
  );
}
