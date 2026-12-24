"use server";

import { getLocale } from "next-intl/server";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { requireBoUser } from "@/app/lib/backoffice-auth";
import { setBusinessSuspension } from "@/app/lib/business-overview";

export async function moderateBusiness(slug: string, expectedSuspension: string | null) {
  const locale = await getLocale();
  const root = `/${locale}/bo`;
  const { userId, role } = await requireBoUser(locale);
  if (role !== "SUPERADMIN") redirect(root);

  const result = await setBusinessSuspension(userId, slug, expectedSuspension);
  if (result === "forbidden") redirect(`/${locale}/login`);
  if (result === "missing") notFound();

  const path = `${root}/negocios/${encodeURIComponent(slug)}`;
  revalidatePath(root);
  redirect(`${path}?moderation=${result}`);
}
