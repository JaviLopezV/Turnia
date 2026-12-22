import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import { platform } from "./platform";

export const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://bookmyhour.vercel.app").origin;

const copy = {
  es: {
    home: ["Agenda online y reservas para negocios", "Organiza tus citas y clases, define horarios y plazas y comparte un enlace para que tus clientes reserven online."],
    help: ["Ayuda con la agenda y las reservas", "Aprende a configurar tu agenda, gestionar citas y recuperar el acceso a tu cuenta de BookMyHour."],
  },
  en: {
    home: ["Online scheduling and booking for businesses", "Manage appointments and classes, set availability and capacity, and share a link so your customers can book online."],
    help: ["Scheduling and booking help", "Learn how to set up your calendar, manage appointments and recover access to your BookMyHour account."],
  },
  ca: {
    home: ["Agenda en línia i reserves per a negocis", "Organitza les cites i les classes, defineix horaris i places i comparteix un enllaç perquè els clients reservin en línia."],
    help: ["Ajuda amb l’agenda i les reserves", "Aprèn a configurar l’agenda, gestionar cites i recuperar l’accés al compte de BookMyHour."],
  },
};

export function publicMetadata(page: "home" | "help") {
  return async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
    const {locale} = await params;
    const lang = routing.locales.find(l => l === locale) ?? routing.defaultLocale;
    const [heading, description] = copy[lang][page];
    const title = heading + " | " + platform.name;
    const languages = pageUrls(page === "home" ? "" : "/ayuda");
    const url = languages[lang];
    return {
      title, description,
      robots: { index: true, follow: true },
      alternates: { canonical: url, languages },
      openGraph: { type: "website", siteName: platform.name, title, description, url, images: [origin + "/og.png"] },
    };
  };
}

export function pageUrls(path: string): Record<string,string> {
  return Object.fromEntries(routing.locales.map(l => [l, origin + "/" + l + path]));
}
