import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authOptions } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { rateLimitOr429 } from "@/app/lib/rateLimit";

const schema = z.object({
  currentPassword: z.string().min(1).max(1024),
  newPassword: z
    .string()
    .min(8)
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const limited = await rateLimitOr429(req, {
    key: `account:password:${userId}`,
    limit: 5,
    windowMs: 10 * 60 * 1000,
  });
  if (limited) return limited;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.disabled || user.deleted) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    if (
      !user.password ||
      !(await bcrypt.compare(parsed.data.currentPassword, user.password))
    ) {
      return NextResponse.json(
        { error: "INVALID_CURRENT_PASSWORD" },
        { status: 400 },
      );
    }
    const password = await bcrypt.hash(parsed.data.newPassword, 10);
    // Avoid overwriting a concurrent password reset or account deactivation.
    const result = await prisma.user.updateMany({
      where: {
        id: userId,
        password: user.password,
        disabled: false,
        deleted: false,
      },
      data: { password, resetTokenHash: null, resetTokenExp: null },
    });
    if (!result.count)
      return NextResponse.json({ error: "CHANGE_FAILED" }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "CHANGE_FAILED" }, { status: 500 });
  }
}
