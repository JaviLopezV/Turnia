"use server";
import {
  accepts,
  legalVersion,
  evidence,
  currentAcceptance,
} from "@/app/lib/legal";
import { nonMedical, allowedBusiness } from "@/app/lib/sectors";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";
import { digest, owner } from "@/app/lib/owner";
import { rateLimitOr429 } from "@/app/lib/rateLimit";
import { audit, change, lock, rules } from "@/app/lib/protection";
import { googleEnabled } from "@/app/lib/customer";
import {
  ownerMaxAge as maxAge,
  googleTicketKey,
  pendingBusinessGoogle,
  linkBusinessGoogle,
  registerBusinessGoogle,
  ownerSession,
} from "@/app/lib/business-google";
import {
  type Signup,
  issueCode,
  pendingCode,
  redeemCode,
} from "@/app/lib/business-codes";
import { mail, notifyReservation } from "@/app/lib/guest-mail";
import { profile } from "@/app/lib/business-profile";
import { isMode, validDay } from "@/app/lib/owner-calendar";
import { previewSchedule, publish, methods } from "@/app/lib/agenda";

import { getLocale } from "next-intl/server";
const label = z.string().trim().min(2).max(90);
const email = z.string().trim().email().max(254).toLowerCase();
const slug = z
  .string()
  .max(60)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const passwordSchema = z
  .string()
  .min(10)
  .refine((v) => Buffer.byteLength(v) <= 72);
const options = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

async function paths() {
  const locale = await getLocale();
  const panel = "/" + locale + "/empresa";
  const routes = {
    signup: panel + "/verificar",
    recover: panel + "/restablecer",
  };
  const start = { signup: panel + "/registro", recover: panel + "/recuperar" };
  return { locale, panel, routes, start };
}
async function limited(key: string) {
  return rateLimitOr429(
    new NextRequest("https://agenda.local", { headers: await headers() }),
    { key, limit: 20, windowMs: 600000 },
  );
}

async function sendCode(
  address: string,
  payload: Parameters<typeof issueCode>[1],
  previous?: string,
): Promise<never> {
  const { locale, routes, start } = await paths();
  const purpose = payload.purpose;
  const target = routes[purpose];
  const issued = await issueCode(address, payload);
  if (!issued) redirect((previous ? target : start[purpose]) + "?msg=throttle");
  const jar = await cookies();
  const signup = purpose === "signup";
  try {
    if (payload.purpose === "signup" || payload.businessId) {
      const title =
        locale === "en"
          ? signup
            ? "Verify your business email"
            : "Reset your password"
          : locale === "ca"
            ? signup
              ? "Confirma el correu del negoci"
              : "Restableix la contrasenya"
            : signup
              ? "Confirma el correo de tu negocio"
              : "Restablece tu contraseña";
      await mail(
        address,
        "BookMyHour · " + title,
        locale === "en"
          ? `${title} using this code: ${issued.code}\n\nExpires in 10 minutes. Do not share it. Ignore this message if you did not request it.`
          : locale === "ca"
            ? `${title} amb aquest codi: ${issued.code}\n\nCaduca en 10 minuts. No el comparteixis. Si no l’has demanat, ignora el missatge.`
            : `${title} con este código: ${issued.code}\n\nCaduca en 10 minutos. No lo compartas con nadie. Si no has solicitado este cambio, ignora el mensaje.`,
      );
    }
  } catch {
    await prisma.businessCode.deleteMany({
      where: { id: digest(issued.nonce) },
    });
    redirect((previous ? target : start[purpose]) + "?msg=mail");
  }
  if (previous)
    await prisma.businessCode.updateMany({
      where: { id: digest(previous), purpose },
      data: { codeHash: null, payload: {} },
    });
  jar.set("agenda-" + purpose, issued.nonce, { ...options, maxAge: 600 });
  redirect(target + "?msg=issued");
}

export async function access(form: FormData) {
  const { panel, start, locale } = await paths();

  const data = Object.fromEntries(form);
  const intent = data.intent;
  const google = intent === "googleSignup" || intent === "googleLink";
  const signup = intent === "signup" || intent === "googleSignup";
  const path = signup
    ? start.signup
    : intent === "recover"
      ? start.recover
      : panel + "/acceso";
  const formPath = path + (google ? "?google=1&msg=" : "?msg=");
  if (await limited("empresa")) redirect(formPath + "limit");
  const jar = await cookies();
  const ticket =
    google && googleEnabled
      ? await pendingBusinessGoogle(jar.get(googleTicketKey)?.value ?? "")
      : null;
  if (google && (!ticket || signup === !!ticket.businessId))
    redirect(path + "?msg=expired");
  const parsed = email.safeParse(ticket?.email ?? data.email);
  if (!parsed.success) redirect(formPath + "fields");
  const address = parsed.data;
  if (intent === "recover") {
    const b = await prisma.business.findUnique({
      where: { email: address },
      select: { id: true, password: true },
    });
    return sendCode(address, {
      purpose: "recover",
      businessId: b?.id ?? null,
      version: b ? digest(b.password) : null,
    });
  }
  // Google-only signups have no usable password until the owner sets one via email recovery.
  const password = passwordSchema.safeParse(
    ticket && signup && !data.password
      ? randomBytes(32).toString("hex")
      : data.password,
  );
  if (!password.success) redirect(formPath + "fields");
  if (signup) {
    const account = profile.and(z.object({ slug })).safeParse(data);
    if (!accepts(data)) redirect(formPath + "legal");
    if (
      !account.success ||
      !allowedBusiness(account.data) ||
      data.risk !== "yes"
    )
      redirect(formPath + "fields");
    if (
      await prisma.business.findFirst({
        where: { OR: [{ email: address }, { slug: account.data.slug }] },
        select: { id: true },
      })
    )
      redirect(formPath + "taken");
    const payload: Signup = {
      purpose: "signup",
      ...account.data,
      version: legalVersion,
      locale: locale === "en" || locale === "ca" ? locale : "es",
      password: await bcrypt.hash(password.data, 12),
    };
    if (!ticket) return sendCode(address, payload);
    if (!ticket.authoritative) {
      return sendCode(address, { ...payload, googleId: ticket.googleId });
    }
    const token = randomBytes(32).toString("hex");
    const result = await registerBusinessGoogle(
      ticket,
      payload,
      ownerSession(token),
    );
    if (!result) redirect(path + "?msg=expired");
    if (result.status === "taken") redirect(formPath + "taken");
    return welcome(result, token, locale, panel);
  }
  if (ticket) {
    const token = randomBytes(32).toString("hex");
    if (!(await linkBusinessGoogle(ticket, password.data, ownerSession(token))))
      redirect(formPath + "login");
    jar.delete(googleTicketKey);
    jar.set("agenda-owner", token, { ...options, maxAge });
    redirect(panel + "?msg=linked");
  }
  if (intent !== "login") redirect(formPath + "fields");
  const b = await prisma.business.findUnique({ where: { email: address } });
  if (!b || !(await bcrypt.compare(password.data, b.password)))
    redirect(formPath + "login");
  const token = randomBytes(32).toString("hex");
  const updated = await prisma.business.updateMany({
    where: { id: b.id, password: b.password },
    data: {
      sessionHash: digest(token),
      expires: new Date(Date.now() + maxAge * 1000),
    },
  });
  if (!updated.count) redirect(formPath + "login");
  (await cookies()).set("agenda-owner", token, { ...options, maxAge });
  redirect(panel);
}

export async function confirmAccount(form: FormData) {
  const { panel, start, routes, locale } = await paths();

  const purpose = form.get("purpose");
  if (purpose !== "signup" && purpose !== "recover")
    redirect(panel + "/acceso");
  const jar = await cookies();
  const key = "agenda-" + purpose;
  const nonce = jar.get(key)?.value;
  const target = routes[purpose];
  if (!nonce) redirect(start[purpose] + "?msg=expired");
  if (await limited("empresa-code")) redirect(target + "?msg=limit");
  if (form.get("intent") === "resend") {
    const current = await pendingCode(nonce, purpose);
    if (!current) redirect(start[purpose] + "?msg=expired");
    return sendCode(current.email, current.payload, nonce);
  }
  const code = String(form.get("code"));
  if (!/^\d{6}$/.test(code)) redirect(target + "?msg=wrong");
  const token = randomBytes(32).toString("hex");
  const password = passwordSchema.safeParse(form.get("password"));
  if (
    purpose === "recover" &&
    (!password.success || password.data !== form.get("repeat"))
  )
    redirect(target + "?msg=password");
  const result = await redeemCode(
    nonce,
    code,
    purpose === "recover"
      ? {
          purpose,
          password: await bcrypt.hash(
            passwordSchema.parse(form.get("password")),
            12,
          ),
        }
      : {
          purpose,
          sessionHash: digest(token),
          expires: new Date(Date.now() + maxAge * 1000),
        },
  );
  if (!result) redirect(target + "?msg=wrong");
  jar.delete(key);
  if (result.status === "reset") redirect(panel + "/acceso?msg=changed");
  if (result.status === "taken") redirect(start.signup + "?msg=taken");
  return welcome(result, token, locale, panel);
}

async function welcome(
  result: { email: string; slug: string },
  token: string,
  locale: string,
  panel: string,
) {
  const jar = await cookies();
  jar.delete(googleTicketKey);
  jar.set("agenda-owner", token, { ...options, maxAge });
  try {
    const base = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL;
    await mail(
      result.email,
      locale === "en"
        ? "Welcome to BookMyHour"
        : locale === "ca"
          ? "Benvingut a BookMyHour"
          : "BookMyHour · Bienvenido a BookMyHour",
      [
        locale === "en"
          ? "Your schedule is active. Create your first service and publish slots before sharing your link."
          : locale === "ca"
            ? "L’agenda està activa. Crea el primer servei i publica horaris abans de compartir l’enllaç."
            : "Tu agenda está activa. Crea tu primer servicio y publica tus horarios antes de compartir el enlace.",
        new URL(panel, base).href,
        new URL("/" + locale + "/reservar/" + result.slug, base).href,
      ].join("\n\n"),
    );
  } catch {
    redirect(panel + "?msg=welcomeFailed");
  }
  redirect(panel + "?msg=activated");
}
function readSeries(form: FormData) {
  const data = Object.fromEntries(form);
  return series.safeParse({
    ...data,
    local: data.local ?? String(data.date) + "T" + String(data.time),
  });
}
const series = z.object({
  id: z.string().min(1).max(100),
  local: z.iso
    .datetime({ local: true, precision: -1 })
    .refine((v) => v.length === 16),
  weeks: z.coerce.number().int().min(1).max(12),
  count: z.coerce.number().int().min(1).max(12),
});

export async function preview(form: FormData) {
  const b = await owner();
  const parsed = readSeries(form);
  if (!b || !parsed.success) return false;
  const { id, local, weeks, count } = parsed.data;
  return previewSchedule(b.id, id, local, weeks, count);
}

export async function manage(form: FormData) {
  const { panel, locale } = await paths();

  const b = await owner();
  if (!b) redirect(panel);
  const businessId = b.id;
  const data = Object.fromEntries(form);
  const id = String(data.id);
  const fromClients =
    data.source === "clientes" &&
    ["BLOCK", "UNBLOCK"].includes(String(data.intent));
  const tab = fromClients
    ? "clientes"
    : (new Map([
        ["profile", "perfil"],
        ["service", "servicios"],
        ["publish", "horarios"],
        ["policy", "politicas"],
      ]).get(String(data.intent)) ??
      (data.history === "1" ? "historial" : "turnos"));
  const context = new URLSearchParams({ tab });
  if (fromClients) context.set("client", id);
  if (tab === "turnos" || tab === "historial" || tab === "horarios") {
    if (typeof data.page === "string" && /^[1-9]\d{0,4}$/.test(data.page))
      context.set("page", data.page);
    if (validDay(data.day)) context.set("day", data.day);
    if (isMode(data.view)) context.set("view", data.view);
    if (typeof data.filter === "string" && data.filter.length <= 100)
      context.set("filter", data.filter);
  }
  const resultPath = panel + "?" + context + "&msg=";
  const invalid = resultPath + "invalid";
  if (
    ["service", "open", "publish", "CONFIRMED"].includes(String(data.intent))
  ) {
    const activeBusiness = await prisma.business.findFirst({
      where: { id: businessId, acceptances: currentAcceptance },
      select: { terms: true },
    });
    if (
      !activeBusiness ||
      !allowedBusiness(b) ||
      !nonMedical(activeBusiness.terms)
    )
      redirect(panel + "?tab=turnos");
  }
  switch (data.intent) {
    case "acceptLegal": {
      if (!accepts(data) || !allowedBusiness(b))
        redirect(panel + "?tab=perfil&msg=legal");
      const account = await prisma.business.findUniqueOrThrow({
        where: { id: businessId },
        select: {
          email: true,
          name: true,
          slug: true,
          sector: true,
          contact: true,
        },
      });
      await prisma.legalAcceptance.createMany({
        data: [{ businessId, ...evidence(locale, account.email, account) }],
        skipDuplicates: true,
      });
      redirect(panel + "?tab=perfil&msg=ok");
    }
    case "logout":
      await prisma.business.update({
        where: { id: businessId },
        data: { sessionHash: null, expires: null },
      });
      (await cookies()).delete("agenda-owner");
      redirect("/" + locale);
    case "profile": {
      const p = profile.safeParse(data);
      if (!p.success) redirect(invalid);
      await prisma.business.update({ where: { id: businessId }, data: p.data });
      break;
    }
    case "service": {
      const p = z
        .object({
          title: label.refine(nonMedical),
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
      const p = readSeries(form);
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
        redirect(resultPath + "overlap");
      redirect(
        panel +
          "?tab=turnos&view=day&day=" +
          p.data.local.slice(0, 10) +
          "&msg=ok",
      );
    }
    case "close":
    case "open":
      if (data.intent === "open") {
        const slot = await prisma.slot.findFirst({
          where: { businessId, id },
          include: { service: true },
        });
        if (!slot || !nonMedical(slot.service.title)) redirect(invalid);
      }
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
          terms: z.string().trim().max(500).refine(nonMedical),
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
      if (!r) redirect(resultPath + "conflict");
      if (["CONFIRMED", "DECLINED", "CANCELED"].includes(action)) {
        try {
          await notifyReservation(id);
        } catch {
          redirect(resultPath + "saved");
        }
      }
    }
  }
  redirect(resultPath + "ok");
}

// Retention can remove the last reservation while an independent block remains.
export async function releaseBlock(form: FormData) {
  const { panel } = await paths();
  const b = await owner();
  if (!b) redirect(panel);
  const email = String(form.get("email"));
  const ok = await prisma.$transaction(async (tx) => {
    await lock(tx, b.id);
    const where = { businessId: b.id, email };
    if (
      await tx.reservation.count({
        where: { email, slot: { businessId: b.id } },
      })
    )
      return false;
    const removed = await tx.guestBlock.deleteMany({ where });
    if (removed.count) await audit(tx, b.id, "UNBLOCK", email);
    return !!removed.count;
  });
  redirect(panel + "?tab=clientes&msg=" + (ok ? "ok" : "conflict"));
}
