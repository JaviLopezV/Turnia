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
              ? `${platform.name} manages your account to provide access to bookings associated with your verified email across businesses. Your name, email, password hash, preferences, favorites and optional Google identifier are kept until you delete your account. Google handles sign-in if you choose it. Deletion ends sessions but does not cancel bookings or erase records managed by businesses.`
              : locale === "ca"
                ? `${platform.name} gestiona el compte per mostrar les reserves associades al correu verificat als diferents negocis. Conserva el nom, el correu, el hash de la contrasenya, les preferències, els favorits i l’identificador opcional de Google fins que eliminis el compte. Google gestiona l’accés si el tries. Eliminar el compte tanca les sessions però no cancel·la les cites ni esborra els registres dels negocis.`
                : `${platform.name} gestiona tu cuenta para mostrar las reservas asociadas a tu correo verificado en distintos negocios. Conserva tu nombre, correo, hash de contraseña, preferencias, favoritos e identificador opcional de Google hasta que elimines la cuenta. Google interviene en el acceso si eliges esa opción. Eliminar la cuenta cierra las sesiones y conserva las citas y los registros que gestionan los negocios.`}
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
        <>
          <h2>
            {locale === "en"
              ? "Privacy requests"
              : locale === "ca"
                ? "Sol·licituds de privacitat"
                : "Solicitudes de privacidad"}
          </h2>
          <p>
            {locale === "en"
              ? `Use Privacy in your dashboard or contact the controller by email. ${platform.name} handles accounts and each business handles its bookings. The recipient receives your email and request. We keep the case, dates and reply to fulfil legal duties and demonstrate compliance, including after account deletion while liability periods apply. Avoid sensitive data. Businesses can schedule restriction and destruction of booking history.`
              : locale === "ca"
                ? `Utilitza Privacitat al panell o escriu al responsable. ${platform.name} gestiona els comptes i cada negoci les seves reserves. El destinatari rep el correu i la petició. Conservem l’expedient, les dates i la resposta per complir i acreditar les obligacions legals, fins i tot després de la baixa mentre hi pugui haver responsabilitats. Evita dades sensibles. Els negocis poden programar el bloqueig i la destrucció de l’historial.`
                : `Usa Privacidad en tu panel o escribe al responsable. ${platform.name} gestiona las cuentas y cada negocio sus reservas. El destinatario recibe tu correo y petición. Conservamos el expediente, las fechas y la respuesta para cumplir y acreditar las obligaciones legales, incluso tras la baja mientras puedan exigirse responsabilidades. Evita datos sensibles. Los negocios pueden programar el bloqueo y la destrucción del historial.`}
          </p>
          <a href="https://www.aepd.es/derechos-y-deberes/conoce-tus-derechos/derecho-de-informacion">
            Agencia Española de Protección de Datos ↗
          </a>
        </>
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
