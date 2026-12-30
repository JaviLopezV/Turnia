"use server";
import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { sessionKey, logoutCustomer, customer } from "./customer";
import { owner } from "./owner";
import { cookies, headers } from "next/headers";
import { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "./prisma";
import { book, change, challenge, hash, verify } from "./protection";
import { mail, notifyReservation } from "./guest-mail";
import { rateLimitOr429 } from "./rateLimit";

export async function guestAction(form: FormData) {
  const data = Object.fromEntries(form);
  const parsedSlug = z
    .string()
    .regex(/^[a-z0-9-]{1,60}$/)
    .safeParse(data.slug);
  const locale = await getLocale();
  if (!parsedSlug.success) redirect("/" + locale);
  const slug = parsedSlug.data;
  const path = "/" + locale + "/reservar/" + slug;
  const b = await prisma.business.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!b) redirect(path);
  if ((await owner())?.id === b.id) redirect(path);
  const slot = data.intent === "reserve" ? data.id : data.slot;
  const selected =
    typeof slot === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(slot) ? slot : "";
  const professional =
    typeof data.professional === "string" &&
    /^[a-zA-Z0-9_-]{1,128}$/.test(data.professional)
      ? data.professional
      : undefined;
  const choice = professional ? "&professional=" + professional : "";
  const out = (msg: string): never =>
    redirect(
      path +
        "?msg=" +
        msg +
        (data.intent === "reserve" && msg !== "saved" ? "" : "&tab=reservas") +
        (selected ? "&slot=" + selected + choice : "") +
        (msg === "sent" ? "#acceso" : ""),
    );
  const jar = await cookies();
  const options = {
    path: "/",
    sameSite: "lax" as const,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  };
  const key = "visit-" + b.id;
  const accountToken = jar.get(sessionKey)?.value;
  const session = accountToken
    ? "customer:" + accountToken
    : jar.get(key)?.value || "";
  const nonce = jar.get(key + "-code")?.value || "";
  const { intent } = data;
  if (intent === "logout") {
    if (accountToken) await logoutCustomer();
    await prisma.guestAccess.deleteMany({
      where: { businessId: b.id, sessionHash: hash(session) },
    });
    jar.delete(key);
    jar.delete(key + "-code");
    redirect(path);
  }
  if (intent === "reset") {
    jar.delete(key + "-code");
    redirect(
      path +
        "?tab=reservas" +
        (selected ? "&slot=" + selected + choice : "") +
        "#acceso",
    );
  }
  if (
    await rateLimitOr429(
      new NextRequest("https://agenda.local", { headers: await headers() }),
      {
        key: intent === "send" ? "guest-code" : "guest-actions",
        limit: intent === "send" ? 8 : 30,
        windowMs: 600000,
      },
    )
  )
    return out("limit");
  if (accountToken && (intent === "send" || intent === "verify")) {
    if (await customer()) redirect(path);
    jar.delete(sessionKey);
  }
  if (intent === "send") {
    const email = z
      .string()
      .trim()
      .email()
      .max(254)
      .toLowerCase()
      .safeParse(data.email);
    if (!email.success || data.website) return out("fields");
    const request = await challenge(b.id, email.data);
    if (!request) return out("throttle");
    try {
      await mail(
        email.data,
        locale === "en"
          ? "Verify your email"
          : locale === "ca"
            ? "Verifica el correu"
            : "Verifica tu correo",
        locale === "en"
          ? `Access code for /${slug}: ${request.code}. Expires in 10 minutes. Do not share it. Ignore this message if you did not request it.`
          : locale === "ca"
            ? `Codi per accedir a /${slug}: ${request.code}. Caduca en 10 minuts. No el comparteixis. Si no l’has demanat, ignora el missatge.`
            : `Código para acceder a la agenda /${slug}: ${request.code}. Caduca en 10 minutos. No lo compartas. Si no lo solicitaste, ignora el mensaje.`,
      );
    } catch {
      await prisma.guestAccess.deleteMany({
        where: { id: hash(request.nonce) },
      });
      return out("mail");
    }
    jar.set(key + "-code", request.nonce, { ...options, maxAge: 600 });
    return out("sent");
  }
  if (intent === "verify") {
    const token = nonce && (await verify(b.id, nonce, String(data.code)));
    if (!token) return out("wrong");
    jar.set(key, token, { ...options, maxAge: 3600 });
    jar.delete(key + "-code");
    redirect(
      selected
        ? path + "?slot=" + selected + choice + "#confirmar"
        : path + "?tab=reservas",
    );
  }
  if (!session) return out("expired");
  const id = String(data.id);
  let r;
  if (intent === "cancel") r = await change(b.id, id, "CANCELED", session);
  else if (intent === "reserve") {
    const name = z.string().trim().min(2).max(90).safeParse(data.name);
    const size = z
      .string()
      .regex(/^[1-9]\d*$/)
      .safeParse(data.partySize ?? "1");
    if (!name.success || !size.success || data.accept !== "yes")
      return out("fields");
    r = await book(
      b.id,
      session,
      id,
      name.data,
      Number(data.revision),
      locale,
      Number(size.data),
      professional,
    );
  } else return out("fields");
  if (!r) return out("denied");
  revalidatePath(path);
  if (accountToken) revalidatePath("/" + locale + "/cliente");
  try {
    await notifyReservation(r.id);
  } catch {
    return out("saved");
  }
  if (intent === "cancel") return out("cancelled");
  redirect(path + "?tab=reservas&slot=" + r.slotId + "#reservas");
}
