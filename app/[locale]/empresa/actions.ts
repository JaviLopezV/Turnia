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
import { audit, change, lock, rules, riskNotice } from "@/app/lib/protection";
import { notifyReservation } from "@/app/lib/guest-mail";
import { publish, sectors, methods } from "@/app/lib/agenda";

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
  const formPath = panel + (data.intent === "signup" ? "/registro" : "/acceso");
  const parsed = login.safeParse(data);
  if (await limited("empresa")) redirect(formPath + "?msg=limit");
  if (!parsed.success) redirect(formPath + "?msg=fields");
  const { email, password } = parsed.data;
  const token = randomBytes(32).toString("hex");
  const maxAge = 7 * 86400;
  const session = {
    sessionHash: digest(token),
    expires: new Date(Date.now() + maxAge * 1000),
  };
  if (data.intent === "signup") {
    const account = profile.extend({ slug }).safeParse(data);
    if (!account.success || data.risk !== "yes")
      redirect(formPath + "?msg=fields");
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await prisma.$transaction(async (tx) => {
      const created = await tx.business.createManyAndReturn({
        data: [{ ...account.data, email, password: passwordHash, ...session }],
        skipDuplicates: true,
      });
      if (created.length)
        await audit(
          tx,
          created[0].id,
          "POLICY",
          rules(created[0]) + " " + riskNotice,
        );
      return { count: created.length };
    });
    if (!result.count) redirect(formPath + "?msg=taken");
  } else {
    const business = await prisma.business.findUnique({ where: { email } });
    if (!business || !(await bcrypt.compare(password, business.password)))
      redirect(formPath + "?msg=login");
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
    case "policy": {
      const int = (min: number, max: number) =>
        z.coerce.number().int().min(min).max(max);
      const result = z
        .object({
          maxActive: int(1, 50),
          maxDaily: int(1, 20),
          leadHours: int(0, 168),
          cancelHours: int(0, 168),
          reviewAfter: int(1, 20),
          terms: z.string().trim().max(500),
          ack: z.literal("yes"),
        })
        .safeParse(data);
      if (!result.success) redirect(invalid);
      const {
        maxActive,
        maxDaily,
        leadHours,
        cancelHours,
        reviewAfter,
        terms,
      } = result.data;
      await prisma.$transaction(async (tx) => {
        await lock(tx, businessId);
        const updated = await tx.business.update({
          where: { id: businessId },
          data: {
            maxActive,
            maxDaily,
            leadHours,
            cancelHours,
            reviewAfter,
            terms,
            review: data.review === "yes",
            reminders: data.reminders === "yes",
            revision: { increment: 1 },
          },
        });
        await audit(
          tx,
          businessId,
          "POLICY",
          rules(updated) +
            " Recordatorios: " +
            (updated.reminders ? "sí" : "no") +
            ". Riesgo de inasistencia aceptado.",
        );
      });
      break;
    }
    default: {
      const action = String(data.intent);
      const r = await change(businessId, id, action);
      if (!r) redirect(panel + "?msg=conflict");
      if (["CONFIRMED", "DECLINED", "CANCELED"].includes(action)) {
        try {
          await notifyReservation(id);
        } catch {
          redirect(panel + "?msg=saved");
        }
      }
      if (data.history === "1") redirect(panel + "?history=1&msg=ok");
    }
  }
  redirect(panel + "?msg=ok");
}
