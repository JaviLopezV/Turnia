"use client";
import { useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { agendaText } from "@/app/lib/agenda-language";

export type ServiceOption = {
  id: string;
  label: string;
  professionals: { id: string; name: string }[];
};

export function SlotTime({ initial }: { initial?: string }) {
  const t = agendaText(useLocale());
  return (
    <label>
      {t("Hora de inicio · hora peninsular española")}
      <input required type="time" name="time" defaultValue={initial} />
    </label>
  );
}

export default function SlotFields({
  services,
  children,
}: {
  services: ServiceOption[];
  children: ReactNode;
}) {
  const t = agendaText(useLocale());
  const [selected, setSelected] = useState(services[0]?.id);
  const professionals =
    services.find((s) => s.id === selected)?.professionals ?? [];
  return (
    <>
      <label>
        {t("Servicio")}
        <select
          name="id"
          required
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
        >
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.label}
            </option>
          ))}
        </select>
      </label>
      {professionals.length > 0 && (
        <label>
          {t("Profesional")}
          <select name="professional" key={selected}>
            <option value="">{t("Sin asignar")}</option>
            {professionals.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {children}
      <div className="pair">
        <label>
          {t("Turnos seguidos")}
          <input
            type="number"
            name="count"
            min={1}
            max={12}
            required
            defaultValue={1}
          />
        </label>
        <label>
          {t("Semanas")}
          <input
            type="number"
            name="weeks"
            min={1}
            max={12}
            required
            defaultValue={1}
          />
        </label>
      </div>
      <small>
        {t(
          professionals.length
            ? "Cada profesional puede atender un turno a la vez. Un turno sin asignar bloquea todo el horario. Si hay conflictos, no se publica la serie."
            : "Elige un horario libre. Si algún turno se solapa o ya ha pasado, no se publica la serie.",
        )}
      </small>
    </>
  );
}
