import { platform, platformMessages } from "@/app/lib/platform";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";

import "../palette.css";
import "../site-loader.css";
import "../globals.css";
import { Providers } from "../providers";
import { PanelThemeProvider } from "./components/PanelTheme";
import SiteLoader from "../site-loader";
import MuiProviders from "../MuiProviders"; // ajusta ruta
import IntlProvider from "./IntlProvider";
import CookieBanner from "./components/CookieBanner";
import RegisterSW from "./components/RegisterSW";
import LegalFooter from "./components/LegalFooter";

import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: platform.name,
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

  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  // 👇 Cargamos los mensajes del idioma para el provider cliente
  const [messages, jar] = await Promise.all([platformMessages(locale), cookies()]);
  const dark = jar.get("panel-theme")?.value === "dark";

  return (
    <html lang={locale} data-panel-theme={dark ? "dark" : "light"}>
      <body>
        <a className="skip-link" href="#main-content">
          {locale === "en" ? "Skip to content" : locale === "ca" ? "Ves al contingut" : "Saltar al contenido"}
        </a>
        <SiteLoader />
        <Providers>
          <MuiProviders>
            <IntlProvider locale={locale} messages={messages}>
              <RegisterSW />
              <PanelThemeProvider initialDark={dark}>{children}</PanelThemeProvider>
              <LegalFooter />
              <CookieBanner />
            </IntlProvider>
          </MuiProviders>
        </Providers>
      </body>
    </html>
  );
}
