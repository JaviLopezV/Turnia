"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { agendaText } from "@/app/lib/agenda-language";
import { rights, templates } from "@/app/lib/team-rights";

export default function Permissions({
  initial = "EMPLOYEE",
  permissions = templates[initial],
}: {
  initial?: keyof typeof templates;
  permissions?: string[];
}) {
  const t = agendaText(useLocale());
  const [role, setRole] = useState(initial);
  const [selected, setSelected] = useState(permissions);
  return (
    <fieldset>
      <legend>{t("Permisos")}</legend>
      <select
        name="role"
        aria-label={t("Rol")}
        value={role}
        onChange={(e) => {
          const next = e.target.value as keyof typeof templates;
          setRole(next);
          setSelected(templates[next]);
        }}
      >
        <option value="EMPLOYEE">{t("Empleado")}</option>
        <option value="MANAGER">{t("Encargado")}</option>
      </select>
      <details>
        <summary>
          {t("Personalizar permisos")} ({selected.length})
        </summary>
        {Object.entries(rights).map(([key, label]) => (
          <label key={key}>
            <input
              type="checkbox"
              name="permissions"
              value={key}
              checked={selected.includes(key)}
              onChange={(e) =>
                setSelected(
                  e.target.checked
                    ? [...selected, key]
                    : selected.filter((v) => v !== key),
                )
              }
            />
            {t(label)}
          </label>
        ))}
      </details>
    </fieldset>
  );
}
