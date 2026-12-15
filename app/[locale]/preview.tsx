"use client";
import { useState } from "react";
import Calendar from "@mui/icons-material/CalendarMonthOutlined";
import Person from "@mui/icons-material/PersonOutlineRounded";
import Reset from "@mui/icons-material/RestartAltRounded";
import East from "@mui/icons-material/EastRounded";
import Check from "@mui/icons-material/CheckRounded";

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
];
const days = ["Lun", "Mar", "Mié", "Jue", "Vie"];
const hours = ["09:00", "10:30", "12:00", "17:00"];
const occupied = [2, 0, 1, 3, 2, 1, 0, 3, 0, 2, 3, 1, 0, 2, 1, 0, 2, 1, 3, 0];
const initial = { day: 1, hour: 1 };

export default function Preview() {
  const [sector, setSector] = useState(0);
  return (
    <section id="como-funciona" className="demo">
      <div className="demoHead">
        <div>
          <span className="kicker">Cómo funciona · Demo interactiva</span>
          <h2>Una reserva, dos vistas.</h2>
        </div>
        <p>
          Configura un servicio y prueba a reservar. Verás cómo cambia la agenda
          del negocio al instante.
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
      <Simulator key={sector} business={examples[sector]} />
      <small className="disclaimer">
        Simulación sin registro. Los cambios se pierden al cambiar de sector o
        salir de la página. En una reserva real se verifica el correo y el
        centro puede pedir aprobación.
      </small>
    </section>
  );
}

function Simulator({ business }: { business: (typeof examples)[number] }) {
  const [service, setService] = useState(business.services[0]);
  const [minutes, setMinutes] = useState(business.minutes);
  const [capacity, setCapacity] = useState(business.capacity);
  const [selection, pick] = useState(initial);
  const [booked, setBooked] = useState<number[]>([]);
  const { day, hour } = selection;
  const index = hour * days.length + day;
  const confirmed = booked.includes(index);
  const count = (i: number) =>
    Math.round((occupied[i] * capacity) / 3) + Number(booked.includes(i));
  const durationChoices = [30, 45, 50, 55, 60];
  const capacityChoices = [1, 4, 8, 12, 16];
  function reset() {
    setService(business.services[0]);
    setMinutes(business.minutes);
    setCapacity(business.capacity);
    setBooked([]);
    pick(initial);
  }
  const date = days[day] + " " + (day + 14) + " · " + hours[hour];
  return (
    <div className="simulator">
      <div className="setup">
        <label>
          Servicio
          <select
            value={service}
            onChange={(e) => {
              setService(e.target.value);
              setBooked([]);
            }}
          >
            {business.services.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Duración
          <select
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
          >
            {durationChoices.map((d) => (
              <option value={d} key={d}>
                {d} min
              </option>
            ))}
          </select>
        </label>
        <label>
          Plazas
          <select
            value={capacity}
            onChange={(e) => {
              setCapacity(Number(e.target.value));
              setBooked([]);
            }}
          >
            {capacityChoices.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <button onClick={reset}>
          <Reset />
          Reiniciar
        </button>
      </div>
      <div className="views">
        <div className="clientSide">
          <div className="viewTitle">
            <Person />
            Vista del cliente
          </div>
          <h3>{service}</h3>
          <p>
            {business.name} · {minutes} min
          </p>
          <div
            className="dayChoices"
            role="group"
            aria-label="Día de diciembre"
          >
            {days.map((d, i) => (
              <button
                key={d}
                aria-pressed={day === i}
                onClick={() => {
                  const first = hours.findIndex(
                    (_, h) => count(h * 5 + i) < capacity,
                  );
                  pick({
                    day: i,
                    hour:
                      count(hour * 5 + i) < capacity || first === -1
                        ? hour
                        : first,
                  });
                }}
              >
                {d}
                <b>{14 + i}</b>
              </button>
            ))}
          </div>
          <div className="hourChoices" role="group" aria-label="Hora">
            {hours.map((h, i) => {
              const n = i * 5 + day;
              return (
                <button
                  key={h}
                  disabled={count(n) >= capacity && !booked.includes(n)}
                  aria-pressed={hour === i}
                  onClick={() => pick({ day, hour: i })}
                >
                  {h}
                  {booked.includes(n) ? " ✓" : ""}
                </button>
              );
            })}
          </div>
          <div className="result" role="status">
            {confirmed ? (
              <>
                <Check /> Reserva simulada · {date}
              </>
            ) : count(index) === capacity ? (
              "Turno completo"
            ) : capacity - count(index) === 1 ? (
              "Queda 1 plaza"
            ) : (
              `Quedan ${capacity - count(index)} plazas`
            )}
          </div>
          <button
            className="solid"
            disabled={!confirmed && count(index) >= capacity}
            onClick={() =>
              setBooked(
                confirmed
                  ? booked.filter((i) => i !== index)
                  : [...booked, index],
              )
            }
          >
            {confirmed ? "Cancelar reserva" : "Confirmar reserva"}{" "}
            {!confirmed && <East />}
          </button>
          {confirmed && (
            <a href="#calendario-demo" className="jumpCalendar">
              Ver mi reserva en la agenda ↓
            </a>
          )}
        </div>
        <div className="businessSide" id="calendario-demo">
          <div className="viewTitle">
            <Calendar />
            Vista del negocio
          </div>
          <div className="weekTitle">
            <h3>14 – 18 dic.</h3>
            <span>{business.name}</span>
          </div>
          <div className="weekGrid" aria-label="Calendario semanal">
            <span />
            {days.map((d, i) => (
              <strong key={d} className={day === i ? "today" : ""}>
                {d} {14 + i}
              </strong>
            ))}
            {hours.map((h, y) => (
              <div className="weekRow" key={h}>
                <time>{h}</time>
                {days.map((d, x) => {
                  const i = y * 5 + x;
                  const added = booked.includes(i);
                  const taken = count(i);
                  return (
                    <button
                      key={d}
                      className={
                        added ? "added" : taken === capacity ? "full" : ""
                      }
                      aria-pressed={index === i}
                      aria-label={`${d} ${14 + x}, ${h}, ${taken} de ${capacity} ${capacity === 1 ? "plaza ocupada" : "plazas ocupadas"}${added ? ", reserva simulada" : ""}`}
                      onClick={() => pick({ day: x, hour: y })}
                    >
                      {added && <Check />}
                      <span>
                        {taken}/{capacity}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="legend">
            <span>Ocupadas / total</span>
            <span>Completo</span>
            <span>Tu reserva</span>
          </div>
        </div>
      </div>
    </div>
  );
}
