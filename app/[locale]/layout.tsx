import { platform, platformMessages } from "@/app/lib/platform";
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
  title: platform.name,
  robots: { index: false, follow: false },
  applicationName: platform.name,
  openGraph: {
    title: platform.name,
    siteName: platform.name,
    images: [
      {
        url: new URL("/og.png", platform.url),
        width: 1200,
        height: 630,
        alt: platform.name,
      },
    ],
  },
  description: "Gestión de citas, clases y reservas",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#121735",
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
  const messages = await platformMessages(locale);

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
