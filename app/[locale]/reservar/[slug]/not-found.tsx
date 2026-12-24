import { agendaText } from "@/app/lib/agenda-language";
import { getLocale } from "next-intl/server";
import Link from "next/link";
import { Frame } from "../../empresa/ui";

export default async function MissingAgenda() {
  const locale = await getLocale();
  const t = agendaText(locale);

  return (
    <Frame>
      <section>
        <h1>{t("Agenda no encontrada")}</h1>
        <p>{t("Comprueba el enlace o pide al negocio su agenda actual.")}</p>
        <Link href={`/${locale}`}>{t("Volver al inicio")}</Link>
      </section>
    </Frame>
  );
}
