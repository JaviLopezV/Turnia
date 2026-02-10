import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id as string | undefined;

  if (!session || !userId) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const sessionId = body?.sessionId as string | undefined;

  if (!sessionId) {
    return NextResponse.json({ error: "MISSING_SESSION_ID" }, { status: 400 });
  }

  try {
    const booking = await prisma.$transaction(async (tx) => {
      const now = new Date();

      const cs = await tx.classSession.findUnique({
        where: { id: sessionId },
        select: { id: true, capacity: true, startsAt: true },
      });
      if (!cs) throw new Error("NOT_FOUND");

      // No se puede reservar una clase pasada.
      if (cs.startsAt.getTime() <= now.getTime()) {
        throw new Error("PAST_CLASS");
      }

      const bookedCount = await tx.booking.count({
        where: { sessionId, status: "ACTIVE" },
      });

      if (bookedCount >= cs.capacity) {
        throw new Error("FULL");
      }

      // Si ya existe una reserva para ese usuario/sesión:
      // - Si está activa, no permitimos duplicar (sin mirar créditos).
      // - Si está cancelada, la reactivación consumirá 1 crédito.
      const existing = await tx.booking.findUnique({
        where: { sessionId_userId: { sessionId, userId } },
      });

      if (existing) {
        if (existing.status === "ACTIVE") throw new Error("ALREADY_BOOKED");

        // Reactivar consume 1 clase.
        const dec = await tx.user.updateMany({
          where: { id: userId, availableClasses: { gt: 0 } },
          data: { availableClasses: { decrement: 1 } },
        });
        if (dec.count === 0) throw new Error("NO_CLASSES");

        return tx.booking.update({
          where: { id: existing.id },
          data: { status: "ACTIVE", canceledAt: null },
        });
      }

      // Comprobación/consumo de clases disponibles del usuario.
      // (Si el usuario no existe, devolvemos UNAUTHORIZED.)
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true, availableClasses: true },
      });
      if (!user) throw new Error("UNAUTHORIZED");
      if ((user.availableClasses ?? 0) <= 0) throw new Error("NO_CLASSES");

      // Crear consume 1 clase.
      const dec = await tx.user.updateMany({
        where: { id: userId, availableClasses: { gt: 0 } },
        data: { availableClasses: { decrement: 1 } },
      });
      if (dec.count === 0) throw new Error("NO_CLASSES");

      return tx.booking.create({
        data: { sessionId, userId },
      });
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (e: any) {
    const msg = typeof e?.message === "string" ? e.message : "BOOKING_FAILED";

    const status =
      msg === "NOT_FOUND"
        ? 404
        : msg === "PAST_CLASS"
          ? 409
          : msg === "FULL"
            ? 409
            : msg === "ALREADY_BOOKED"
              ? 409
              : msg === "NO_CLASSES"
                ? 409
                : 400;

    return NextResponse.json({ error: msg }, { status });
  }
}
