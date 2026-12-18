"use client";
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
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

export default function Preview({ signup }: { signup: string }) {
  const [sector, setSector] = useState(0);
  const [restart, reset] = useState(0);
  return (
    <section id="como-funciona" className="demo">
      <div className="demoHead">
        <div>
          <span className="kicker">Cómo funciona · Demo interactiva</span>
          <h2>Tu negocio en cinco pasos.</h2>
        </div>
        <p>
          Elige tu sector y prueba el panel de empresa con datos de ejemplo. ¿Tu
          actividad no aparece? Elige «Otro» y escribe tu categoría.
        </p>
      </div>
      <div className="sectors" role="group" aria-label="Tipo de negocio">
        {examples.map((item, i) => (
          <button
            key={item.sector}
            aria-pressed={i === sector}
            onClick={() => setSector(i)}
          >
            {item.sector}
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
        Simulación sin registro. Al reiniciar, cambiar de sector o salir de la
        página se borran los cambios.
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
      <div className="tourSteps" role="group" aria-label="Pasos de la demo">
        {steps.map(([name], i) => (
          <button
            key={name}
            aria-label={name}
            aria-current={step === i ? "step" : undefined}
            onClick={() => go(i)}
          >
            <b>{i + 1}</b>
            <span>{name}</span>
          </button>
        ))}
      </div>
      <div className="tourBody">
        <div className="tourEditor">
          <div aria-live="polite">
            <span className="kicker">
              Paso {step + 1} de 5 · {steps[step][0]}
            </span>
            <h3>{steps[step][1]}</h3>
            <p>
              {custom && step === 0
                ? "Al registrarte, elige «Otro» y escribe tu actividad. Tus clientes la verán en la página de reservas y podrás editarla desde tu perfil."
                : steps[step][2]}
            </p>
          </div>
          <div className="tourFields" key={step}>
            {step === 0 && (
              <>
                {custom ? (
                  <>
                    <label>
                      Actividad
                      <input
                        type="text"
                        maxLength={90}
                        placeholder="Ej. Fisioterapia"
                        value={activity}
                        onChange={(e) => setActivity(e.target.value)}
                      />
                    </label>
                    <label>
                      Servicio
                      <input
                        type="text"
                        maxLength={90}
                        placeholder="Ej. Consulta inicial"
                        value={service}
                        onChange={(e) => setService(e.target.value)}
                      />
                    </label>
                  </>
                ) : (
                  <Choice
                    label="Servicio"
                    value={service}
                    options={business.services}
                    change={setService}
                  />
                )}
                <Choice
                  label="Duración"
                  value={duration}
                  options={[30, 45, 50, 55, 60].map((n) => n + " min")}
                  change={setDuration}
                />
                <Choice
                  label="Plazas por turno"
                  value={capacity}
                  options={["1", "4", "8", "12", "16"]}
                  change={setCapacity}
                />
              </>
            )}
            {step === 1 && (
              <>
                <Choice
                  label="Forma de cobro"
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
                    label="Precio por persona"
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
                  label="Día"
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
                  label="Hora de inicio"
                  value={time}
                  options={["09:00", "10:30", "12:00", "17:00", "19:00"]}
                  change={setTime}
                />
                <Choice
                  label="Publicar durante"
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
                  label="Antelación para reservar"
                  value={lead}
                  options={["0 h", "1 h", "2 h", "12 h", "24 h"]}
                  change={setLead}
                />
                <Choice
                  label="Aviso para cancelar"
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
                  Revisar cada solicitud antes de confirmar
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={remind}
                    onChange={(e) => setRemind(e.target.checked)}
                  />
                  Enviar al cliente un recordatorio por correo en las 24 horas
                  previas
                </label>
                <p>
                  También puedes limitar las reservas por cliente, definir
                  condiciones y exigir revisión tras varias ausencias.
                </p>
              </>
            )}
            {last && (
              <>
                <strong>Ana Ruiz · {status}</strong>
                {status === "Pendiente" && (
                  <>
                    <p>La solicitud aún no ocupa plaza.</p>
                    <button onClick={() => setStatus("Confirmada")}>
                      Aprobar
                    </button>
                    <button onClick={() => setStatus("Rechazada")}>
                      Rechazar
                    </button>
                  </>
                )}
                {occupied && payment !== "Gratis" && (
                  <button onClick={() => setPaid(!paid)}>
                    {paid ? "Retirar validación" : "Validar cobro o saldo"}
                  </button>
                )}
                {status === "Confirmada" && (
                  <>
                    <button onClick={() => setStatus("Cancelada")}>
                      Cancelar reserva
                    </button>
                    <p>Simula el día de la cita</p>
                    <button onClick={() => setStatus("Asistió")}>
                      Asistió
                    </button>
                    <button onClick={() => setStatus("Ausencia")}>
                      No se presentó
                    </button>
                  </>
                )}
                <button onClick={() => setBlocked(!blocked)}>
                  {blocked ? "Desbloquear cliente" : "Bloquear nuevas reservas"}
                </button>
                <button onClick={() => restartBooking()}>
                  Repetir ejemplo
                </button>
              </>
            )}
          </div>
          <div className="tourActions">
            {step > 0 && <button onClick={() => go(step - 1)}>Atrás</button>}
            {last ? (
              <a className="solid" href={signup}>
                Registrar mi negocio <East />
              </a>
            ) : (
              <button className="solid" onClick={() => go(step + 1)}>
                Siguiente <East />
              </button>
            )}
          </div>
        </div>
        <aside className="tourSummary" aria-label="Resumen de la agenda">
          <span className="kicker">
            <Calendar /> {business.name}
          </span>
          {custom && <p>{activity.trim() || "Tu actividad"}</p>}
          <h3>{service.trim() || "Tu servicio"}</h3>
          <p>
            {day} · {time} · {duration}
          </p>
          <dl aria-live="polite">
            <dt>Plazas ocupadas</dt>
            <dd>
              {last && occupied ? 1 : 0} / {capacity}
            </dd>
            <dt>Cobro</dt>
            <dd>
              {priced && price + " · "}
              {payment}
            </dd>
            <dt>Agenda</dt>
            <dd>{repeat}</dd>
            <dt>Confirmación</dt>
            <dd>{manual ? "Manual" : "Automática"}</dd>
            <dt>Recordatorio al cliente</dt>
            <dd>{remind ? "Activado" : "Desactivado"}</dd>
            {last && (
              <>
                <dt>Ana Ruiz</dt>
                <dd>{status}</dd>
                {occupied && payment !== "Gratis" && (
                  <>
                    <dt>Pago o saldo</dt>
                    <dd>{paid ? "Validado" : "Sin validar"}</dd>
                  </>
                )}
              </>
            )}
          </dl>
          <button onClick={reset}>
            <Reset /> Reiniciar demo
          </button>
        </aside>
      </div>
    </div>
  );
}
