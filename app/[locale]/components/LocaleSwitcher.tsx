"use client";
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
    <LanguageSelector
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
  );
}
