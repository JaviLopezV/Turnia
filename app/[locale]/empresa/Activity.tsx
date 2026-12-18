"use client";

import { useState } from "react";
import { sectors } from "@/app/lib/sectors";

export default function Activity({ current }: { current?: string }) {
  const initial = current
    ? (sectors.find((sector) => sector === current) ?? "Otro")
    : sectors[0];
  const [custom, setCustom] = useState(initial === "Otro");

  return (
    <>
      <label>
        Actividad
        <select
          name="sector"
          defaultValue={initial}
          onChange={(event) => setCustom(event.target.value === "Otro")}
        >
          {sectors.map((sector) => (
            <option key={sector}>{sector}</option>
          ))}
        </select>
      </label>
      <label hidden={!custom} style={custom ? undefined : { display: "none" }}>
        Actividad visible en tu página de reservas
        <input
          name="customSector"
          disabled={!custom}
          required={custom}
          minLength={2}
          maxLength={90}
          defaultValue={
            current === "Otro" ? "" : initial === "Otro" ? current : ""
          }
          placeholder="Ej. Centro de fisioterapia"
        />
      </label>
    </>
  );
}
