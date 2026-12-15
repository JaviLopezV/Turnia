import { platformMessages } from "@/app/lib/platform";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await requestLocale;
  const safeLocale =
    locale &&
    routing.locales.includes(locale as (typeof routing.locales)[number])
      ? locale
      : routing.defaultLocale;

  return {
    locale: safeLocale,
    messages: await platformMessages(safeLocale),
  };
});
