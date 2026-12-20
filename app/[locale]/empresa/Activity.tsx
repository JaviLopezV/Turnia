"use client";
import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";

import { useState } from "react";
import { sectors, validActivity } from "@/app/lib/sectors";

export default function Activity({ current }: { current?: string }) {
  const locale = useLocale();
  const t = agendaText(locale);

  const initial = current
    ? (sectors.find((sector) => sector === current) ?? "Otro")
    : "";
  const [custom, setCustom] = useState(initial === "Otro");

  return (
    <>
      <label>
        {t("Actividad")}
        <select
          name="sector"
          required
          defaultValue={initial}
          onChange={(event) => setCustom(event.target.value === "Otro")}
        >
          <option value="" disabled>
            {t("Elige una actividad no sanitaria")}
          </option>
          {sectors.map((sector) => (
            <option key={sector} value={sector}>
              {t(sector)}
            </option>
          ))}
        </select>
      </label>
      <label hidden={!custom} style={custom ? undefined : { display: "none" }}>
        {t("Actividad visible en tu página de reservas")}
        <input
          name="customSector"
          onChange={(event) => {
            const input = event.currentTarget;
            input.setCustomValidity(
              !input.value || validActivity(input.value)
                ? ""
                : t("Escribe una actividad no sanitaria concreta."),
            );
          }}
          disabled={!custom}
          required={custom}
          minLength={2}
          maxLength={90}
          defaultValue={
            current === "Otro" ? "" : initial === "Otro" ? current : ""
          }
          placeholder={t("Ej. Estudio de cerámica")}
        />
      </label>
    </>
  );
}
