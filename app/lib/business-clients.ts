import { prisma } from "./prisma";

export type ClientSummary = {
  id: string | null;
  name: string | null;
  email: string;
  channel: string | null;
  blocked: boolean;
  total: number;
  visits: number;
  missed: number;
  canceled: number;
  pending: number;
  first: Date | null;
  last: Date | null;
  next: Date | null;
};

// Use only evidence from this business. A global account lookup would expose
// unrelated signups and misclassify bookings made before registration.
export function businessClients(
  businessId: string,
  now = new Date(),
  email: string | null = null,
) {
  return prisma.$queryRaw<ClientSummary[]>`
 WITH local AS (
 SELECT r.id,r.email,r.name,r.state,r."createdAt",s.start
 FROM "Slot" s JOIN "Reservation" r ON r."slotId"=s.id WHERE s."businessId"=${businessId} AND (${email}::text IS NULL OR r.email=${email})
 ), summary AS (
 SELECT email,(array_agg(id ORDER BY "createdAt" DESC,id DESC))[1] AS id,
 (array_agg(name ORDER BY "createdAt" DESC,id DESC))[1] AS name,
 count(*)::int AS total,
 count(*) FILTER(WHERE state='ATTENDED')::int AS visits,
 count(*) FILTER(WHERE state='ABSENT')::int AS missed,
 count(*) FILTER(WHERE state IN ('CANCELED','LATE'))::int AS canceled,
 count(*) FILTER(WHERE state='REQUESTED' AND start>${now})::int AS pending,
 min("createdAt") AS first,max(start) FILTER(WHERE state='ATTENDED') AS last,
 min(start) FILTER(WHERE state='CONFIRMED' AND start>${now}) AS next
 FROM local GROUP BY email
 ), evidence AS (
 SELECT DISTINCT ON (l.email) l.email,e.actor FROM local l JOIN "AgendaEvent" e ON e."reservationId"=l.id
 WHERE e."businessId"=${businessId} AND e.action IN ('REQUESTED','CONFIRMED') AND e.actor IN ('Cliente','Cliente registrado','Invitado')
 ORDER BY l.email,e."createdAt" DESC,e.id DESC
 )
 SELECT coalesce(s.email,b.email) AS email,s.id,s.name,e.actor AS channel,b.email IS NOT NULL AS blocked,
 coalesce(total,0) AS total,coalesce(visits,0) AS visits,coalesce(missed,0) AS missed,coalesce(canceled,0) AS canceled,
 coalesce(pending,0) AS pending,s.first,s.last,s.next
 FROM summary s FULL JOIN (SELECT email FROM "GuestBlock" WHERE "businessId"=${businessId} AND (${email}::text IS NULL OR email=${email})) b ON b.email=s.email
 LEFT JOIN evidence e ON e.email=s.email
 ORDER BY pending DESC,s.next ASC NULLS LAST,s.name ASC,1
 `;
}

export async function clientHistory(
  businessId: string,
  id: string,
  page: number,
) {
  const ref = await prisma.reservation.findFirst({
    where: { id, slot: { businessId } },
    select: { email: true },
  });
  if (!ref) return null;
  const where = { email: ref.email, slot: { businessId } };
  const [rows, [summary], block] = await Promise.all([
    prisma.reservation.findMany({
      where,
      orderBy: [{ slot: { start: "desc" } }, { id: "desc" }],
      take: 10,
      skip: (page - 1) * 10,
      select: {
        id: true,
        paid: true,
        state: true,
        slot: {
          select: {
            id: true,
            start: true,
            service: { select: { title: true } },
          },
        },
      },
    }),
    businessClients(businessId, new Date(), ref.email),
    prisma.guestBlock.findUnique({
      where: { businessId_email: { businessId, email: ref.email } },
      select: { createdAt: true },
    }),
  ]);
  return summary?.id ? { rows, count: summary.total, block, summary } : null;
}
