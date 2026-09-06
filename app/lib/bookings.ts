import { Prisma, type ClassSession } from "@prisma/client";
import { prisma } from "./prisma";
import { balanceField, cancellationError } from "./booking-rules";

// Serializable protects capacity counts and overlap queries (including phantom rows).
// Retry the entire transaction, never just the credit update.
export async function bookingTransaction<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.$transaction(work, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === "P2034" || error.code === "P2002")
      ) {
        if (attempt < 4) continue;
        throw new Error("RETRY_REQUIRED");
      }
      throw error;
    }
  }
}

export async function reserveClass(
  sessionId: string,
  userId: string,
  admin = false,
) {
  return bookingTransaction(async (tx) => {
    const cs = await tx.classSession.findUnique({ where: { id: sessionId } });
    if (!cs) throw new Error("NOT_FOUND");
    if (cs.startsAt <= new Date()) throw new Error("PAST_CLASS");
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("USER_NOT_FOUND");
    if (user.disabled || user.deleted) throw new Error("USER_INACTIVE");
    if (admin && user.role !== "CLIENT") throw new Error("USER_NOT_CLIENT");
    const existing = await tx.booking.findUnique({
      where: { sessionId_userId: { sessionId, userId } },
    });
    if (existing?.status === "ACTIVE") throw new Error("ALREADY_BOOKED");
    const conflict = await tx.booking.findFirst({
      where: {
        userId,
        status: "ACTIVE",
        session: { startsAt: { lt: cs.endsAt }, endsAt: { gt: cs.startsAt } },
      },
    });
    if (conflict) throw new Error("OVERLAPPING_CLASS");
    const count = await tx.booking.count({
      where: { sessionId, status: "ACTIVE" },
    });
    if (count >= cs.capacity) throw new Error("FULL");
    const field = balanceField(cs.type);
    const debit = await tx.user.updateMany({
      where: { id: userId, [field]: { gt: 0 } },
      data: { [field]: { decrement: 1 } },
    });
    if (!debit.count) throw new Error("NO_CLASSES");
    const data = {
      status: "ACTIVE" as const,
      canceledAt: null,
      creditType: cs.type,
      attended: true,
      attendedAt: null,
    };
    return existing
      ? tx.booking.update({ where: { id: existing.id }, data })
      : tx.booking.create({ data: { sessionId, userId, ...data } });
  });
}

export async function cancelReservation(
  id: string,
  actor: { userId?: string; isAdmin: boolean },
) {
  return bookingTransaction(async (tx) => {
    const b = await tx.booking.findUnique({
      where: { id },
      include: { session: true },
    });
    if (!b) throw new Error("NOT_FOUND");
    if (!actor.isAdmin && b.userId !== actor.userId)
      throw new Error("FORBIDDEN");
    if (b.status === "CANCELED") return b;
    const now = new Date();
    const error = cancellationError(b.session.startsAt, now, actor.isAdmin);
    if (error) throw new Error(error);
    const updated = await tx.booking.update({
      where: { id },
      data: {
        status: "CANCELED",
        canceledAt: now,
        attended: false,
        attendedAt: null,
      },
    });
    await tx.user.update({
      where: { id: b.userId },
      data: { [balanceField(b.creditType)]: { increment: 1 } },
    });
    return updated;
  });
}

export async function updateBookableClass(
  classId: string,
  data: Partial<
    Pick<
      ClassSession,
      | "title"
      | "type"
      | "instructor"
      | "notes"
      | "startsAt"
      | "endsAt"
      | "capacity"
    >
  >,
) {
  return bookingTransaction(async (tx) => {
    const existing = await tx.classSession.findUnique({
      where: { id: classId },
      include: {
        bookings: { where: { status: "ACTIVE" }, select: { userId: true } },
      },
    });
    if (!existing) throw new Error("NOT_FOUND");
    const next = { ...existing, ...data };
    if (next.endsAt <= next.startsAt) throw new Error("END_BEFORE_START");
    if (!Number.isInteger(next.capacity) || next.capacity < 1)
      throw new Error("INVALID_CAPACITY");
    if (existing.bookings.length > next.capacity)
      throw new Error("CAPACITY_BELOW_BOOKINGS");
    if (existing.bookings.length && existing.type !== next.type)
      throw new Error("TYPE_HAS_BOOKINGS");
    if (
      existing.startsAt.getTime() !== next.startsAt.getTime() ||
      existing.endsAt.getTime() !== next.endsAt.getTime()
    ) {
      const conflict = await tx.booking.findFirst({
        where: {
          status: "ACTIVE",
          sessionId: { not: classId },
          userId: { in: existing.bookings.map((b) => b.userId) },
          session: {
            startsAt: { lt: next.endsAt },
            endsAt: { gt: next.startsAt },
          },
        },
      });
      if (conflict) throw new Error("OVERLAPPING_CLASS");
    }
    return tx.classSession.update({ where: { id: classId }, data });
  });
}
