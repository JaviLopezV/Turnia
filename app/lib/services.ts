import "server-only";
import { z } from "zod";
import { methods } from "./agenda";
import { nonMedical, allowedBusiness } from "./sectors";
import { prisma } from "./prisma";
import { currentAcceptance } from "./legal";
import { lock, audit } from "./protection";

export function parseService(data: unknown) {
  const p = z
    .object({
      title: z.string().trim().min(2).max(90).refine(nonMedical),
      minutes: z.coerce.number().int().min(5).max(480),
      capacity: z.coerce.number().int().min(1).max(500),
      payment: z.enum(methods),
      amount: z.string().regex(/^\d{1,6}(\.\d{1,2})?$/),
    })
    .safeParse(data);
  if (!p.success) return null;
  const { amount, ...service } = p.data;
  const cents = ["Gratis", "Bono", "Cuota"].includes(service.payment)
    ? 0
    : Math.round(Number(amount) * 100);
  if (
    !cents &&
    ["En el centro", "Transferencia", "Bizum"].includes(service.payment)
  )
    return null;
  return { ...service, cents };
}

export async function createStaffService(
  sessionId: string,
  businessId: string,
  data: unknown,
) {
  const service = parseService(data);
  if (!service) return false;
  return prisma.$transaction(async (tx) => {
    await lock(tx, businessId);
    const member = await tx.teamMember.findFirst({
      where: {
        businessId,
        enabled: true,
        permissions: { has: "services" },
        customer: {
          sessions: { some: { id: sessionId, expires: { gt: new Date() } } },
        },
        business: { suspendedAt: null, acceptances: currentAcceptance },
      },
      select: {
        id: true,
        business: { select: { slug: true, sector: true, name: true } },
      },
    });
    if (!member || !allowedBusiness(member.business)) return false;
    const row = await tx.service.create({ data: { businessId, ...service } });
    await audit(tx, businessId, "TEAM_SERVICE", row.id, undefined, member.id);
    return true;
  });
}
