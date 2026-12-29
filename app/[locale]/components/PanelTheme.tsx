"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";

const ThemeContext = createContext({ dark: false, toggle: () => {} });

export function PanelThemeProvider({
  initialDark,
  children,
}: {
  initialDark: boolean;
  children: ReactNode;
}) {
  const [dark, setDark] = useState(initialDark);
  function toggle() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.panelTheme = theme;
    document.cookie = `panel-theme=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setDark(!dark);
  }
  return (
    <ThemeContext.Provider value={{ dark, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export default function PanelTheme({ locale }: { locale: string }) {
  const { dark, toggle } = useContext(ThemeContext);
  const lightLabel =
    locale === "en"
      ? "Light mode"
      : locale === "ca"
        ? "Mode clar"
        : "Modo claro";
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
      title={dark ? lightLabel : label}
      aria-pressed={dark}
      onClick={toggle}
    >
      {dark ? <LightModeOutlined /> : <DarkModeOutlined />}
    </button>
  );
}
