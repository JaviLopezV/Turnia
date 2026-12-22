import Link from "next/link";
import { useLocale } from "next-intl";
import { operator, identified } from "@/app/lib/legal";
import { agendaText } from "@/app/lib/agenda-language";

export default function DataNotice({
  business,
}: {
  business?: { name: string; contact: string };
}) {
  const locale = useLocale(),
    t = agendaText(locale);
  if (!business && !identified)
    return <Link href={`/${locale}/legal/privacy`}>{t("Privacidad")}</Link>;
  return (
    <p className="dataNotice">
      <strong>{business?.name ?? operator.owner}</strong>{" "}
      {business
        ? t(
            "gestiona tus reservas, asistencia y avisos. BookMyHour trata estos datos por cuenta del centro. Para acceder, corregir o suprimir tus datos, contacta con el centro.",
          )
        : t(
            "gestiona tu cuenta, verifica el acceso y previene abusos. Si eliges Google, se usarán tu correo e identificador. Puedes solicitar acceso, rectificación y supresión.",
          )}{" "}
      {business ? (
        business.contact
      ) : (
        <a href={"mailto:" + operator.contact}>{operator.contact}</a>
      )}
      {" · "}
      <Link
        href={`/${locale}/legal/privacy`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t("Privacidad")} ↗
      </Link>
    </p>
  );
}
