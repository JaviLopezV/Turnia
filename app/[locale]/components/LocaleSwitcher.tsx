"use client";
import { AppearanceButton } from "@/app/appearance";
import { useTransition } from "react";
import { LanguageSelector } from "@jlopvil/mui-kit";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
const languageNames = { es: "Español", en: "English", ca: "Català" };
export default function LocaleSwitcher() {
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale() as (typeof routing.locales)[number];
  const t = useTranslations("common");
  const [isPending, startTransition] = useTransition();
  return (
    <div className="appearanceTools">
      <AppearanceButton locale={locale} />
      <LanguageSelector
        className="turniaLocale"
        sx={{
          "&&&": {
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "max-content",
            minHeight: 40,
            padding: "0 14px",
            border: "1px solid var(--turnia-line)",
            borderRadius: "999px",
            backgroundColor: "var(--paper)",
            color: "var(--ink-accent)",
            fontSize: "0.875rem",
            fontWeight: 650,
            letterSpacing: "0.025em",
            lineHeight: 1,
            whiteSpace: "nowrap",
            "&:hover, &[aria-expanded=true]": {
              backgroundColor: "var(--turnia-soft)",
              borderColor: "#b9b3ed",
            },
            "&:focus-visible": {
              outline: "2px solid #6352c6",
              outlineOffset: 3,
            },
            "& .MuiButton-endIcon": { transition: "transform 160ms ease" },
            "&[aria-expanded=true] .MuiButton-endIcon": {
              transform: "rotate(180deg)",
            },
            "@media (prefers-reduced-motion: reduce)": {
              "& .MuiButton-endIcon": { transition: "none" },
            },
          },
        }}
        value={locale}
        label={t("language")}
        disabled={isPending}
        options={routing.locales.map((value) => ({
          value,
          label: languageNames[value],
        }))}
        onChange={(nextLocale) =>
          startTransition(() => {
            router.replace(
              `${pathname}${window.location.search}${window.location.hash}`,
              { locale: nextLocale, scroll: false },
            );
          })
        }
      />
    </div>
  );
}
