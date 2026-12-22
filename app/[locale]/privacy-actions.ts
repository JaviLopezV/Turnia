"use server";
import { getLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { customer, limited } from "@/app/lib/customer";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { closeEmptyBusiness } from "@/app/lib/privacy";
import { owner, digest } from "@/app/lib/owner";
import { prisma } from "@/app/lib/prisma";
import { mail } from "@/app/lib/guest-mail";
import { platform } from "@/app/lib/platform";
import { audit, lock } from "@/app/lib/protection";
import { deadline, respond, operatorAccess } from "@/app/lib/privacy";

async function alertInbox(to: string, reply = false) {
  try {
    await mail(
      to,
      "BookMyHour · Privacidad / Privacy / Privacitat",
      reply
        ? "Tienes una respuesta en Privacidad. / Check Privacy for a reply. / Tens una resposta a Privacitat."
        : "Nueva solicitud en Privacidad. / New request in Privacy. / Nova sol·licitud a Privacitat.",
    );
  } catch {
    console.warn("Privacy notification unavailable");
  }
}
export async function privacyAction(form: FormData) {
  const scope = form.get("scope") === "empresa" ? "empresa" : "cliente";
  const url = "/" + (await getLocale()) + "/" + scope + "?tab=privacy&result=";
  const business = scope === "empresa" ? await owner() : null;
  const client = scope === "cliente" ? await customer() : null;
  const user = business ?? client;
  if (!user || (await limited("rights-" + user.id, 15)))
    redirect(url + "error");
  const field = (k: string) => String(form.get(k) ?? "").trim();
  const action = field("intent");
  if (action === "close" && business) {
    const jar = await cookies();
    const password = String(form.get("password") ?? "");
    const b = await prisma.business.findUniqueOrThrow({
      where: { id: business.id },
      select: { password: true },
    });
    if (
      !field("confirm") ||
      !password ||
      Buffer.byteLength(password) > 72 ||
      !(await bcrypt.compare(password, b.password)) ||
      !(await closeEmptyBusiness(
        business.id,
        b.password,
        digest(jar.get("agenda-owner")?.value ?? ""),
      ))
    )
      redirect(url + "error");
    jar.delete("agenda-owner");
    redirect("/" + (await getLocale()) + "/empresa/acceso");
  }
  if (action === "retain" && business) {
    const retentionDays = Number(field("days")),
      blockDays = Number(field("block"));
    if (
      !field("days") ||
      ![0, 90, 180, 365, 730].includes(retentionDays) ||
      (retentionDays &&
        (!Number.isInteger(blockDays) || blockDays < 1 || blockDays > 36500)) ||
      !field("agree")
    )
      redirect(url + "error");
    await prisma.$transaction(async (tx) => {
      await lock(tx, business.id);
      const data = {
        retentionDays: retentionDays || null,
        blockDays: retentionDays ? blockDays : null,
      };
      await tx.business.update({ where: { id: business.id }, data });
      await audit(tx, business.id, "RETENTION", JSON.stringify(data));
    });
    redirect(url + "saved");
  }
  if (action === "reply" && (business || operatorAccess(client))) {
    const reply = field("reply");
    if (!reply || reply.length > 2000) redirect(url + "error");
    const result = await respond(business?.id ?? null, field("id"), reply);
    if (result.count) {
      const item = await prisma.privacyRequest.findUniqueOrThrow({
        where: { id: field("id") },
        select: { email: true },
      });
      await alertInbox(item.email, true);
    }
    redirect(url + (result.count ? "saved" : "error"));
  }
  const kind = field("kind"),
    message = field("message"),
    recipient = field("recipient") || null;
  if (
    action !== "request" ||
    message.length > 500 ||
    ![
      "access",
      "correct",
      "erase",
      "restrict",
      "object",
      "portable",
      "other",
      ...(business ? ["close"] : []),
    ].includes(kind) ||
    (recipient && !client)
  )
    redirect(url + "error");
  const ok = await prisma.$transaction(async (tx) => {
    if (recipient) {
      await lock(tx, recipient);
      if (
        !(await tx.reservation.findFirst({
          where: { email: client!.email, slot: { businessId: recipient } },
          select: { id: true },
        }))
      )
        return false;
    }
    const email =
      client?.email ??
      (
        await tx.business.findUniqueOrThrow({
          where: { id: user.id },
          select: { email: true },
        })
      ).email;
    await tx.privacyRequest.create({
      data: {
        accountId: user.id,
        email,
        sender: scope,
        recipient,
        kind,
        message,
        dueAt: deadline(new Date()),
      },
    });
    return recipient
      ? (
          await tx.business.findUniqueOrThrow({
            where: { id: recipient },
            select: { email: true },
          })
        ).email
      : platform.email;
  });
  if (ok) await alertInbox(ok);
  redirect(url + (ok ? "saved" : "error"));
}
