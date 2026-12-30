import "server-only";
import { cookies, headers } from "next/headers";
import { NextRequest } from "next/server";
import { randomBytes, randomInt, createHmac } from "node:crypto";
import { prisma } from "./prisma";
import { hash } from "./protection";
import { mail } from "./guest-mail";
import { rateLimitOr429 } from "./rateLimit";
import type { Prisma } from "@prisma/client";

export const sessionKey = "turnia-customer",
  codeKey = "turnia-check";
export const cookieOptions = {
  path: "/",
  secure: process.env.NODE_ENV === "production",
  httpOnly: true,
  sameSite: "lax" as const,
};
export const days = 30 * 86400;
const random = () => randomBytes(32).toString("hex");
export const googleEnabled = !!(
  process.env.GOOGLE_CLIENT_ID &&
  process.env.GOOGLE_CLIENT_SECRET &&
  process.env.NEXT_PUBLIC_SITE_URL
);
export async function customer() {
  const raw = (await cookies()).get(sessionKey)?.value;
  if (!raw) return null;
  const row = await prisma.customerSession.findFirst({
    where: { id: hash(raw), expires: { gt: new Date() } },
    select: {
      id: true,
      customer: {
        select: { id: true, name: true, email: true, calendarView: true },
      },
    },
  });
  return row ? { ...row.customer, sessionId: row.id } : null;
}
export async function limited(key: string, limit = 12) {
  return rateLimitOr429(
    new NextRequest("https://agenda.local", { headers: await headers() }),
    { key: "customer-" + key, limit, windowMs: 600000 },
  );
}
export async function beginSession(
  tx: Prisma.TransactionClient,
  customerId: string,
) {
  const raw = random();
  await tx.customerSession.create({
    data: {
      id: hash(raw),
      customerId,
      expires: new Date(Date.now() + days * 1000),
    },
  });
  return raw;
}
export async function setSession(raw: string) {
  const jar = await cookies();
  for (const c of jar.getAll())
    if (c.name.startsWith("visit-") || c.name === codeKey) jar.delete(c.name);
  const previous = jar.get(sessionKey)?.value;
  if (previous)
    await prisma.customerSession.deleteMany({ where: { id: hash(previous) } });
  jar.set(sessionKey, raw, { ...cookieOptions, maxAge: days });
}
export async function logoutCustomer() {
  const jar = await cookies();
  const token = jar.get(sessionKey)?.value;
  if (token)
    await prisma.customerSession.deleteMany({ where: { id: hash(token) } });
  jar.delete(sessionKey);
  jar.delete(codeKey);
}
export function digestCode(nonce: string, code: string) {
  return createHmac("sha256", nonce).update(code).digest("hex");
}
export async function storeCustomerCode(data: Prisma.CustomerCodeCreateInput) {
  return prisma.$transaction(async (tx) => {
    // Serialize the limit check and insert, including requests from other instances.
    await tx.$queryRaw`SELECT 1 FROM (SELECT pg_advisory_xact_lock(hashtext(${data.email}))) AS locked`;
    const count = await tx.customerCode.count({
      where: { email: data.email, expires: { gt: new Date() } },
    });
    if (count >= 4) return false;
    await tx.customerCode.create({ data });
    return true;
  });
}

export async function sendCustomerCode(
  email: string,
  purpose: "signup" | "reset" | "delete" | "google" | "link",
  locale: string,
  googleId?: string,
) {
  const nonce = random(),
    id = hash(nonce),
    code = String(randomInt(100000, 1000000));
  const jar = await cookies();
  await prisma.customerCode.deleteMany({
    where: { expires: { lte: new Date() } },
  });
  await prisma.customerSession.deleteMany({
    where: { expires: { lte: new Date() } },
  });
  const stored = await storeCustomerCode({
    id,
    email,
    purpose,
    googleId,
    digest: digestCode(nonce, code),
    expires: new Date(Date.now() + 600000),
  });
  if (!stored) return false;
  const operation = {
    signup: ["Crear cuenta", "Create account", "Crear compte"],
    reset: [
      "Restablecer contraseña",
      "Reset password",
      "Restablir contrasenya",
    ],
    delete: ["Eliminar cuenta", "Delete account", "Eliminar compte"],
    link: ["Vincular Google", "Link Google", "Vincular Google"],
    google: ["Vincular Google", "Link Google", "Vincular Google"],
  }[purpose][locale === "en" ? 1 : locale === "ca" ? 2 : 0];
  const warning =
    locale === "en"
      ? "Expires in 10 minutes. Never share this code."
      : locale === "ca"
        ? "Caduca en 10 minuts. No el comparteixis."
        : "Caduca en 10 minutos. No lo compartas.";
  try {
    await mail(
      email,
      operation,
      operation + " · " + code + ". " + warning,
    );
  } catch {
    await prisma.customerCode.deleteMany({ where: { id } });
    return false;
  }
  jar.set(codeKey, nonce, { ...cookieOptions, maxAge: 600 });
  return true;
}
export async function consumeCode(
  tx: Prisma.TransactionClient,
  nonce: string,
  code: string,
) {
  const id = hash(nonce);
  const result = await tx.customerCode.updateMany({
    where: { id, attempts: { lt: 5 }, expires: { gt: new Date() } },
    data: { attempts: { increment: 1 } },
  });
  if (!result.count) return null;
  const row = await tx.customerCode.findUnique({ where: { id } });
  if (!row || row.digest !== digestCode(nonce, code)) return null;
  await tx.customerCode.delete({ where: { id } });
  return row;
}
