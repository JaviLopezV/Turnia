import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import { prisma } from "./prisma";
export const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export async function revokeOwnerSession(token: string) {
  await prisma.business.updateMany({
    where: { sessionHash: digest(token) },
    data: { sessionHash: null, expires: null },
  });
}

export async function owner() {
  const token = (await cookies()).get("agenda-owner")?.value;
  if (!token) return null;
  return prisma.business.findFirst({
    where: { sessionHash: digest(token), expires: { gt: new Date() } },
    select: {
      id: true,
      name: true,
      sector: true,
      slug: true,
      contact: true,
      showProfessionals: true,
    },
  });
}
