"use client";
import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";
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
    sector: "Clínica dental",
    name: "Clínica Norte",
    services: ["Limpieza dental", "Revisión"],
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
    services: ["Consulta inicial"],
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

export default function Preview({ signup }: { signup: string }) {
  const locale = useLocale();
  const t = agendaText(locale);

  const [sector, setSector] = useState(0);
  const [restart, reset] = useState(0);
  return (
    <section id="como-funciona" className="demo">
      <div className="demoHead">
        <div>
          <span className="kicker">
            {t("Cómo funciona · Demo interactiva")}
          </span>
          <h2>{t("Tu negocio en cinco pasos.")}</h2>
        </div>
        <p>
          {t(
            "Elige tu sector y prueba el panel de empresa con datos de ejemplo. ¿Tu actividad no aparece? Elige «Otro» y escribe tu categoría.",
          )}
        </p>
      </div>
      <div className="sectors" role="group" aria-label={t("Tipo de negocio")}>
        {examples.map((item, i) => (
          <button
            key={t(item.sector)}
            aria-pressed={i === sector}
            onClick={() => setSector(i)}
          >
            {t(item.sector)}
          </button>
        ))}
      </div>
      <Simulator
        key={sector + "-" + restart}
        business={examples[sector]}
        signup={signup}
        reset={() => reset(restart + 1)}
      />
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
  reset,
}: {
  business: (typeof examples)[number];
  signup: string;
  reset: () => void;
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  const [step, go] = useState(0);
  const custom = business.sector === "Otro";
  const [activity, setActivity] = useState("");
  const [service, setService] = useState(business.services[0]);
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
            <p>
              {custom && step === 0
                ? t(
                    "Al registrarte, elige «Otro» y escribe tu actividad. Tus clientes la verán en la página de reservas y podrás editarla desde tu perfil.",
                  )
                : t(steps[step][2])}
            </p>
          </div>
          <div className="tourFields" key={step}>
            {step === 0 && (
              <>
                {custom ? (
                  <>
                    <label>
                      {t("Actividad")}
                      <input
                        type="text"
                        maxLength={90}
                        placeholder={t("Ej. Fisioterapia")}
                        value={activity}
                        onChange={(e) => setActivity(e.target.value)}
                      />
                    </label>
                    <label>
                      {t("Servicio")}
                      <input
                        type="text"
                        maxLength={90}
                        placeholder={t("Ej. Consulta inicial")}
                        value={service}
                        onChange={(e) => setService(e.target.value)}
                      />
                    </label>
                  </>
                ) : (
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
                {t("Registrar mi negocio")} <East />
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
            <Calendar /> {t(business.name)}
          </span>
          {custom && <p>{activity.trim() || t("Tu actividad")}</p>}
          <h3>{(custom ? service.trim() : t(service)) || t("Tu servicio")}</h3>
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
