"use client";
import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";
import BookingCalendar from "./reservar/[slug]/Calendar";
import { localSlot, shift } from "@/app/lib/booking-calendar";
import "./empresa/agenda.css";
import { useState } from "react";
import Calendar from "@mui/icons-material/CalendarMonthOutlined";
import Reset from "@mui/icons-material/RestartAltRounded";
import Store from "@mui/icons-material/StorefrontOutlined";
import Person from "@mui/icons-material/PersonOutlineRounded";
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
    "Imagina que Ana ha reservado desde tu enlace. Prueba las acciones de tu agenda.",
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
  signup,
  logged,
}: {
  signup: string;
  logged: boolean;
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  const [client, setClient] = useState(false);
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
          <h2>
            {client
              ? t("Reserva como cliente.")
              : t("Tu negocio en cinco pasos.")}
          </h2>
        </div>
        <div className="demoModes">
          <button aria-pressed={!client} onClick={() => setClient(false)}>
            <Store fontSize="small" /> {t("Panel del negocio")}
          </button>
          <button aria-pressed={client} onClick={() => setClient(true)}>
            <Person fontSize="small" /> {t("Vista de cliente")}
          </button>
        </div>
        <select
          className="demoSector"
          aria-label={t("Tipo de negocio")}
          value={sector}
          onChange={(event) => {
            clearCustom();
            setSector(Number(event.target.value));
          }}
        >
          {examples.map((item, i) => (
            <option key={item.sector} value={i}>
              {t(item.sector)}
            </option>
          ))}
        </select>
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
      <div hidden={client}>
        <Simulator
          logged={logged}
          key={sector + "-" + restart}
          business={business}
          signup={signup}
          reset={() => {
            clearCustom();
            reset(restart + 1);
          }}
        />
      </div>
      {client && <ClientDemo key={sector} business={business} />}
      <small className="disclaimer">
        {t(
          "Simulación sin registro. Al reiniciar, cambiar de sector o salir de la página se borran los cambios.",
        )}
      </small>
    </section>
  );
}

function Simulator({
  business,
  signup,
  logged,
  reset,
}: {
  business: (typeof examples)[number];
  signup: string;
  logged: boolean;
  reset: () => void;
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  const [step, go] = useState(0);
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
  const [summaryOpen, setSummaryOpen] = useState(false);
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
    setStatus(review ? "Pendiente" : "Confirmada");
    setPaid(false);
    setBlocked(false);
  }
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
            <b>{i + 1}</b>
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
            <h3>{t(steps[step][1])}</h3>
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
                  options={[
                    "Lunes",
                    "Martes",
                    "Miércoles",
                    "Jueves",
                    "Viernes",
                    "Sábado",
                    "Domingo",
                  ]}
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
                  change={setRepeat}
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
                      restartBooking(e.target.checked);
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
                <strong>Ana Ruiz · {t(status)}</strong>
                {status === "Pendiente" && (
                  <>
                    <p>{t("La solicitud aún no ocupa plaza.")}</p>
                    <button onClick={() => setStatus("Confirmada")}>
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
        <button
          className="summaryToggle"
          aria-expanded={summaryOpen}
          aria-controls="demo-summary"
          onClick={() => setSummaryOpen(!summaryOpen)}
        >
          <Calendar fontSize="small" /> {t("Resumen de la agenda")}{" "}
          {summaryOpen ? "−" : "+"}
        </button>
        <aside
          id="demo-summary"
          className="tourSummary"
          aria-label={t("Resumen de la agenda")}
        >
          <span className="kicker">
            <Calendar />{" "}
            {business.sector === "Otro" ? business.name : t(business.name)}
          </span>

          <h3>{custom ? service : t(service)}</h3>
          <p>
            {t(day)} · {time} · {duration}
          </p>
          <dl aria-live="polite">
            <dt>{t("Plazas ocupadas")}</dt>
            <dd>
              {last && occupied ? 1 : 0} / {capacity}
            </dd>
            <dt>{t("Cobro")}</dt>
            <dd>
              {priced && price + " · "}
              {t(payment)}
            </dd>
            <dt>{t("Agenda")}</dt>
            <dd>{t(repeat)}</dd>
            <dt>{t("Confirmación")}</dt>
            <dd>{manual ? "Manual" : t("Automática")}</dd>
            <dt>{t("Recordatorio al cliente")}</dt>
            <dd>{remind ? t("Activado") : t("Desactivado")}</dd>
            {last && (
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

function ClientDemo({ business }: { business: (typeof examples)[number] }) {
  const locale = useLocale();
  const t = agendaText(locale);
  const [today] = useState(() => localSlot(new Date()).date);
  const [booking, setBooking] = useState<string>();
  const [cancelled, setCancelled] = useState(false);

  const slots = Array.from({ length: 28 }, (_, index) =>
    business.services.map((service, i) => ({
      id: index + "-" + i,
      date: shift(today, index + 1),
      time: i ? "17:00" : "10:30",
      title: business.sector === "Otro" ? service : t(service),
      service: business.sector === "Otro" ? "custom" : service,
      minutes: business.minutes,
      price: "25 € · " + t("En el centro"),
      free:
        business.capacity - Number(booking === index + "-" + i && !cancelled),
      mine: booking === index + "-" + i && !cancelled,
      closed: false,
    })),
  ).flat();
  const selected = slots.find((slot) => slot.id === booking);
  return (
    <div className="agenda clientDemo">
      <div className="row">
        <strong>
          {business.sector === "Otro" ? business.name : t(business.name)}
        </strong>
        <small>{t("Demo sin correos ni reservas reales.")}</small>
      </div>
      <BookingCalendar
        slots={slots}
        today={today}
        managing={false}
        verified={true}
        slug=""
        revision={0}
        policy=""
        startOnBookings={false}
        demoAction={(id, openBookings) =>
          selected && !cancelled ? (
            <button onClick={openBookings}>
              {t("Mis reservas")} · {selected.title} · {selected.time}
            </button>
          ) : (
            <button
              onClick={() => {
                setBooking(id);
                setCancelled(false);
                openBookings();
              }}
            >
              {t("Simular reserva")}
            </button>
          )
        }
      >
        <section>
          {selected ? (
            <div className="row">
              <div>
                <strong>{selected.title}</strong>
                <p>
                  {new Date(selected.date).toLocaleDateString(locale, {
                    dateStyle: "long",
                    timeZone: "UTC",
                  })}{" "}
                  · {selected.time} · {selected.minutes} min
                </p>
              </div>
              <span
                className="visitStatus"
                data-state={cancelled ? "CANCELED" : "CONFIRMED"}
              >
                {t(cancelled ? "Cancelada" : "Confirmada")}
              </span>
              {!cancelled && (
                <button className="light" onClick={() => setCancelled(true)}>
                  {t("Cancelar reserva")}
                </button>
              )}
            </div>
          ) : (
            <p>{t("No tienes reservas próximas en este centro.")}</p>
          )}
        </section>
      </BookingCalendar>
    </div>
  );
}
