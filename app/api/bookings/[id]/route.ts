import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id as string | undefined;
  const role = (session?.user as any)?.role;

  if (!session || !userId) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking)
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const isOwner = booking.userId === userId;
  const isAdmin = role === "ADMIN" || role === "SUPERADMIN";

  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const now = new Date();

      const b = await tx.booking.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          userId: true,
          session: { select: { startsAt: true } },
        },
      });
      if (!b) throw new Error("NOT_FOUND");

      const startsAt = b.session.startsAt;

      // No se puede cancelar una clase pasada.
      if (startsAt.getTime() <= now.getTime()) {
        throw new Error("PAST_CLASS");
      }

      // No se puede cancelar dentro de las 24h previas al inicio (solo cliente).
      const msToStart = startsAt.getTime() - now.getTime();
      const within24h = msToStart < 24 * 60 * 60 * 1000;
      if (within24h && !isAdmin) {
        throw new Error("TOO_LATE_TO_CANCEL");
      }

      // Si ya está cancelada, devolvemos tal cual (idempotente).
      if (b.status === "CANCELED") {
        return tx.booking.findUnique({ where: { id } });
      }

      // Cancelar: devolver 1 clase disponible.
      await tx.user.update({
        where: { id: b.userId },
        data: { availableClasses: { increment: 1 } },
      });

      return tx.booking.update({
        where: { id },
        data: { status: "CANCELED", canceledAt: now },
      });
    });

    return NextResponse.json({ booking: updated });
  } catch (e: any) {
    const msg = typeof e?.message === "string" ? e.message : "CANCEL_FAILED";
    const status =
      msg === "NOT_FOUND"
        ? 404
        : msg === "PAST_CLASS"
          ? 409
          : msg === "TOO_LATE_TO_CANCEL"
            ? 409
            : 400;

    return NextResponse.json({ error: msg }, { status });
  }
}
