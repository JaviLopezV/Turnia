import "server-only";
import { createHash } from "node:crypto";
import { platform } from "./platform";
import es from "../../messages/es.json";
import en from "../../messages/en.json";
import ca from "../../messages/ca.json";

export const operator = {
  owner: platform.owner,
  contact: platform.email,
  platform: platform.name,
  taxId: "47575661T",
  address:
    "Carrer Palacio Valdes 3, 2-4, 08290 Cerdanyola del Vallès, Barcelona, España",
};

export const identified = Boolean(
  operator.owner &&
  operator.owner !== "[Titular]" &&
  operator.contact &&
  !operator.contact.endsWith("@example.com") &&
  operator.taxId &&
  operator.address &&
  !operator.address.includes("@"),
);
const documents = { es: es.legalDocs, ca: ca.legalDocs, en: en.legalDocs };
export const legalVersion =
  "1-" +
  createHash("sha256")
    .update(JSON.stringify({ operator, documents }))
    .digest("hex");
export const currentAcceptance = { some: { version: legalVersion } };

export function evidence(
  locale: string,
  signer: string,
  {
    name,
    slug,
    sector,
    contact,
  }: { name: string; slug: string; sector: string; contact: string },
) {
  const language = locale === "ca" || locale === "en" ? locale : "es";
  return {
    version: legalVersion,
    locale: language,
    signer,
    snapshot: {
      operator,
      controller: { name, slug, sector, contact },
      documents: documents[language],
      terms: true,
      processing: true,
      nonMedical: true,
    },
  };
}

export function accepts(data: Record<string, unknown>) {
  return (
    data.version === legalVersion &&
    data.usage === "yes" &&
    data.processing === "yes" &&
    data.nonMedical === "yes"
  );
}
