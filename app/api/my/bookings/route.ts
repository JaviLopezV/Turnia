import { NextResponse } from "next/server";
import { cancellationError } from "@/app/lib/booking-rules";
import { prisma } from "@/app/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id as string | undefined;

  if (!session || !userId) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const bookings = await prisma.booking.findMany({
    where: { userId },
    orderBy: { session: { startsAt: "desc" } },
    select: {
      id: true,
      status: true,
      canceledAt: true,
      createdAt: true,
      session: {
        select: {
          id: true,
          title: true,
          type: true,
          instructor: true,
          startsAt: true,
          endsAt: true,
        },
      },
    },
  });

  const role = (session.user as { role?: string }).role;
  const isAdmin = role === "ADMIN" || role === "SUPERADMIN";
  const now = new Date();
  return NextResponse.json({
    isAdmin,
    bookings: bookings.map((b) => ({
      ...b,
      cancellationBlockedReason:
        b.status === "CANCELED"
          ? "CANCELED"
          : cancellationError(b.session.startsAt, now, isAdmin),
    })),
  });
}
