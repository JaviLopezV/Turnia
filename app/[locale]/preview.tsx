"use client";

import { useRef, useState } from "react";
import { useLocale } from "next-intl";
import Link from "next/link";
import Book from "@mui/icons-material/EventAvailableOutlined";
import Calendar from "@mui/icons-material/CalendarMonthOutlined";
import Guide from "@mui/icons-material/HelpOutlineRounded";
import Restart from "@mui/icons-material/RestartAltRounded";
import People from "@mui/icons-material/PeopleOutlineRounded";
import Clock from "@mui/icons-material/AccessTimeRounded";
import "./components/dashboard-stats.css";
import BusinessCover from "./components/BusinessCover";
import Store from "@mui/icons-material/StorefrontOutlined";
import Person from "@mui/icons-material/PhoneIphoneOutlined";
import Pilates from "@mui/icons-material/SelfImprovementOutlined";
import Salon from "@mui/icons-material/ContentCutRounded";
import Training from "@mui/icons-material/FitnessCenterRounded";
import Academy from "@mui/icons-material/SchoolOutlined";
import Gym from "@mui/icons-material/SportsGymnasticsRounded";
import Yoga from "@mui/icons-material/SpaOutlined";
import { agendaText } from "@/app/lib/agenda-language";
import {
  changeDemoBooking,
  demoAvailability,
  demoClients,
  demoBusinesses,
  demoSchedule,
  extraSlot,
  type DemoAction,
  type DemoBooking,
  type DemoBusiness,
} from "@/app/lib/booking-demo";
import { SlotTime } from "./empresa/SlotFields";
import SetupPreview from "./SetupPreview";
import styles from "./preview.module.css";

const icons = [Pilates, Salon, Training, Academy, Yoga, Gym, Store];

export default function Preview({
  signup,
  logged,
}: {
  signup: string;
  logged: boolean;
}) {
  const t = agendaText(useLocale());
  const [sector, setSector] = useState(0);
  const [restart, setRestart] = useState(0);

  return (
    <section
      id="como-funciona"
      className={`demo ${styles.demo}`}
      aria-labelledby="demo-title"
    >
      <div className={styles.intro}>
        <span className="kicker">{t("Demo interactiva")}</span>
        <h2 id="demo-title">{t("Así se llena tu agenda desde un enlace")}</h2>
        <p>
          {t(
            "Elige un negocio. Puedes publicar un turno como negocio o reservar como cliente y ver la cita en la misma agenda.",
          )}
        </p>
      </div>
      <div
        className={styles.sectors}
        role="group"
        aria-label={t("Tipo de negocio")}
      >
        {demoBusinesses.map((business, i) => {
          const Icon = icons[i];
          return (
            <button
              type="button"
              key={business.sector}
              aria-pressed={i === sector}
              onClick={() => setSector(i)}
            >
              <Icon aria-hidden="true" />
              {t(business.sector)}
            </button>
          );
        })}
      </div>
      <Experience
        key={sector + "-" + restart}
        business={demoBusinesses[sector]}
        signup={signup}
        logged={logged}
        reset={() => setRestart((value) => value + 1)}
      />
    </section>
  );
}

function Experience({
  business,
  signup,
  logged,
  reset,
}: {
  business: DemoBusiness;
  signup: string;
  logged: boolean;
  reset: () => void;
}) {
  const locale = useLocale();
  const t = agendaText(locale);
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const confirmation = useRef<HTMLButtonElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"customer" | "business">("customer");
  const [booking, setBooking] = useState<DemoBooking | null>(null);
  const [publishedTime, publish] = useState("");
  const [selection, setSelection] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [setupKey, setSetupKey] = useState(0);
  const [guided, setGuided] = useState(false);
  const [visited, setVisited] = useState(false);
  const confirmed = booking?.status === "confirmed";
  const schedule = publishedTime ? [...demoSchedule, extraSlot] : demoSchedule;
  const slots = schedule.map((slot, index) => ({
    ...slot,
    time: slot.id === extraSlot.id ? publishedTime : business.times[index],
    free: demoAvailability(business.capacity, slot, booking),
  }));
  const available = slots.reduce((sum, slot) => sum + slot.free, 0);
  const selectedSlot = slots.find(({ id }) => id === selection);
  const bookedSlot = slots.find(({ id }) => id === booking?.slotId);
  const [customName, setCustomName] = useState("");
  const [customService, setCustomService] = useState("");
  const custom = business.sector === "Otro";
  const name = customName.trim() || t(business.name);
  const serviceName = (index: number) =>
    customService.trim() || t(business.services[index]);

  const openBusiness = (moveFocus = false) => {
    setMode("business");
    if (confirmed) setVisited(true);
    if (moveFocus) feedback.current?.focus();
  };
  function act(action: DemoAction) {
    setBooking((current) =>
      changeDemoBooking(business.capacity, current, action, !!publishedTime),
    );
    setSelection("");
    if (action.type === "book") setVisited(false);
    requestAnimationFrame(() => feedback.current?.focus());
  }

  return (
    <>
      {custom && (
        <div className="tourFields">
          <label>
            {t("Nombre del negocio")}
            <input
              type="text"
              maxLength={90}
              placeholder={t("Ej. Estudio de cerámica")}
              value={customName}
              onChange={(event) => setCustomName(event.target.value)}
            />
          </label>
          <label>
            {t("Servicio")}
            <input
              type="text"
              maxLength={90}
              placeholder={t("Ej. Taller de torno")}
              value={customService}
              onChange={(event) => setCustomService(event.target.value)}
            />
          </label>
        </div>
      )}
      <div className={styles.workspace}>
        <div className={styles.toolbar}>
          <div
            className={styles.modes}
            role="group"
            aria-label={t("Perspectiva de la demo")}
          >
            <button
              type="button"
              aria-pressed={mode === "customer"}
              onClick={() => setMode("customer")}
            >
              <Person aria-hidden="true" /> {t("Soy un cliente")}
            </button>
            <button
              type="button"
              aria-pressed={mode === "business"}
              onClick={() => openBusiness()}
            >
              <Store aria-hidden="true" /> {t("Soy un negocio")}
            </button>
          </div>
          <div className={styles.controls}>
            <button
              type="button"
              aria-pressed={guided}
              onClick={() => setGuided(!guided)}
            >
              <Guide aria-hidden="true" /> {t("Visita guiada")}
            </button>
            <button type="button" onClick={reset}>
              <Restart aria-hidden="true" /> {t("Reiniciar demo")}
            </button>
          </div>
        </div>

        {guided && (
          <p className={styles.guide} role="status">
            {t(
              booking?.status === "cancelled"
                ? "4 de 4 · Cuando tengas tu agenda, comparte el enlace por WhatsApp o desde tu web."
                : visited && confirmed
                  ? "3 de 4 · Cancela la reserva y comprueba que la plaza vuelve a estar disponible."
                  : confirmed
                    ? "2 de 4 · Abre la vista del negocio para ver la reserva que acabas de hacer."
                    : "1 de 4 · En la vista de cliente, elige un horario disponible y confirma.",
            )}
          </p>
        )}

        <div className={styles.panel}>
          {mode === "customer" ? (
            <BusinessCover>
              <h3>{name}</h3>
              <p>
                {t("Página de reservas")} · {t("Datos ficticios")}
              </p>
            </BusinessCover>
          ) : (
            <>
              <div className={styles.businessHeading}>
                <h3>{name}</h3>
                <p>
                  {t("Agenda del negocio")} · {t("Datos ficticios")}
                </p>
              </div>
              <dl className="dashboardStats">
                <div>
                  <dt>
                    <Calendar />
                    {t("Próximos turnos")}
                  </dt>
                  <dd>{slots.length}</dd>
                </div>
                <div>
                  <dt>
                    <Book />
                    {t("Reservas confirmadas")}
                  </dt>
                  <dd>{slots.length * business.capacity - available}</dd>
                </div>
                <div>
                  <dt>
                    <People />
                    {t("Plazas libres")}
                  </dt>
                  <dd>{available}</dd>
                </div>
              </dl>
            </>
          )}

          <div className={styles.agenda}>
            <div>
              <ul className={styles.slots}>
                {slots.map((slot) => {
                  const clients = demoClients(business.capacity, slot);
                  const { free } = slot;
                  const added = booking?.slotId === slot.id;
                  return (
                    <li
                      key={slot.id}
                      data-selected={
                        selection === slot.id || (added && confirmed)
                      }
                    >
                      <div className={styles.slotTime}>
                        <strong>{slot.time}</strong>
                        <small>{relative.format(slot.day, "day")}</small>
                      </div>
                      <div className={styles.slotInfo}>
                        <strong>{serviceName(slot.service)}</strong>
                        <small>
                          {business.minutes} min ·{" "}
                          {free === 0
                            ? t("Completo")
                            : `${free} ${t(free === 1 ? "plaza libre" : "plazas libres")}`}
                        </small>
                        {mode === "business" && (
                          <>
                            {clients.length > 0 && (
                              <small>
                                {clients.join(", ")} · {t("Confirmada")}
                              </small>
                            )}
                            {added && (
                              <small>
                                Dani T. ·{" "}
                                {t(confirmed ? "Confirmada" : "Cancelada")}
                              </small>
                            )}
                          </>
                        )}
                      </div>
                      {mode === "business" && (
                        <span className={styles.capacity}>
                          {business.capacity - free} / {business.capacity}
                          <progress
                            max={business.capacity}
                            value={business.capacity - free}
                            aria-label={t("Plazas ocupadas")}
                          />
                        </span>
                      )}
                      {mode === "customer" && (
                        <button
                          type="button"
                          aria-pressed={selection === slot.id}
                          aria-label={`${t("Elegir")} ${serviceName(slot.service)}, ${relative.format(slot.day, "day")}, ${slot.time}`}
                          disabled={!free || confirmed}
                          onClick={() => {
                            setSelection(slot.id);
                            requestAnimationFrame(() =>
                              confirmation.current?.focus(),
                            );
                          }}
                        >
                          {t("Elegir")}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className={styles.story}>
              {mode === "business" && (
                <>
                  <h4>
                    <Book />
                    {t("Actividad reciente")}
                  </h4>
                  {!booking && !publishedTime && (
                    <p>
                      Alex R. · {serviceName(0)} · {business.times[0]} ·{" "}
                      {t("Confirmada")}
                    </p>
                  )}
                  {!publishedTime && !confirmed && (
                    <form
                      className={styles.publish}
                      onSubmit={(event) => {
                        event.preventDefault();
                        publish(
                          String(new FormData(event.currentTarget).get("time")),
                        );
                        setSelection("");
                      }}
                    >
                      <h4>
                        <Calendar />
                        {t("Crear turno")}
                      </h4>
                      <strong>
                        {serviceName(0)} ·{" "}
                        {relative.format(extraSlot.day, "day")}
                      </strong>
                      <SlotTime initial="10:30" />
                      <button type="submit" className="solid">
                        {t("Publicar un turno")}
                      </button>
                    </form>
                  )}
                  {publishedTime && !confirmed && (
                    <p role="status">
                      {t("Turno publicado")} ·{" "}
                      {relative.format(extraSlot.day, "day")} · {publishedTime}
                    </p>
                  )}
                </>
              )}
              {!booking && !selectedSlot && mode === "customer" && (
                <>
                  <h4>
                    <Clock />
                    {t("Elige una hora")}
                  </h4>
                  <p>
                    {t(
                      "En la demo, Dani ya ha verificado su correo. Elige un turno para reservar en su nombre.",
                    )}
                  </p>
                </>
              )}
              {mode === "customer" && selectedSlot && !confirmed && (
                <div className={styles.confirmation}>
                  <strong>
                    {serviceName(selectedSlot.service)} ·{" "}
                    {relative.format(selectedSlot.day, "day")} ·{" "}
                    {selectedSlot.time}
                  </strong>
                  <button
                    ref={confirmation}
                    className="solid"
                    type="button"
                    onClick={() =>
                      act({ type: "book", slotId: selectedSlot.id })
                    }
                  >
                    {t("Simular reserva")}
                  </button>
                </div>
              )}

              <div ref={feedback} tabIndex={-1} aria-live="polite">
                {bookedSlot && (!selectedSlot || mode === "business") && (
                  <div className={styles.receipt} data-cancelled={!confirmed}>
                    <Book aria-hidden="true" />
                    <div>
                      <strong>
                        {t(
                          confirmed
                            ? mode === "customer"
                              ? "Reserva de prueba confirmada"
                              : "¡Nueva reserva recibida!"
                            : "Reserva cancelada. Plaza liberada.",
                        )}
                      </strong>
                      <p>
                        Dani T. · {serviceName(bookedSlot.service)} ·{" "}
                        {relative.format(bookedSlot.day, "day")} ·{" "}
                        {bookedSlot.time}
                      </p>
                      {confirmed && mode === "business" && (
                        <p>
                          {t(
                            "Dani ha reservado desde tu enlace mientras atendías a otro cliente.",
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {confirmed && (
                <div className={styles.next}>
                  {mode === "customer" && (
                    <button
                      className="solid"
                      type="button"
                      onClick={() => openBusiness(true)}
                    >
                      {t("Ver en el negocio")}
                    </button>
                  )}
                  <button type="button" onClick={() => act({ type: "cancel" })}>
                    {t("Cancelar reserva")}
                  </button>
                </div>
              )}
              {mode === "business" && !confirmed && (
                <button
                  className="solid"
                  type="button"
                  onClick={() => {
                    setMode("customer");
                    if (publishedTime) {
                      setSelection(extraSlot.id);
                      requestAnimationFrame(() =>
                        confirmation.current?.focus(),
                      );
                    }
                  }}
                >
                  {t("Reservar como cliente")}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className={styles.cta}>
        <div>
          <h3>{t("Ahora imagina esto con tu propio negocio.")}</h3>
          <p>
            {t(
              "Publica tus horarios y comparte tu enlace por WhatsApp, correo o desde tu web.",
            )}
          </p>
        </div>
        <Link className="solid" href={signup}>
          {t(logged ? "Ir a mi agenda" : "Crear mi agenda")} ↗
        </Link>
      </div>
      <p className="disclaimer">
        {t(
          "Demo sin registro, correos ni pagos. Los cambios se borran al reiniciar, cambiar de sector o salir.",
        )}
      </p>
      <details
        className={styles.setup}
        onToggle={(event) => setExpanded(event.currentTarget.open)}
      >
        <summary>{t("Explorar cómo se configura una agenda")}</summary>
        {expanded && (
          <SetupPreview
            key={setupKey}
            business={
              custom
                ? {
                    ...business,
                    name,
                    services: [serviceName(0), serviceName(1)],
                  }
                : business
            }
            signup={signup}
            logged={logged}
            reset={() => setSetupKey((value) => value + 1)}
          />
        )}
      </details>
    </>
  );
}
