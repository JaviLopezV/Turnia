import type { ClassSession } from "@prisma/client";
import { updateBookableClass } from "@/app/lib/bookings";
import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;

  const s = await prisma.classSession.findUnique({
    where: { id },
  });

  if (!s) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  return NextResponse.json({ session: s });
}

export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;

  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;

  if (!session)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (role !== "ADMIN" && role !== "SUPERADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body)
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });

  const data: Partial<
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
  > = {};
  if (typeof body.title === "string") data.title = body.title;
  if (body.type !== undefined) {
    if (body.type !== "COMUN" && body.type !== "PRIVADA")
      return NextResponse.json({ error: "INVALID_TYPE" }, { status: 400 });
    data.type = body.type;
  }
  if (typeof body.instructor === "string" || body.instructor === null)
    data.instructor = body.instructor;
  if (typeof body.notes === "string" || body.notes === null)
    data.notes = body.notes;

  if (body.startsAt) {
    const d = new Date(body.startsAt);
    if (Number.isNaN(d.getTime()))
      return NextResponse.json({ error: "INVALID_STARTS_AT" }, { status: 400 });
    data.startsAt = d;
  }
  if (body.endsAt) {
    const d = new Date(body.endsAt);
    if (Number.isNaN(d.getTime()))
      return NextResponse.json({ error: "INVALID_ENDS_AT" }, { status: 400 });
    data.endsAt = d;
  }
  if (body.capacity !== undefined) {
    if (
      typeof body.capacity !== "number" ||
      !Number.isInteger(body.capacity) ||
      body.capacity < 1
    )
      return NextResponse.json({ error: "INVALID_CAPACITY" }, { status: 400 });
    data.capacity = body.capacity;
  }

  try {
    const updated = await updateBookableClass(id, data);
    return NextResponse.json({ session: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const statuses: Record<string, number> = {
      NOT_FOUND: 404,
      END_BEFORE_START: 400,
      INVALID_CAPACITY: 400,
      CAPACITY_BELOW_BOOKINGS: 409,
      TYPE_HAS_BOOKINGS: 409,
      OVERLAPPING_CLASS: 409,
      RETRY_REQUIRED: 409,
    };
    return NextResponse.json(
      { error: statuses[message] ? message : "UPDATE_FAILED" },
      { status: statuses[message] ?? 500 },
    );
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;

  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;

  if (!session)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (role !== "ADMIN" && role !== "SUPERADMIN")
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  await prisma.classSession.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
