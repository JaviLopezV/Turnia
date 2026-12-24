"use client";

import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";
import { useTranslations } from "next-intl";
import { useId, useState, type ComponentProps, type ReactNode } from "react";

type Props = Omit<ComponentProps<"input">, "id" | "type"> & {
  label: string;
  hint?: ReactNode;
};

export default function AgendaPasswordField({ label, hint, ...input }: Props) {
  const id = useId();
  const t = useTranslations("common");
  const [visible, setVisible] = useState(false);

  return (
    <div className="agendaPassword">
      <label htmlFor={id}>{label}</label>
      <div className="agendaPasswordControl">
        <input
          {...input}
          id={id}
          type={visible ? "text" : "password"}
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={hint ? id + "-hint" : undefined}
        />
        <button
          type="button"
          className="light"
          aria-label={t(visible ? "hidePassword" : "showPassword")}
          aria-controls={id}
          disabled={input.disabled}
          onClick={() => setVisible((previous) => !previous)}
        >
          {visible ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
        </button>
      </div>
      {hint && <small id={id + "-hint"}>{hint}</small>}
    </div>
  );
}
