"use client";

import { useEffect } from "react";
import { NextIntlClientProvider } from "next-intl";

export default function IntlProvider({
  locale,
  messages,
  children,
}: {
  locale: string;
  messages: React.ComponentProps<typeof NextIntlClientProvider>["messages"];
  children: React.ReactNode;
}) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={messages}
      timeZone="Europe/Madrid"
    >
      {children}
    </NextIntlClientProvider>
  );
}
