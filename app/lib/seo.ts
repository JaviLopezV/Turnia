import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import { platform } from "./platform";

export const origin = new URL(
  process.env.NEXT_PUBLIC_SITE_URL || "https://bookmyhour.vercel.app",
).origin;

export const calculatorCopy = {
  es: [
    "Calculadora de citas y plazas por jornada",
    "Calcula cuántas citas o clases caben en tu horario. Ajusta la duración, las pausas y el aforo y comparte el resultado gratis, sin registro.",
  ],
  en: [
    "Daily appointment and class capacity calculator",
    "Find out how many appointments or classes fit in your day. Adjust session length, breaks and seats, then share your schedule for free without signing up.",
  ],
  ca: [
    "Calculadora de cites i places per jornada",
    "Calcula quantes cites o classes caben al teu horari. Ajusta la durada, les pauses i l’aforament i comparteix el resultat de franc, sense registre.",
  ],
};
const copy = {
  es: {
    calculator: calculatorCopy.es,
    home: [
      "Agenda online y reservas para negocios",
      "Organiza tus citas y clases, define horarios y plazas y comparte un enlace para que tus clientes reserven online.",
    ],
    help: [
      "Ayuda con la agenda y las reservas",
      "Aprende a configurar tu agenda, gestionar citas y recuperar el acceso a tu cuenta de BookMyHour.",
    ],
  },
  en: {
    calculator: calculatorCopy.en,
    home: [
      "Online scheduling and booking for businesses",
      "Manage appointments and classes, set availability and capacity, and share a link so your customers can book online.",
    ],
    help: [
      "Scheduling and booking help",
      "Learn how to set up your calendar, manage appointments and recover access to your BookMyHour account.",
    ],
  },
  ca: {
    calculator: calculatorCopy.ca,
    home: [
      "Agenda en línia i reserves per a negocis",
      "Organitza les cites i les classes, defineix horaris i places i comparteix un enllaç perquè els clients reservin en línia.",
    ],
    help: [
      "Ajuda amb l’agenda i les reserves",
      "Aprèn a configurar l’agenda, gestionar cites i recuperar l’accés al compte de BookMyHour.",
    ],
  },
};

export function publicMetadata(page: "home" | "help" | "calculator") {
  return async function generateMetadata({
    params,
  }: {
    params: Promise<{ locale: string }>;
  }): Promise<Metadata> {
    const { locale } = await params;
    const lang =
      routing.locales.find((l) => l === locale) ?? routing.defaultLocale;
    const [heading, description] = copy[lang][page];
    return metadataFor(
      lang,
      page === "home" ? "" : page === "calculator" ? "/calculadora" : "/ayuda",
      heading,
      description,
    );
  };
}
export function metadataFor(
  lang: string,
  path: string,
  heading: string,
  description: string,
): Metadata {
  const title = heading + " | " + platform.name;
  const languages = pageUrls(path);
  const url = languages[lang];
  return {
    title,
    description,
    robots: { index: true, follow: true },
    alternates: { canonical: url, languages },
    openGraph: {
      type: "website",
      siteName: platform.name,
      title,
      description,
      url,
      images: [origin + "/og.png"],
    },
  };
}

export function pageUrls(path: string): Record<string, string> {
  return Object.fromEntries(
    routing.locales.map((l) => [l, origin + "/" + l + path]),
  );
}
