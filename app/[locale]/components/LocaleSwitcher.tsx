"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { MenuItem, Select } from "@mui/material";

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
      sx={{ minWidth: 120 }}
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
        <MenuItem key={language} value={language} lang={language}>
          {languageNames[language]}
        </MenuItem>
      ))}
    </Select>
  );
}
