"use server";
import bcrypt from "bcryptjs";
import { getLocale } from "next-intl/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";
import { hash } from "@/app/lib/protection";
import {
  customer,
  limited,
  logoutCustomer,
  sendCustomerCode,
  codeKey,
  consumeCode,
  beginSession,
  setSession,
} from "@/app/lib/customer";

export async function account(form: FormData) {
  const data = Object.fromEntries(form);
  const intent = String(data.intent);
  const root = "/" + (await getLocale());
  const home = root + "/cliente";
  const slug =
    typeof data.slug === "string" && /^[a-z0-9-]{1,60}$/.test(data.slug)
      ? data.slug
      : "";
  const back = slug ? root + "/reservar/" + slug : home;
  const url = (tab: string, msg = "") =>
    home +
    "?tab=" +
    tab +
    (msg ? "&msg=" + msg : "") +
    (slug ? "&slug=" + slug : "");
  const jar = await cookies();
  if (intent === "logout") {
    await logoutCustomer();
    redirect(home);
  }
  if (await limited("actions", 35)) redirect(url("", "limit"));
  const me = await customer();
  const name = z.string().trim().min(2).max(90).safeParse(data.name);
  const password = typeof data.password === "string" ? data.password : "";
  const valid = password.length >= 10 && Buffer.byteLength(password) <= 72;
  if (intent === "verify") {
    const nonce = jar.get(codeKey)?.value;
    if (!nonce) redirect(url("", "wrong"));
    const pending = await prisma.customerCode.findUnique({
      where: { id: hash(nonce) },
    });
    if (!pending) redirect(url("", "wrong"));
    const create = pending.purpose === "signup" || pending.purpose === "google";
    if (
      pending.purpose !== "delete" &&
      pending.purpose !== "link" &&
      (!valid || (create && (!name.success || data.accept !== "yes")))
    )
      redirect(url("verify", "fields"));
    const encoded =
      pending.purpose === "delete" || pending.purpose === "link"
        ? ""
        : await bcrypt.hash(password, 12);
    const result = await prisma.$transaction(async (tx) => {
      const row = await consumeCode(tx, nonce, String(data.code));
      if (!row) return null;
      const existing = await tx.customer.findUnique({
        where: { email: row.email },
      });
      if (row.purpose === "delete") {
        if (!existing || me?.id !== existing.id) return null;
        await tx.customerCode.deleteMany({ where: { email: row.email } });
        await tx.customer.delete({ where: { id: existing.id } });
        return "deleted";
      }
      if (me) return null;
      if (row.purpose === "reset") {
        if (!existing) return "missing";
        await tx.customer.update({
          where: { id: existing.id },
          data: { password: encoded },
        });
        await tx.customerSession.deleteMany({
          where: { customerId: existing.id },
        });
      } else if (existing) {
        if (row.purpose !== "link" || !row.googleId || existing.googleId)
          return "exists";
        await tx.customer.update({
          where: { id: existing.id },
          data: { googleId: row.googleId },
        });
      }
      if (!existing && row.purpose === "link") return "missing";
      const user =
        existing ??
        (await tx.customer.create({
          data: {
            email: row.email,
            name: name.data!,
            password: encoded,
            googleId: row.googleId,
          },
        }));
      await tx.customerCode.deleteMany({ where: { email: row.email } });
      return beginSession(tx, user.id);
    });
    if (!result) redirect(url("verify", "wrong"));
    jar.delete(codeKey);
    if (result === "deleted") {
      await logoutCustomer();
      redirect(url("", "deleted"));
    }
    if (result === "exists" || result === "missing") redirect(url("", result));
    await setSession(result);
    redirect(back);
  }
  if (!me) {
    const parsed = z
      .string()
      .trim()
      .email()
      .max(254)
      .toLowerCase()
      .safeParse(data.email);
    if (!parsed.success) redirect(url("", "fields"));
    const email = parsed.data;
    if (intent === "login") {
      if (!valid || (await limited("login", 10))) redirect(url("", "invalid"));
      const user = await prisma.customer.findUnique({ where: { email } });
      const ok = await bcrypt.compare(
        password,
        user?.password ??
          "$2b$12$BvQNM2ZnYZrEgykqxFKbZu1PgDsWGyKn9pFJVwt7V.5JBvMWiSdlK",
      );
      if (!user || !ok) redirect(url("", "invalid"));
      const raw = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Customer" WHERE id=${user.id} FOR UPDATE`;
        if (
          !(await tx.customer.findFirst({
            where: { id: user.id, password: user.password },
          }))
        )
          return null;
        return beginSession(tx, user.id);
      });
      if (!raw) redirect(url("", "invalid"));
      await setSession(raw);
      redirect(back);
    }
    if (intent === "signup" || intent === "recover") {
      if (
        (await limited("send", 6)) ||
        !(await sendCustomerCode(
          email,
          intent === "recover" ? "reset" : "signup",
          root.slice(1),
        ))
      )
        redirect(url(intent === "recover" ? "reset" : "signup", "mail"));
      redirect(url("verify", "sent"));
    }
    redirect(home);
  }
  if (intent === "delete") {
    if (!(await sendCustomerCode(me.email, "delete", root.slice(1))))
      redirect(url("security", "mail"));
    redirect(url("verify", "sent"));
  }
  if (intent === "profile") {
    const view = z.enum(["Día", "Semana", "Mes"]).safeParse(data.view);
    if (!name.success || !view.success) redirect(url("profile", "fields"));
    await prisma.customer.update({
      where: { id: me.id },
      data: { name: name.data, calendarView: view.data },
    });
    redirect(url("profile", "saved"));
  }
  if (intent === "password") {
    const user = await prisma.customer.findUniqueOrThrow({
      where: { id: me.id },
    });
    if (!valid || !(await bcrypt.compare(String(data.current), user.password)))
      redirect(url("security", "invalid"));
    const encoded = await bcrypt.hash(password, 12);
    await prisma.$transaction(async (tx) => {
      const changed = await tx.customer.updateMany({
        where: { id: me.id, password: user.password },
        data: { password: encoded },
      });
      if (!changed.count) return;
      await tx.customerCode.deleteMany({ where: { email: me.email } });
      await tx.customerSession.deleteMany({ where: { customerId: me.id } });
    });
    await logoutCustomer();
    redirect(url("", "changed"));
  }
  if (intent === "revoke") {
    await prisma.customerSession.deleteMany({
      where: { customerId: me.id, id: { not: me.sessionId } },
    });
    redirect(url("security", "saved"));
  }
  if (slug && (intent === "star" || intent === "unstar")) {
    const business = await prisma.business.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (business) {
      const pair = { customerId: me.id, businessId: business.id };
      if (intent === "star")
        await prisma.customerFavorite.upsert({
          where: { customerId_businessId: pair },
          create: pair,
          update: {},
        });
      else await prisma.customerFavorite.deleteMany({ where: pair });
    }
    if (data.from === "search") {
      const params = new URLSearchParams({ tab: "search" });
      if (typeof data.q === "string") params.set("q", data.q.slice(0, 160));
      if (data.free === "1") params.set("free", "1");
      if (typeof data.page === "string" && /^[1-9]\d{0,4}$/.test(data.page))
        params.set("page", data.page);
      redirect(home + "?" + params + "#negocios");
    }
    redirect(data.from === "favorites" ? home + "?tab=favorites" : back);
  }
  redirect(home);
}
