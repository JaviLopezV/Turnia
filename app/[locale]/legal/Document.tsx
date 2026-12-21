import { operator, legalVersion, identified } from "@/app/lib/legal";
import { getLocale, getTranslations } from "next-intl/server";
import { platform } from "@/app/lib/platform";
export default async function Document({
  topic,
}: {
  topic: "notice" | "privacy" | "cookies" | "usage" | "booking" | "processing";
}) {
  const locale = await getLocale();
  const t = await getTranslations("legalDocs");
  const rows = t.raw(topic) as [string, string][];
  const owner = platform.owner === "[Titular]" ? null : platform.owner;
  const email =
    platform.email === "contacto@example.com" ? null : platform.email;
  return (
    <>
      <h1>{t(topic + "Title")}</h1>
      <small>v{legalVersion.slice(0, 10)}</small>
      {!identified && <p className="notice">{t("pending")}</p>}
      {(topic === "notice" ||
        topic === "privacy" ||
        topic === "processing") && (
        <>
          <h2>{t("operator")}</h2>
          <p>
            {owner || t("pending")}
            <br />
            NIF · {operator.taxId}
            <br />
            {operator.address}
            <br />
            {email ? <a href={"mailto:" + email}>{email}</a> : t("noEmail")}
          </p>
        </>
      )}
      {rows.map(([title, text]) => (
        <div key={title}>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
      ))}
      {(topic === "privacy" || topic === "cookies" || topic === "usage") && (
        <div>
          <h2>
            {locale === "en"
              ? "Optional customer account"
              : locale === "ca"
                ? "Compte de client opcional"
                : "Cuenta de cliente opcional"}
          </h2>
          <p>
            {locale === "en"
              ? "Turnia manages your account to provide access to bookings associated with your verified email across businesses. Your name, email, password hash, preferences, favorites and optional Google identifier are kept until you delete your account. Google handles sign-in if you choose it. Deletion ends sessions but does not cancel bookings or erase records managed by businesses."
              : locale === "ca"
                ? "Turnia gestiona el compte per mostrar les reserves associades al correu verificat als diferents negocis. Conserva el nom, el correu, el hash de la contrasenya, les preferències, els favorits i l’identificador opcional de Google fins que eliminis el compte. Google gestiona l’accés si el tries. Eliminar el compte tanca les sessions però no cancel·la les cites ni esborra els registres dels negocis."
                : "Turnia gestiona tu cuenta para mostrar las reservas asociadas a tu correo verificado en distintos negocios. Conserva tu nombre, correo, hash de contraseña, preferencias, favoritos e identificador opcional de Google hasta que elimines la cuenta. Google interviene en el acceso si eliges esa opción. Eliminar la cuenta cierra las sesiones y conserva las citas y los registros que gestionan los negocios."}
          </p>
          {topic === "cookies" && (
            <p>
              {locale === "en"
                ? "Session cookie"
                : locale === "ca"
                  ? "Galeta de sessió"
                  : "Cookie de sesión"}{" "}
              · turnia-customer (30{" "}
              {locale === "en" ? "days" : locale === "ca" ? "dies" : "días"}).
              turnia-check / turnia-google (10 min).
            </p>
          )}
        </div>
      )}
      {topic === "privacy" && (
        <a href="https://www.aepd.es/derechos-y-deberes/conoce-tus-derechos/derecho-de-informacion">
          Agencia Española de Protección de Datos ↗
        </a>
      )}
      {topic === "notice" && (
        <a href="https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758#a10">
          Ley 34/2002 · Art. 10 ↗
        </a>
      )}
      {topic === "booking" && (
        <a href="https://www.boe.es/buscar/act.php?id=BOE-A-2007-20555#a85">
          Real Decreto Legislativo 1/2007 · Art. 85 ↗
        </a>
      )}
    </>
  );
}
