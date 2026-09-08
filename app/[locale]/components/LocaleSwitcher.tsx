"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import { alpha } from "@mui/material/styles";
import LanguageRounded from "@mui/icons-material/LanguageRounded";
import KeyboardArrowDownRounded from "@mui/icons-material/KeyboardArrowDownRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";

const languageNames = { es: "Español", en: "English", ca: "Català" };

export default function LocaleSwitcher() {
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("common");
  const [isPending, startTransition] = useTransition();

  return (
    <Select
      size="small"
      value={locale}
      disabled={isPending}
      inputProps={{ "aria-label": t("language") }}
      IconComponent={KeyboardArrowDownRounded}
      renderValue={(value) => (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <LanguageRounded sx={{ fontSize: 19, color: "text.secondary" }} />
          <Box
            component="span"
            sx={{ fontSize: 13, fontWeight: 700, letterSpacing: ".06em" }}
          >
            {value.toUpperCase()}
          </Box>
        </Box>
      )}
      sx={(theme) => ({
        alignSelf: "center",
        flexShrink: 0,
        borderRadius: "999px",
        bgcolor: alpha(theme.palette.text.primary, 0.035),
        transition: "background-color 160ms ease, box-shadow 160ms ease",
        "& .MuiSelect-select": { py: "11px", pl: 1.75, pr: "34px !important" },
        "& .MuiOutlinedInput-notchedOutline": { borderColor: "transparent" },
        "&:hover": { bgcolor: alpha(theme.palette.primary.main, 0.07) },
        "&:hover .MuiOutlinedInput-notchedOutline": {
          borderColor: "transparent",
        },
        "&.Mui-focused": {
          bgcolor: alpha(theme.palette.primary.main, 0.07),
          boxShadow: `0 0 0 3px ${alpha(theme.palette.primary.main, 0.12)}`,
        },
        "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
          borderWidth: 1,
          borderColor: alpha(theme.palette.primary.main, 0.35),
        },
        "& .MuiSelect-icon": {
          fontSize: 18,
          right: 10,
          color: "text.secondary",
        },
        "@media (prefers-reduced-motion: reduce)": { transition: "none" },
      })}
      MenuProps={{
        anchorOrigin: { vertical: "bottom", horizontal: "right" },
        transformOrigin: { vertical: "top", horizontal: "right" },
        slotProps: {
          paper: {
            elevation: 0,
            sx: {
              mt: 1,
              minWidth: 184,
              border: 1,
              borderColor: "divider",
              borderRadius: "16px",
              boxShadow: "0 12px 40px rgba(15, 23, 42, 0.12)",
            },
          },
          list: { "aria-label": t("language"), sx: { p: 0.75 } },
        },
      }}
      onChange={(event) => {
        const nextLocale = event.target
          .value as (typeof routing.locales)[number];
        startTransition(() => {
          router.replace(
            `${pathname}${window.location.search}${window.location.hash}`,
            { locale: nextLocale, scroll: false },
          );
        });
      }}
    >
      {routing.locales.map((language) => (
        <MenuItem
          key={language}
          value={language}
          lang={language}
          sx={{
            gap: 1.5,
            minHeight: 44,
            mx: 0,
            my: 0.25,
            px: 1.5,
            borderRadius: "10px",
            fontSize: 14,
            fontWeight: locale === language ? 650 : 500,
            "&.Mui-selected": { color: "primary.main" },
          }}
        >
          <Box component="span" sx={{ flex: 1 }}>
            {languageNames[language]}
          </Box>
          <CheckRounded
            sx={{
              fontSize: 18,
              visibility: locale === language ? "visible" : "hidden",
            }}
          />
        </MenuItem>
      ))}
    </Select>
  );
}
