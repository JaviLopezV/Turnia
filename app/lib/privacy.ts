import { prisma } from "./prisma";
import { lock } from "./protection";

export function deadline(now: Date) {
  const date = new Date(now);
  date.setUTCMonth(date.getUTCMonth() + 1, 1);
  const last = new Date(date);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  date.setUTCDate(Math.min(now.getUTCDate(), last.getUTCDate()));
  return date;
}

export async function exportData(scope: string, id: string) {
  const requests = await prisma.privacyRequest.findMany({
    where: { sender: scope, accountId: id },
    select: {
      id: true,
      kind: true,
      message: true,
      recipient: true,
      createdAt: true,
      dueAt: true,
      response: true,
      closedAt: true,
    },
  });
  if (scope === "cliente") {
    const profile = await prisma.customer.findUniqueOrThrow({
      where: { id },
      select: {
        name: true,
        email: true,
        calendarView: true,
        createdAt: true,
        googleId: true,
        favorites: {
          select: { business: { select: { name: true, slug: true } } },
        },
      },
    });
    const reservations = await prisma.reservation.findMany({
      where: { email: profile.email },
      include: {
        slot: {
          select: {
            start: true,
            end: true,
            business: { select: { name: true, slug: true } },
            service: { select: { title: true } },
          },
        },
      },
    });
    return { profile, reservations, requests };
  }
  if (scope !== "empresa") throw Error("scope");
  const business = await prisma.business.findUniqueOrThrow({
    where: { id },
    select: {
      name: true,
      email: true,
      slug: true,
      sector: true,
      contact: true,
      terms: true,
      revision: true,
      maxActive: true,
      maxDaily: true,
      leadHours: true,
      cancelHours: true,
      review: true,
      reviewAfter: true,
      reminders: true,
      retentionDays: true,
      blockDays: true,
      acceptances: true,
      services: true,
      slots: { include: { reservations: true } },
    },
  });
  const blocks = await prisma.guestBlock.findMany({
    where: { businessId: id },
  });
  return { business, blocks, requests };
}

export async function respond(
  recipient: string | null,
  id: string,
  response: string,
) {
  return prisma.privacyRequest.updateMany({
    where: { recipient, id, closedAt: null },
    data: { response, closedAt: new Date() },
  });
}

const day = 86400000;
// A suspended database can take longer than Prisma's default 2 s to connect.
// Only extend checkout for maintenance. Keep the transaction timeout unchanged.
const retentionOptions = { maxWait: 8000 };

export async function retention(now = new Date()) {
  await prisma.$transaction(async (tx) => {
    const expired = { where: { expires: { lte: now } } };
    await tx.businessCode.deleteMany(expired);
    await tx.customerCode.deleteMany(expired);
    await tx.customerSession.deleteMany(expired);
    await tx.guestAccess.deleteMany({
      where: { expires: { lte: new Date(+now - 3600000) } },
    });
    await tx.business.updateMany({
      ...expired,
      data: { expires: null, sessionHash: null },
    });
  }, retentionOptions);
  // Pick one queue with work. Recheck under the same business lock as bookings.
  const [candidate] = await prisma.$queryRaw<{ id: string }[]>`
 SELECT b.id FROM "Business" b
 JOIN "Slot" s ON s."businessId"=b.id JOIN "Reservation" r ON r."slotId"=s.id
 WHERE b."retentionDays">0 AND b."blockDays">0
 AND s."end" < ${now}::timestamp - b."retentionDays"*interval '1 day'
 AND NOT EXISTS (SELECT 1 FROM "PrivacyRequest" p WHERE p."recipient"=b.id AND p."closedAt" IS NULL)
 ORDER BY s."end" LIMIT 1`;
  if (candidate)
    await prisma.$transaction(async (tx) => {
      const businessId = candidate.id;
      await lock(tx, businessId);
      const b = await tx.business.findUnique({ where: { id: businessId } });
      if (
        !b?.retentionDays ||
        !b.blockDays ||
        (await tx.privacyRequest.count({
          where: { recipient: businessId, closedAt: null },
        }))
      )
        return;
      const rows = await tx.reservation.findMany({
        where: {
          slot: {
            businessId,
            end: { lt: new Date(+now - b.retentionDays * day) },
          },
        },
        take: 50,
      });
      if (!rows.length) return;
      const ids = rows.map((r) => r.id);
      const where = { businessId, reservationId: { in: ids } };
      const events = await tx.agendaEvent.findMany({ where });
      await tx.blockedRecord.create({
        data: {
          businessId,
          payload: JSON.parse(JSON.stringify({ rows, events })),
          blockedAt: now,
          destroyAt: new Date(+now + b.blockDays * day),
        },
      });
      await tx.agendaEvent.deleteMany({ where });
      await tx.reservation.deleteMany({ where: { id: { in: ids } } });
    }, retentionOptions);
  await prisma.$executeRaw`DELETE FROM "BlockedRecord" WHERE id IN (SELECT a.id FROM "BlockedRecord" a WHERE NOT a.hold AND a."destroyAt" <= ${now} AND NOT EXISTS (SELECT 1 FROM "PrivacyRequest" p WHERE p."recipient"=a."businessId" AND p."closedAt" IS NULL) LIMIT 50) AND NOT hold`;
}

export function operatorAccess(client: { id: string; email: string } | null) {
  return (
    !!client &&
    client.id === process.env.PRIVACY_OPERATOR_CUSTOMER_ID &&
    client.email === process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim().toLowerCase()
  );
}

export const privacyJobs = { retention };

// Keep the slug reserved to prevent reuse of links published by the former owner.
// LegalAcceptance has a restrictive FK. Its evidence is reviewed separately.
export async function closeEmptyBusiness(
  id: string,
  password: string,
  sessionHash: string,
) {
  return prisma.$transaction(async (tx) => {
    await lock(tx, id);
    const b = await tx.business.findFirst({
      where: { id, password, sessionHash, expires: { gt: new Date() } },
      select: { email: true },
    });
    if (
      !b ||
      (await tx.reservation.count({ where: { slot: { businessId: id } } })) ||
      (await tx.privacyRequest.count({
        where: {
          closedAt: null,
          OR: [{ recipient: id }, { sender: "empresa", accountId: id }],
        },
      }))
    )
      return false;
    const where = { businessId: id };
    await tx.businessCode.deleteMany({ where: { email: b.email } });
    await tx.guestAccess.deleteMany({ where });
    await tx.guestBlock.deleteMany({ where });
    await tx.customerFavorite.deleteMany({ where });
    await tx.slot.deleteMany({ where });
    await tx.teamMember.deleteMany({ where });
    await tx.service.deleteMany({ where });
    await tx.agendaEvent.deleteMany({
      where: { businessId: id, action: { not: "RETENTION" } },
    });
    await tx.business.update({
      where: { id },
      data: {
        name: "",
        sector: "",
        contact: "",
        email: "closed:" + id,
        password: "",
        sessionHash: null,
        expires: null,
        terms: "",
        reminders: false,
        retentionDays: null,
        blockDays: null,
      },
    });
    return true;
  });
}
