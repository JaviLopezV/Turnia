import type { Prisma } from "@prisma/client";

type Interval = { start: Date; end: Date };

// Caller holds the business row lock. Lock the personal account as well so
// concurrent assignments at two businesses cannot double-book one person.
export async function assignmentConflict(
  tx: Prisma.TransactionClient,
  businessId: string,
  memberId: string | null,
  serviceId: string,
  intervals: Interval[],
  excludeId?: string,
) {
  const member = memberId
    ? await tx.teamMember.findFirst({
        where: { businessId, id: memberId, enabled: true },
        select: { customerId: true, serviceIds: true },
      })
    : null;
  if (
    memberId &&
    (!member?.customerId ||
      (member.serviceIds.length && !member.serviceIds.includes(serviceId)))
  )
    return "invalid";
  const customerId = member?.customerId;
  if (customerId) {
    const locked = await tx.$queryRaw<
      { id: string }[]
    >`SELECT id FROM "Customer" WHERE id=${customerId} FOR UPDATE`;
    if (!locked.length) return "invalid";
  }
  const scope: Prisma.SlotWhereInput = customerId
    ? { OR: [{ businessId, memberId: null }, { member: { customerId } }] }
    : { businessId };
  const occupied = await tx.slot.findFirst({
    where: {
      ...(excludeId ? { id: { not: excludeId } } : {}),
      AND: [
        scope,
        {
          OR: intervals.map((s) => ({
            start: { lt: s.end },
            end: { gt: s.start },
          })),
        },
      ],
    },
    select: { id: true },
  });
  return occupied ? "overlap" : null;
}
