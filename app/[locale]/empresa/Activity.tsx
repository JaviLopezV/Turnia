"use client";
import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";

import { useState } from "react";
import { sectors } from "@/app/lib/sectors";

export default function Activity({ current }: { current?: string }) {
  const locale = useLocale();
  const t = agendaText(locale);

  const initial = current
    ? (sectors.find((sector) => sector === current) ?? "Otro")
    : sectors[0];
  const [custom, setCustom] = useState(initial === "Otro");

  return (
    <>
      <label>
        {t("Actividad")}
        <select
          name="sector"
          defaultValue={initial}
          onChange={(event) => setCustom(event.target.value === "Otro")}
        >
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
          disabled={!custom}
          required={custom}
          minLength={2}
          maxLength={90}
          defaultValue={
            current === "Otro" ? "" : initial === "Otro" ? current : ""
          }
          placeholder={t("Ej. Centro de fisioterapia")}
        />
      </label>
    </>
  );
}
