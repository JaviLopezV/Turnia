import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";

import "../globals.css";
import { Providers } from "../providers";
import ThemeRegistry from "../ThemeRegistry";
import MuiProviders from "../MuiProviders"; // ajusta ruta
import IntlProvider from "./IntlProvider";
import CookieBanner from "./components/CookieBanner";
import RegisterSW from "./components/RegisterSW";
import LegalFooter from "./components/LegalFooter";

import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Personal & Pilates",
  description: "Plataforma personal de Pilates",
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    title: "Personal & Pilates",
    description: "Clases y reservas, en equilibrio.",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Personal & Pilates: gestión de clases y reservas de Pilates",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Personal & Pilates",
    description: "Clases y reservas, en equilibrio.",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1220",
  viewportFit: "cover",
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as any)) notFound();
  setRequestLocale(locale);

  // 👇 Cargamos los mensajes del idioma para el provider cliente
  const messages = (await import(`../../messages/${locale}.json`)).default;

  return (
    <Providers>
      <MuiProviders>
        <IntlProvider locale={locale} messages={messages}>
          <RegisterSW />
          {children}
          <LegalFooter />
          <CookieBanner />
        </IntlProvider>
      </MuiProviders>
    </Providers>
  );
}
