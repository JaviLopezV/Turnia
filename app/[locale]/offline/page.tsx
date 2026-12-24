import { agendaText } from "@/app/lib/agenda-language";
import { getLocale } from "next-intl/server";

export default async function OfflinePage() {
  const t = agendaText(await getLocale());

  return (
    <main id="main-content" tabIndex={-1} style={{ padding: 24 }}>
      <h1>{t("Estás sin conexión")}</h1>
      <p>{t("Cuando vuelvas a tener internet, recarga la página.")}</p>
    </main>
  );
}
