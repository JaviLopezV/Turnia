import { prisma } from "./prisma";
import { legalVersion } from "./legal";
import { allowedBusiness, nonMedical } from "./sectors";
import { agendaText } from "./agenda-language";

type Entry = {
  name: string;
  slug: string;
  sector: string;
  terms: string;
  favorite: boolean;
  title: string | null;
  start: Date | null;
  slot: string | null;
};
export const searchPageSize = 8;

function normalize(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[-_]/g, " ")
    .trim();
}

export function searchText(value: unknown) {
  if (typeof value !== "string") return "";
  const input = value.trim().slice(0, 160);
  return (
    input.match(/(?:^|\/)reservar\/([a-z0-9-]+)(?:[?#/]|$)/i)?.[1] ?? input
  );
}

export async function searchBusinesses(
  customerId: string,
  locale: string,
  query: string,
  available: boolean,
  page: number,
  now = new Date(),
) {
  const t = agendaText(locale);
  // One upcoming public slot per service. Never expose private contacts,
  // unpublished services, booking details or other customers' preferences.
  const rows = await prisma.$queryRaw<Entry[]>`
 SELECT b.name,b.slug,b.sector,b.terms,f."customerId" IS NOT NULL AS favorite,
        upcoming.title,upcoming.start,upcoming.slot
 FROM "Business" b
 LEFT JOIN "CustomerFavorite" f ON f."businessId"=b.id AND f."customerId"=${customerId}
 LEFT JOIN LATERAL (
   SELECT DISTINCT ON (s."serviceId") v.title,s.start,s.id AS slot
   FROM "Slot" s JOIN "Service" v ON v.id=s."serviceId" AND v."businessId"=b.id
   WHERE s."businessId"=b.id AND s.open AND s.start>${now}::timestamp + b."leadHours"*interval '1 hour'
   AND v.capacity>(SELECT count(*) FROM "Reservation" r WHERE r."slotId"=s.id AND r.state='CONFIRMED')
   ORDER BY s."serviceId",s.start
 ) upcoming ON true
 WHERE b.name<>'' AND EXISTS (SELECT 1 FROM "LegalAcceptance" a WHERE a."businessId"=b.id AND a.version=${legalVersion})
 AND EXISTS (SELECT 1 FROM "Slot" published WHERE published."businessId"=b.id)
 ORDER BY lower(b.name),b.slug,upcoming.start
 `;
  const words = normalize(searchText(query)).split(/\s+/);
  const matches = new Map<string, Omit<Entry, "terms">>();
  for (const row of rows) {
    if (
      matches.has(row.slug) ||
      !allowedBusiness(row) ||
      !nonMedical(row.terms)
    )
      continue;
    const safe = !!row.title && nonMedical(row.title);
    const name = normalize(
      [
        row.name,
        row.slug,
        row.sector,
        t(row.sector),
        safe ? row.title : "",
      ].join(" "),
    );
    if (!words.every((w) => name.includes(w))) continue;
    // A restricted service cannot hide a valid later match.
    if (!safe && row.title) continue;
    if (available && !safe) continue;
    const { slug, sector, favorite, title, slot, start } = row;
    matches.set(slug, {
      name: row.name,
      slug,
      sector,
      favorite,
      title,
      slot,
      start,
    });
  }
  const sorted = [...matches.values()].sort(
    (a, b) => Number(!!b.slot) - Number(!!a.slot),
  );
  const offset = (page - 1) * searchPageSize;
  return {
    total: sorted.length,
    items: sorted.slice(offset, offset + searchPageSize),
  };
}
