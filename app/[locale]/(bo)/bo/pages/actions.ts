"use server";

import { prisma } from "@/app/lib/prisma";
import { z } from "zod";
import { requireBoUser } from "@/app/lib/backoffice-auth";
import { revalidatePath } from "next/cache";

const PageStatusSchema = z.enum(["ACTIVE", "UNDER_CONSTRUCTION", "INACTIVE"]);

export async function updatePageStatus(
  locale: string,
  path: string,
  formData: FormData,
) {
  await requireBoUser(locale);

  const status = String(formData.get("status") ?? "");
  const parsed = PageStatusSchema.safeParse(status);
  if (!parsed.success) return null;

  const updated = await prisma.page.upsert({
    where: { path },
    create: { path, status: parsed.data },
    update: { status: parsed.data },
    select: { status: true, updatedAt: true },
  });

  // refresca la lista del BO
  revalidatePath(`/${locale}/bo/pages`);

  return { status: updated.status, updatedAt: updated.updatedAt.toISOString() };
}
