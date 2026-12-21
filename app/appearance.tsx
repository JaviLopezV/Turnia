"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { Menu, MenuItem } from "@mui/material";
import Light from "@mui/icons-material/LightModeOutlined";
import Dark from "@mui/icons-material/DarkModeOutlined";
import System from "@mui/icons-material/BrightnessAutoOutlined";

const icons = { system: System, light: Light, dark: Dark };
type Mode = keyof typeof icons;
const labels = {
  es: {
    title: "Apariencia",
    light: "Claro",
    dark: "Oscuro",
    system: "Sistema",
  },
  en: { title: "Appearance", light: "Light", dark: "Dark", system: "System" },
  ca: { title: "Aparença", light: "Clar", dark: "Fosc", system: "Sistema" },
};
const key = "turnia-theme";
export const Appearance = createContext<{
  mode: Mode;
  choose: (mode: Mode) => void;
}>({
  mode: "system" as Mode,
  choose: () => {},
});
export function useAppearance() {
  const [mode, setMode] = useState<Mode>("system");
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      let value;
      try {
        value = localStorage.getItem(key);
      } catch {
        /* Storage may be disabled. */
      }
      const next = value === "light" || value === "dark" ? value : "system";
      document.documentElement.dataset.theme = next;
      setMode(next);
    }
    function update() {
      setDark(media.matches);
    }
    sync();
    update();
    media.addEventListener("change", update);
    window.addEventListener("storage", sync);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener("storage", sync);
    };
  }, []);
  function choose(next: Mode) {
    document.documentElement.dataset.theme = next;
    setMode(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      /* Keep the in-memory preference. */
    }
  }

  return { mode, choose, isDark: mode === "system" ? dark : mode === "dark" };
}
export function AppearanceButton({ locale }: { locale: keyof typeof labels }) {
  const { mode, choose } = useContext(Appearance);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const t = labels[locale],
    Icon = icons[mode];
  return (
    <>
      <button
        type="button"
        className="themeButton"
        title={t.title + " · " + t[mode]}
        aria-label={t.title + " · " + t[mode]}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        <Icon fontSize="small" />
      </button>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        slotProps={{ list: { "aria-label": t.title } }}
      >
        {(Object.keys(icons) as Mode[]).map((option) => {
          const Glyph = icons[option];
          return (
            <MenuItem
              key={option}
              role="menuitemradio"
              aria-checked={mode === option}
              selected={mode === option}
              sx={{ gap: 1.5, minWidth: 160 }}
              onClick={() => {
                choose(option);
                setAnchor(null);
              }}
            >
              <Glyph fontSize="small" />
              {t[option]}
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
}
