import type { ReactNode } from "react";
import { useLocale } from "next-intl";
import { agendaText } from "@/app/lib/agenda-language";

export type ServiceOption = { id: string; label: string };

export default function SlotFields({
  services,
  children,
}: {
  services: ServiceOption[];
  children: ReactNode;
}) {
  const t = agendaText(useLocale());
  return (
    <>
      <label>
        {t("Servicio")}
        <select name="id" required>
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.label}
            </option>
          ))}
        </select>
      </label>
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
          "Se repite el mismo día y a la misma hora cada semana. Una agenda admite un servicio a la vez. Si un turno ya ha pasado o se solapa, no se publica la serie.",
        )}
      </small>
    </>
  );
}
