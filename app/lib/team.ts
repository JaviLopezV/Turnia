import { assignmentConflict } from "./availability";
import "server-only";
import { z } from "zod";
import { prisma } from "./prisma";
import { lock, audit } from "./protection";

import { currentAcceptance } from "./legal";
import { nonMedical } from "./sectors";
import { rights, canManageSlot } from "./team-rights";
export const memberInput = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email().max(254),
  role: z.enum(["MANAGER", "EMPLOYEE"]),
  serviceIds: z.array(z.string()).default([]),
  permissions: z
    .array(z.enum(Object.keys(rights) as [string, ...string[]]))
    .max(Object.keys(rights).length),
});

export async function administer(
  sessionHash: string,
  businessId: string,
  intent: string,
  id: string,
  input: unknown,
) {
  return prisma.$transaction(async (tx) => {
    await lock(tx, businessId);
    const business = await tx.business.findFirst({
      where: {
        id: businessId,
        sessionHash,
        expires: { gt: new Date() },
        suspendedAt: null,
      },
      select: { id: true, email: true },
    });
    if (!business) return null;
    if (intent === "visibility") {
      const showProfessionals = input === true;
      await tx.business.update({
        where: { id: businessId },
        data: { showProfessionals },
      });
      await audit(
        tx,
        businessId,
        showProfessionals ? "TEAM_SHOW" : "TEAM_HIDE",
        "",
      );
      return { email: null };
    }
    const expires = new Date(Date.now() + 72 * 3600000);
    const where = { businessId, id };
    const member = await tx.teamMember.findFirst({ where });
    if (intent === "assign") {
      const slotId = z.string().min(1).safeParse(input);
      if (!slotId.success || (id && (!member?.enabled || !member.customerId)))
        return null;
      const slot = await tx.slot.findFirst({
        where: { businessId, id: slotId.data },
      });
      if (
        !slot ||
        (await assignmentConflict(
          tx,
          businessId,
          id || null,
          slot.serviceId,
          [slot],
          slot.id,
        ))
      )
        return null;
      const updated = await tx.slot.updateMany({
        where: { id: slotId.data, businessId, start: { gt: new Date() } },
        data: { memberId: id || null },
      });
      if (!updated.count) return null;
      await audit(
        tx,
        businessId,
        "TEAM_ASSIGN",
        JSON.stringify([slotId.data, id]),
      );
      return { email: null };
    }
    if (intent === "invite" || intent === "edit") {
      const parsed = memberInput.safeParse(input);
      if (
        !parsed.success ||
        (intent === "invite" &&
          business.email.toLowerCase() === parsed.data.email)
      )
        return null;
      const data = parsed.data;
      if (data.serviceIds.length) {
        if (
          (await tx.service.count({
            where: { businessId, id: { in: data.serviceIds } },
          })) !== data.serviceIds.length
        )
          return null;
        if (
          member &&
          (await tx.slot.findFirst({
            where: {
              businessId,
              memberId: id,
              end: { gt: new Date() },
              serviceId: { notIn: data.serviceIds },
            },
          }))
        )
          return null;
      }
      if (intent === "invite") {
        if (
          await tx.teamMember.findFirst({
            where: { businessId, email: data.email },
          })
        )
          return null;
        const created = await tx.teamMember.create({
          data: { ...data, businessId, expires },
        });
        await audit(tx, businessId, "TEAM_INVITE", created.id);
        return { email: data.email };
      }
      if (!member || member.email !== data.email) return null;
      await tx.teamMember.update({ where, data });
      await audit(
        tx,
        businessId,
        "TEAM_EDIT",
        JSON.stringify([id, data.role, data.permissions]),
      );
      return { email: null };
    }
    if (!member) return null;
    if (intent === "disable")
      await tx.businessCode.updateMany({
        where: {
          email: business.email,
          purpose: { in: ["transfer", "handover:" + businessId] },
          payload: { path: ["memberId"], equals: id },
        },
        data: { codeHash: null, payload: {} },
      });
    const resend = intent === "resend" && !member.customerId;
    if (
      !resend &&
      intent !== "disable" &&
      !(intent === "enable" && member.customerId)
    )
      return null;
    await tx.teamMember.update({
      where,
      data: { enabled: intent !== "disable", ...(resend ? { expires } : {}) },
    });
    await audit(tx, businessId, "TEAM_" + intent.toUpperCase(), id);
    return { email: resend ? member.email : null };
  });
}

export async function acceptInvite(
  sessionId: string,
  businessId: string,
  id: string,
) {
  return prisma.$transaction(async (tx) => {
    await lock(tx, businessId);
    const now = new Date();
    const session = await tx.customerSession.findFirst({
      where: { id: sessionId, expires: { gt: now } },
      include: { customer: { select: { email: true } } },
    });
    if (!session) return false;
    const result = await tx.teamMember.updateMany({
      where: {
        businessId,
        id,
        customerId: null,
        email: session.customer.email,
        enabled: true,
        expires: { gt: now },
        business: { suspendedAt: null },
      },
      data: { customerId: session.customerId, expires: now },
    });
    if (result.count)
      await audit(tx, businessId, "TEAM_ACCEPT", id, undefined, id);
    return !!result.count;
  });
}

export async function setAvailability(
  sessionId: string,
  businessId: string,
  id: string,
  open: boolean,
) {
  return prisma.$transaction(async (tx) => {
    await lock(tx, businessId);
    const member = await tx.teamMember.findFirst({
      where: {
        businessId,
        enabled: true,
        permissions: { has: "availability" },
        customer: {
          sessions: { some: { id: sessionId, expires: { gt: new Date() } } },
        },
        business: { suspendedAt: null, acceptances: currentAcceptance },
      },
      select: { id: true, permissions: true },
    });
    if (!member) return false;
    const slot = await tx.slot.findFirst({
      where: { businessId, id },
      include: {
        service: true,
        member: { select: { enabled: true, customerId: true } },
      },
    });
    if (!slot || !canManageSlot(member, slot.memberId)) return false;
    if (
      open &&
      (!nonMedical(slot.service.title) ||
        (slot.member && (!slot.member.enabled || !slot.member.customerId)))
    )
      return false;
    const result = await tx.slot.updateMany({
      where: { businessId, id, open: !open, start: { gt: new Date() } },
      data: { open },
    });
    if (!result.count) return false;
    await audit(
      tx,
      businessId,
      open ? "TEAM_OPEN" : "TEAM_CLOSE",
      id,
      undefined,
      member.id,
    );
    return true;
  });
}
