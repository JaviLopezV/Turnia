"use client";

import { useId, useState, type ComponentProps } from "react";
import { useLocale } from "next-intl";
import { agendaText } from "@/app/lib/agenda-language";

export default function PasswordInput({
  label,
  hint,
  ...input
}: ComponentProps<"input"> & { label: string; hint?: string }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const t = agendaText(useLocale());
  const action = visible ? t("Ocultar") : t("Mostrar");
  return (
    <div className="passwordField">
      <label htmlFor={id}>{label}</label>
      <div>
        <input
          {...input}
          id={id}
          type={visible ? "text" : "password"}
          aria-describedby={hint ? id + "-hint" : undefined}
        />
        <button
          type="button"
          aria-controls={id}
          aria-label={action + " · " + label}
          onClick={() => setVisible(!visible)}
        >
          {action}
        </button>
      </div>
      {hint && <small id={id + "-hint"}>{hint}</small>}
    </div>
  );
}
