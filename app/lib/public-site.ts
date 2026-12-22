import { routing } from "@/i18n/routing";

const site = process.env.NEXT_PUBLIC_SITE_URL;
export const origin = site && URL.canParse(site) && /^https?:\/\//i.test(site)
  ? new URL(site).origin
  : undefined;

export const homepages = origin
  ? Object.fromEntries(routing.locales.map(locale => [locale, origin + "/" + locale]))
  : {};
