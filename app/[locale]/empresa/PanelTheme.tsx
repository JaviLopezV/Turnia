"use client";

import { useState } from "react";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";

export default function PanelTheme({
  initialDark,
  locale,
}: {
  initialDark: boolean;
  locale: string;
}) {
  const [dark, setDark] = useState(initialDark);
  const label =
    locale === "en"
      ? "Dark mode"
      : locale === "ca"
        ? "Mode fosc"
        : "Modo oscuro";
  return (
    <button
      type="button"
      className="panelTheme"
      aria-label={label}
      title={label}
      aria-pressed={dark}
      onClick={() => {
        const theme = dark ? "light" : "dark";
        document.documentElement.dataset.panelTheme = theme;
        document.cookie = `panel-theme=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
        setDark(!dark);
      }}
    >
      {dark ? <LightModeOutlined /> : <DarkModeOutlined />}
    </button>
  );
}
