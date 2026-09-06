import { NextResponse } from "next/server";
import { reserveClass } from "@/app/lib/bookings";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;

  if (!session || !userId) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const sessionId =
    typeof body?.sessionId === "string" ? body.sessionId.trim() : "";

  if (!sessionId) {
    return NextResponse.json({ error: "MISSING_SESSION_ID" }, { status: 400 });
  }

  try {
    const booking = await reserveClass(sessionId, userId);

    return NextResponse.json({ booking }, { status: 201 });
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
      { error: status === 500 ? "BOOK_FAILED" : message },
      { status },
    );
  }
}
