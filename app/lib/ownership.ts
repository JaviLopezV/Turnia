import "server-only";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { audit, hash, lock } from "./protection";
import { businessCodeMac, createCode } from "./business-codes";

const transfer = z.object({
  purpose: z.literal("transfer"),
  businessId: z.string(),
  memberId: z.string(),
  customerId: z.string(),
  binding: z.string(),
});
const approved = (businessId: string) => "handover:" + businessId;

export async function startTransfer(
  businessId: string,
  id: string,
  sessionHash: string,
) {
  const member = await prisma.teamMember.findFirst({
    where: {
      businessId,
      id,
      enabled: true,
      business: { sessionHash, expires: { gt: new Date() }, suspendedAt: null },
    },
    select: {
      customerId: true,
      email: true,
      business: { select: { email: true } },
    },
  });
  if (
    !member?.customerId ||
    (await prisma.business.findUnique({
      where: { email: member.email },
      select: { id: true },
    }))
  )
    return null;
  const issued = await createCode(member.business.email, {
    purpose: "transfer",
    businessId,
    memberId: id,
    customerId: member.customerId,
    binding: hash(sessionHash),
  });
  return issued
    ? { ...issued, email: member.business.email, target: member.email }
    : null;
}

export async function authorizeTransfer(
  businessId: string,
  memberId: string,
  sessionHash: string,
  nonce: string,
  code: string,
) {
  return prisma.$transaction(async (tx) => {
    await lock(tx, businessId);
    const id = hash(nonce);
    const now = new Date();
    const business = await tx.business.findFirst({
      where: {
        id: businessId,
        sessionHash,
        expires: { gt: now },
        suspendedAt: null,
      },
      select: { email: true },
    });
    if (!business) return false;
    const attempted = await tx.businessCode.updateMany({
      where: {
        id,
        email: business.email,
        purpose: "transfer",
        expires: { gt: now },
        attempts: { lt: 5 },
        codeHash: { not: null },
      },
      data: { attempts: { increment: 1 } },
    });
    if (!attempted.count) return false;
    const row = await tx.businessCode.findFirst({
      where: { id, codeHash: businessCodeMac(nonce, code) },
    });
    const data = transfer.safeParse(row?.payload);
    if (
      !data.success ||
      data.data.binding !== hash(sessionHash) ||
      data.data.businessId !== businessId ||
      data.data.memberId !== memberId
    )
      return false;
    await tx.businessCode.updateMany({
      where: {
        email: business.email,
        purpose: { in: ["transfer", approved(businessId)] },
      },
      data: { codeHash: null, payload: {} },
    });
    await tx.businessCode.update({
      where: { id },
      data: {
        purpose: approved(businessId),
        payload: data.data,
        expires: new Date(+now + 600000),
      },
    });
    await audit(tx, businessId, "TEAM_OFFER", memberId);
    return true;
  });
}

export async function cancelTransfer(businessId: string, sessionHash: string) {
  return prisma.$transaction(async (tx) => {
    await lock(tx, businessId);
    const b = await tx.business.findFirst({
      where: { id: businessId, sessionHash, expires: { gt: new Date() } },
      select: { email: true },
    });
    if (!b) return false;
    await tx.businessCode.updateMany({
      where: {
        email: b.email,
        purpose: { in: ["transfer", approved(businessId)] },
      },
      data: { codeHash: null, payload: {} },
    });
    await audit(tx, businessId, "TEAM_REVOKE", "");
    return true;
  });
}

export async function pendingTransfers(customerId: string) {
  const rows = await prisma.businessCode.findMany({
    where: {
      purpose: { startsWith: "handover:" },
      expires: { gt: new Date() },
      payload: { path: ["customerId"], equals: customerId },
    },
    select: { payload: true, id: true },
  });
  return rows.flatMap((row) => {
    const parsed = transfer.safeParse(row.payload);
    return parsed.success
      ? [{ memberId: parsed.data.memberId, offer: row.id }]
      : [];
  });
}

export async function takeOwnership(
  sessionId: string,
  businessId: string,
  memberId: string,
  offer: string,
  password: string,
) {
  if (password.length < 10 || Buffer.byteLength(password) > 72) return false;
  const valid = {
    id: offer,
    purpose: approved(businessId),
    expires: { gt: new Date() },
  };
  if (
    !(await prisma.businessCode.findFirst({
      where: valid,
      select: { id: true },
    }))
  )
    return false;
  const credential = await bcrypt.hash(password, 12);
  try {
    return await prisma.$transaction(async (tx) => {
      await lock(tx, businessId);
      const now = new Date();
      const row = await tx.businessCode.findFirst({
        where: { ...valid, expires: { gt: now } },
      });
      const parsed = transfer.safeParse(row?.payload);
      if (
        !row ||
        !parsed.success ||
        parsed.data.businessId !== businessId ||
        parsed.data.memberId !== memberId
      )
        return false;
      const member = await tx.teamMember.findFirst({
        where: {
          id: memberId,
          businessId,
          enabled: true,
          customerId: parsed.data.customerId,
          customer: {
            sessions: { some: { id: sessionId, expires: { gt: now } } },
          },
          business: {
            email: row.email,
            suspendedAt: null,
            expires: { gt: now },
          },
        },
        select: {
          email: true,
          customer: { select: { email: true } },
          business: { select: { sessionHash: true } },
        },
      });
      if (
        !member?.business.sessionHash ||
        member.customer?.email !== member.email ||
        hash(member.business.sessionHash) !== parsed.data.binding
      )
        return false;
      if (
        await tx.business.findUnique({
          where: { email: member.email },
          select: { id: true },
        })
      )
        return false;
      await tx.business.update({
        where: { id: businessId },
        data: {
          email: member.email,
          password: credential,
          sessionHash: null,
          expires: null,
          googleId: null,
        },
      });
      await tx.businessCode.update({
        where: { id: offer },
        data: { payload: {} },
      });
      await audit(
        tx,
        businessId,
        "TEAM_TRANSFER",
        memberId,
        undefined,
        memberId,
      );
      return true;
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    )
      return false;
    throw error;
  }
}
