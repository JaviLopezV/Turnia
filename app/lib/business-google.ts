import "server-only";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "./prisma";
import { hash } from "./protection";
import {
  createBusiness,
  type Signup,
  type OwnerSession,
} from "./business-codes";

export const googleTicketKey = "turnia-business-google";
export const ownerMaxAge = 7 * 86400;
export function ownerSession(token: string): OwnerSession {
  return {
    sessionHash: hash(token),
    expires: new Date(Date.now() + ownerMaxAge * 1000),
  };
}

const identity = z.object({
  googleId: z.string().min(1).max(255),
  businessId: z.string().nullable(),
  authoritative: z.boolean(),
});

export async function beginBusinessGoogle(
  email: string,
  googleId: string,
  hostedDomain?: string,
) {
  const token = randomBytes(32).toString("hex");
  const login = await prisma.business.updateMany({
    where: { googleId, email },
    data: ownerSession(token),
  });
  if (login.count) return { kind: "login" as const, token };
  // Never attach an identity by email alone, or transfer an existing Google subject.
  const matches = await prisma.business.findMany({
    where: { OR: [{ email }, { googleId }] },
    select: { id: true, googleId: true },
  });
  if (matches.some((row) => row.googleId)) return null;
  const existing = matches[0];
  const payload = identity.parse({
    googleId,
    businessId: existing?.id ?? null,
    authoritative: email.endsWith("@gmail.com") || !!hostedDomain,
  });
  await prisma.businessCode.create({
    data: {
      id: hash(token),
      email,
      purpose: "google",
      payload,
      expires: new Date(Date.now() + 600000),
    },
  });
  return { kind: existing ? ("link" as const) : ("signup" as const), token };
}

export async function pendingBusinessGoogle(token: string) {
  if (!token) return null;
  const row = await prisma.businessCode.findFirst({
    where: { id: hash(token), purpose: "google", expires: { gt: new Date() } },
    select: { id: true, email: true, payload: true },
  });
  if (!row) return null;
  const parsed = identity.safeParse(row.payload);
  return parsed.success
    ? { id: row.id, email: row.email, ...parsed.data }
    : null;
}

type Ticket = NonNullable<Awaited<ReturnType<typeof pendingBusinessGoogle>>>;
function activeTicket(ticket: Ticket) {
  return {
    id: ticket.id,
    email: ticket.email,
    purpose: "google",
    expires: { gt: new Date() },
  };
}

export async function linkBusinessGoogle(
  ticket: Ticket,
  password: string,
  session: OwnerSession,
) {
  if (!ticket.businessId) return false;
  const where = { id: ticket.businessId, email: ticket.email, googleId: null };
  const account = await prisma.business.findFirst({
    where,
    select: { password: true },
  });
  if (!account || !(await bcrypt.compare(password, account.password)))
    return false;
  return prisma.$transaction(async (tx) => {
    if (
      !(await tx.businessCode.deleteMany({ where: activeTicket(ticket) })).count
    )
      return false;
    const changed = await tx.business.updateMany({
      where: { ...where, password: account.password },
      data: { googleId: ticket.googleId, ...session },
    });
    return changed.count === 1;
  });
}

export async function registerBusinessGoogle(
  ticket: Ticket,
  signup: Signup,
  session: OwnerSession,
) {
  if (ticket.businessId || !ticket.authoritative) return null;
  return prisma.$transaction(async (tx) => {
    if (
      !(await tx.businessCode.deleteMany({ where: activeTicket(ticket) })).count
    )
      return null;
    return createBusiness(
      tx,
      ticket.email,
      { ...signup, googleId: ticket.googleId },
      session,
    );
  });
}
