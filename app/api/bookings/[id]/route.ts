import { NextResponse } from "next/server";
import { cancelReservation } from "@/app/lib/bookings";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const role = (session?.user as { role?: string } | undefined)?.role;

  if (!session || !userId) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const isAdmin = role === "ADMIN" || role === "SUPERADMIN";
  try {
    const updated = await cancelReservation(id, { userId, isAdmin });
    return NextResponse.json({ booking: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const statuses: Record<string, number> = {
      NOT_FOUND: 404,
      USER_NOT_FOUND: 401,
      USER_INACTIVE: 403,
      FORBIDDEN: 403,
      PAST_CLASS: 409,
      FULL: 409,
      ALREADY_BOOKED: 409,
      NO_CLASSES: 409,
      OVERLAPPING_CLASS: 409,
      TOO_LATE_TO_CANCEL: 409,
      RETRY_REQUIRED: 409,
    };
    const status = statuses[message] ?? 500;
    return NextResponse.json(
      { error: status === 500 ? "CANCEL_FAILED" : message },
      { status },
    );
  }
}
