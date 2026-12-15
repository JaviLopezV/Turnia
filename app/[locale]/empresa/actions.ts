"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";
import { digest, owner } from "@/app/lib/owner";
import { rateLimitOr429 } from "@/app/lib/rateLimit";
import { book, publish, sectors, methods } from "@/app/lib/agenda";

const panel = "/es/empresa";
const label = z.string().trim().min(2).max(90);
const email = z.string().trim().email().max(254).toLowerCase();
const slug = z
  .string()
  .max(60)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const profile = z.object({
  name: label,
  sector: z.enum(sectors),
  contact: label,
});
const login = z.object({
  email,
  password: z
    .string()
    .min(10)
    .refine((v) => Buffer.byteLength(v) <= 72),
});
async function limited(key: string) {
  return rateLimitOr429(
    new NextRequest("https://agenda.local", { headers: await headers() }),
    { key, limit: 20, windowMs: 600000 },
  );
}
export async function access(form: FormData) {
  const data = Object.fromEntries(form);
  const parsed = login.safeParse(data);
  if (await limited("empresa")) redirect(panel + "?msg=limit");
  if (!parsed.success) redirect(panel + "?msg=invalid");
  const { email, password } = parsed.data;
  const token = randomBytes(32).toString("hex");
  const maxAge = 7 * 86400;
  const session = {
    sessionHash: digest(token),
    expires: new Date(Date.now() + maxAge * 1000),
  };
  if (data.intent === "signup") {
    const account = profile.extend({ slug }).safeParse(data);
    if (!account.success) redirect(panel + "?msg=invalid");
    const result = await prisma.business.createMany({
      data: [
        {
          ...account.data,
          email,
          password: await bcrypt.hash(password, 12),
          ...session,
        },
      ],
      skipDuplicates: true,
    });
    if (!result.count) redirect(panel + "?msg=taken");
  } else {
    const business = await prisma.business.findUnique({ where: { email } });
    if (!business || !(await bcrypt.compare(password, business.password)))
      redirect(panel + "?msg=login");
    await prisma.business.update({ where: { id: business.id }, data: session });
  }
  (await cookies()).set("agenda-owner", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  redirect(panel);
}
export async function manage(form: FormData) {
  const b = await owner();
  if (!b) redirect(panel);
  const businessId = b.id;
  const data = Object.fromEntries(form);
  const id = String(data.id);
  const invalid = panel + "?msg=invalid";
  switch (data.intent) {
    case "logout":
      await prisma.business.update({
        where: { id: businessId },
        data: { sessionHash: null, expires: null },
      });
      (await cookies()).delete("agenda-owner");
      redirect("/es");
    case "profile": {
      const p = profile.safeParse(data);
      if (!p.success) redirect(invalid);
      await prisma.business.update({ where: { id: businessId }, data: p.data });
      break;
    }
    case "service": {
      const p = z
        .object({
          title: label,
          minutes: z.coerce.number().int().min(5).max(480),
          capacity: z.coerce.number().int().min(1).max(500),
          payment: z.enum(methods),
          amount: z.string().regex(/^\d{1,6}(\.\d{1,2})?$/),
        })
        .safeParse(data);
      if (!p.success) redirect(invalid);
      const { amount, ...service } = p.data;
      const cents = ["Gratis", "Bono", "Cuota"].includes(service.payment)
        ? 0
        : Math.round(Number(amount) * 100);
      if (
        !cents &&
        ["En el centro", "Transferencia", "Bizum"].includes(service.payment)
      )
        redirect(invalid);
      await prisma.service.create({ data: { businessId, ...service, cents } });
      break;
    }
    case "publish": {
      const p = z
        .object({
          local: z.iso
            .datetime({ local: true, precision: -1 })
            .refine((v) => v.length === 16),
          weeks: z.coerce.number().int().min(1).max(12),
          count: z.coerce.number().int().min(1).max(12),
        })
        .safeParse(data);
      if (!p.success) redirect(invalid);
      if (
        !(await publish(
          businessId,
          id,
          p.data.local,
          p.data.weeks,
          p.data.count,
        ))
      )
        redirect(panel + "?msg=overlap");
      break;
    }
    case "close":
    case "open":
      await prisma.slot.updateMany({
        where: { businessId, id },
        data: { open: data.intent === "open" },
      });
      break;
    case "remove":
      await prisma.slot.deleteMany({
        where: { businessId, id, open: false, reservations: { none: {} } },
      });
      break;
    case "cancel":
      await prisma.reservation.deleteMany({
        where: { id, slot: { businessId } },
      });
      break;
    case "paid":
    case "pending":
      await prisma.reservation.updateMany({
        where: { id, slot: { businessId } },
        data: { paid: data.intent === "paid" },
      });
      break;
    default:
      redirect(invalid);
  }
  redirect(panel + "?msg=ok");
}
export async function reserve(form: FormData) {
  const p = z
    .object({ slug, id: label, name: label, email })
    .safeParse(Object.fromEntries(form));
  if (!p.success) redirect("/es");
  const data = p.data;
  const path = "/es/reservar/" + data.slug;
  if (await limited("guest")) redirect(path + "?msg=limit");
  const success = await book(data.slug, data.id, data.name, data.email);
  if (success)
    (await cookies()).set("agenda-receipt", data.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 300,
      path,
    });
  redirect(
    path +
      (success ? "?confirmed=" + encodeURIComponent(data.id) : "?msg=full"),
  );
}
