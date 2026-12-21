import { operator, legalVersion, identified } from "@/app/lib/legal";
import { getTranslations } from "next-intl/server";
import { platform } from "@/app/lib/platform";
export default async function Document({
  topic,
}: {
  topic: "notice" | "privacy" | "cookies" | "usage" | "booking" | "processing";
}) {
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
      {topic === "privacy" && (
        <>
          <a href="https://www.aepd.es/derechos-y-deberes/ejerce-tus-derechos">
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
        <a href="https://www.boe.es/buscar/act.php?id=BOE-A-2007-20555#a97">
          Real Decreto Legislativo 1/2007 · Arts. 97–108 ↗
        </a>
      )}
    </>
  );
}
