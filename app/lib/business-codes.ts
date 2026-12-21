import { legalVersion, evidence } from "./legal";
import { allowedBusiness } from "./sectors";
import "server-only";
import { createHmac, randomBytes, randomInt } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./prisma";
import { audit, hash, riskNotice, rules } from "./protection";

const pending = z.discriminatedUnion("purpose", [
  z.object({
    purpose: z.literal("signup"),
    googleId: z.string().optional(),
    version: z.string(),
    locale: z.enum(["es", "ca", "en"]),
    name: z.string(),
    sector: z.string(),
    contact: z.string(),
    slug: z.string(),
    password: z.string(),
  }),
  z.object({
    purpose: z.literal("recover"),
    businessId: z.string().nullable(),
    version: z.string().nullable(),
  }),
]);
type Payload = z.infer<typeof pending>;
export type Purpose = Payload["purpose"];
const mac = (nonce: string, code: string) =>
  createHmac("sha256", nonce).update(code).digest("hex");
export async function pendingCode(nonce: string, purpose: Purpose) {
  if (!nonce) return null;
  const row = await prisma.businessCode.findFirst({
    where: {
      id: hash(nonce),
      purpose,
      expires: { gt: new Date() },
      codeHash: { not: null },
    },
  });
  if (!row) return null;
  const parsed = pending.safeParse(row.payload);
  if (
    !parsed.success ||
    (parsed.data.purpose === "signup" && parsed.data.version !== legalVersion)
  )
    return null;
  return { email: row.email, payload: parsed.data };
}

export async function issueCode(email: string, payload: Payload) {
  const nonce = randomBytes(32).toString("hex");
  const code = randomInt(100000, 1000000).toString();
  const purpose = payload.purpose;
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM (SELECT pg_advisory_xact_lock(hashtext(${email}))) AS locked`;
    const now = Date.now();
    await tx.businessCode.deleteMany({
      where: { expires: { lte: new Date(now) } },
    });
    const recent = await tx.businessCode.findMany({
      where: { email, purpose },
      select: { createdAt: true },
    });
    if (recent.length >= 3 || recent.some((r) => +r.createdAt > now - 60000))
      return null;
    await tx.businessCode.create({
      data: {
        id: hash(nonce),
        email,
        purpose,
        payload,
        codeHash: mac(nonce, code),
        expires: new Date(now + 600000),
      },
    });
    return { nonce, code };
  });
}

export async function redeemCode(
  nonce: string,
  code: string,
  action:
    | { purpose: "signup"; sessionHash: string; expires: Date }
    | { purpose: "recover"; password: string },
) {
  const id = hash(nonce);
  return prisma.$transaction(async (tx) => {
    const attempted = await tx.businessCode.updateMany({
      where: {
        id,
        purpose: action.purpose,
        expires: { gt: new Date() },
        attempts: { lt: 5 },
        codeHash: { not: null },
      },
      data: { attempts: { increment: 1 } },
    });
    if (!attempted.count) return null;
    const row = await tx.businessCode.findFirst({
      where: { id, codeHash: mac(nonce, code) },
    });
    if (!row) return null;
    const parsed = pending.safeParse(row.payload);
    if (!parsed.success) return null;
    const data = parsed.data;
    await tx.businessCode.update({
      where: { id },
      data: { codeHash: null, payload: {} },
    });
    if (data.purpose === "recover" && action.purpose === "recover") {
      if (!data.businessId) return null;
      const current = await tx.business.findUnique({
        where: { id: data.businessId },
        select: { password: true },
      });
      if (!current || hash(current.password) !== data.version) return null;
      const changed = await tx.business.updateMany({
        where: {
          id: data.businessId,
          email: row.email,
          password: current.password,
        },
        data: { password: action.password, sessionHash: null, expires: null },
      });
      return changed.count ? { status: "reset" as const } : null;
    }
    if (data.purpose !== "signup" || action.purpose !== "signup") return null;
    return createBusiness(tx, row.email, data, action);
  });
}

export type Signup = Extract<Payload, { purpose: "signup" }>;
export type OwnerSession = { sessionHash: string; expires: Date };
export async function createBusiness(
  tx: Prisma.TransactionClient,
  address: string,
  data: Signup,
  action: OwnerSession,
) {
  if (data.version !== legalVersion || !allowedBusiness(data)) return null;
  const [business] = await tx.business.createManyAndReturn({
    data: [
      {
        name: data.name,
        slug: data.slug,
        sector: data.sector,
        contact: data.contact,
        password: data.password,
        googleId: data.googleId,
        email: address,
        sessionHash: action.sessionHash,
        expires: action.expires,
      },
    ],
    skipDuplicates: true,
  });
  if (!business) return { status: "taken" as const };
  await tx.legalAcceptance.create({
    data: {
      businessId: business.id,
      ...evidence(data.locale, address, business),
    },
  });
  await audit(tx, business.id, "POLICY", rules(business) + " " + riskNotice);
  return {
    status: "created" as const,
    email: business.email,
    slug: business.slug,
  };
}
