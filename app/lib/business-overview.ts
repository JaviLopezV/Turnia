import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { currentAcceptance } from "./legal";
import { allowedBusiness, nonMedical } from "./sectors";

export const businessFilters = ["all", "withoutSlots", "upcoming", "pending", "suspended"] as const;
export type BusinessFilter = (typeof businessFilters)[number];

const pageSize = 25;
const acceptedStates = ["CONFIRMED", "ATTENDED", "ABSENT"];

function platformViewer(tx: Prisma.TransactionClient, userId: string) {
  return tx.user.findFirst({
    where: { id: userId, role: "SUPERADMIN", disabled: false, deleted: false },
    select: { id: true },
  });
}

export async function businessOverview(
  userId: string,
  { query, filter, page }: { query: string; filter: BusinessFilter; page: number },
  now = new Date(),
) {
  return prisma.$transaction(async tx => {
    if (!(await platformViewer(tx, userId))) return null;

    const upcoming = { open: true, start: { gt: now } };
    const pending = { start: { gt: now }, reservations: { some: { state: "REQUESTED" } } };
    const stages = {
      all: {},
      withoutSlots: { slots: { none: {} } },
      upcoming: { suspendedAt: null, slots: { some: upcoming } },
      pending: { slots: { some: pending } },
      suspended: { suspendedAt: { not: null } },
    } satisfies Record<BusinessFilter, Prisma.BusinessWhereInput>;

    const literal = query.replace(/[\\%_]/g, "\\$&");
    const search: Prisma.BusinessWhereInput = query.includes("@") ? {
      email: { equals: query, mode: "insensitive" },
    } : query ? {
      OR: [
        { name: { contains: literal, mode: "insensitive" } },
        { slug: { contains: literal, mode: "insensitive" } },
        { sector: { contains: literal, mode: "insensitive" } },
      ],
    } : {};
    const where = { ...search, ...stages[filter] };
    const [registered, withServices, withSlots, withReservations, upcomingBusinesses, pendingBusinesses, matching] =
      await Promise.all([
        tx.business.count(),
        tx.business.count({ where: { services: { some: {} } } }),
        tx.business.count({ where: { slots: { some: {} } } }),
        tx.business.count({ where: { slots: { some: { reservations: { some: { state: { in: acceptedStates } } } } } } }),
        tx.business.count({ where: stages.upcoming }),
        tx.business.count({ where: stages.pending }),
        tx.business.count({ where }),
      ]);

    const lastPage = Math.max(1, Math.ceil(matching / pageSize));
    const currentPage = Math.min(page, lastPage);
    const businesses = await tx.business.findMany({
      where,
      orderBy: [{ name: "asc" }, { id: "asc" }],
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
      select: {
        id: true, name: true, sector: true, slug: true, suspendedAt: true,
        _count: { select: { services: true, slots: { where: upcoming } } },
        slots: { where: pending, select: { id: true }, take: 1 },
      },
    });

    return {
      registered, withServices, withSlots, withReservations, upcomingBusinesses, pendingBusinesses,
      matching, currentPage, lastPage,
      businesses: businesses.map(({ _count, slots, ...business }) => ({
        ...business,
        services: _count.services,
        upcomingSlots: business.suspendedAt ? 0 : _count.slots,
        pendingReview: slots.length > 0,
      })),
    };
  }, { isolationLevel: "RepeatableRead" });
}

export async function platformBusinessDetail(userId: string, slug: string, now = new Date()) {
  return prisma.$transaction(async tx => {
    if (!(await platformViewer(tx, userId))) return { status: "forbidden" } as const;

    const business = await tx.business.findUnique({
      where: { slug },
      select: {
        id: true,
        name: true,
        sector: true,
        slug: true,
        email: true,
        terms: true,
        review: true,
        reminders: true,
        leadHours: true,
        suspendedAt: true,
        acceptances: { where: currentAcceptance.some, select: { acceptedAt: true }, take: 1 },
        _count: { select: { services: true } },
      },
    });
    if (!business) return { status: "missing" } as const;

    const slot = { businessId: business.id };
    const future = { ...slot, start: { gt: now } };
    const upcoming = { ...future, open: true };
    const [openSlots, nextSlot, pending, accepted] = await Promise.all([
      business.suspendedAt ? 0 : tx.slot.count({ where: upcoming }),
      business.suspendedAt ? null : tx.slot.findFirst({
        where: upcoming,
        orderBy: { start: "asc" },
        select: { start: true },
      }),
      tx.reservation.count({ where: { slot: future, state: "REQUESTED" } }),
      tx.reservation.count({ where: { slot, state: { in: acceptedStates } } }),
    ]);

    return {
      status: "ok",
      business: {
        name: business.name,
        sector: business.sector,
        slug: business.slug,
        email: business.email,
        review: business.review,
        reminders: business.reminders,
        leadHours: business.leadHours,
        suspendedAt: business.suspendedAt,
        eligible: allowedBusiness(business) && nonMedical(business.terms),
        acceptedAt: business.acceptances[0]?.acceptedAt,
        services: business._count.services,
        openSlots,
        nextSlot: nextSlot?.start,
        pending,
        accepted,
      },
    } as const;
  }, { isolationLevel: "RepeatableRead" });
}

export async function setBusinessSuspension(
  userId: string,
  slug: string,
  expectedSuspension: string | null,
) {
  return prisma.$transaction(async tx => {
    const [actor] = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM "User"
      WHERE id = ${userId} AND role = 'SUPERADMIN' AND NOT disabled AND NOT deleted
      FOR SHARE
    `;
    if (!actor) return "forbidden";

    const [business] = await tx.$queryRaw<{ id: string; suspendedAt: Date | null }[]>`
      SELECT id, "suspendedAt" FROM "Business"
      WHERE slug = ${slug} AND name <> ''
      FOR UPDATE
    `;
    if (!business) return "missing";
    if ((business.suspendedAt?.toISOString() ?? null) !== expectedSuspension)
      return "stale";

    const suspendedAt = business.suspendedAt ? null : new Date();
    await tx.business.update({
      where: { id: business.id },
      data: { suspendedAt },
    });
    await tx.agendaEvent.create({
      data: {
        businessId: business.id,
        actor: "Plataforma",
        platformActorId: actor.id,
        action: suspendedAt ? "BUSINESS_SUSPENDED" : "BUSINESS_REACTIVATED",
        detail: "",
      },
    });
    return suspendedAt ? "suspended" : "reactivated";
  });
}
