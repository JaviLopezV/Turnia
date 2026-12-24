import "server-only";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "./auth";

export async function requireBoUser(locale: string) {
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/${locale}/login`);
  const { id, name, role } = session.user;
  if (role !== "ADMIN" && role !== "SUPERADMIN") redirect(`/${locale}`);
  return { userId: id, name, role };
}
