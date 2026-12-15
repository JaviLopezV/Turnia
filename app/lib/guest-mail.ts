import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import nodemailer from "nodemailer";
import { prisma } from "./prisma";
import { price, when } from "./agenda";
import { hour, labels } from "./protection";
export const localInbox =
  process.env.NODE_ENV === "development" && !process.env.SMTP_HOST;
export async function mail(to: string, subject: string, text: string) {
  if (localInbox) {
    await mkdir(".local", { mode: 0o700, recursive: true });
    await appendFile(
      ".local/mail.jsonl",
      JSON.stringify({ date: new Date(), to, subject, text }) + "\n",
      { mode: 0o600 },
    );
    return;
  }
  const {
    SMTP_HOST: host,
    SMTP_PORT,
    SMTP_USER: user,
    SMTP_PASS: pass,
    SMTP_FROM: from,
  } = process.env;
  if (!host || !user || !pass || !from || !SMTP_PORT) throw Error("Falta SMTP");
  const secure = process.env.SMTP_SECURE !== "false";
  await nodemailer
    .createTransport({
      host,
      port: Number(SMTP_PORT),
      secure,
      requireTLS: !secure,
      auth: { user, pass },
      connectionTimeout: 8000,
      socketTimeout: 10000,
    })
    .sendMail({ from, to, subject, text });
}
export async function notifyReservation(id: string, reminder = false) {
  const r = await prisma.reservation.findUniqueOrThrow({
    where: { id },
    include: { slot: { include: { business: true, service: true } } },
  });
  const { business: b, service, start } = r.slot;
  if (reminder && (r.state !== "CONFIRMED" || +start <= Date.now())) return;
  const url = new URL(
    "/es/reservar/" + b.slug,
    process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL,
  );
  await mail(
    r.email,
    reminder ? "Recordatorio de reserva" : "Turnia · " + labels[r.state],
    [
      b.name,
      labels[r.state],
      when(start) + " (hora peninsular española)",
      price(service),
      r.state === "REQUESTED" ? "La solicitud aún no garantiza plaza." : "",
      r.conditions || "",
      "Consulta tus reservas o cancela desde " + url.href,
    ].join("\n"),
  );
}
export async function reminders(deadline = Infinity) {
  let failed = 0, processed = 0;
  const now = new Date();
  const due = await prisma.reservation.findMany({
    where: {
      state: "CONFIRMED",
      remindedAt: null,
      createdAt: { lt: new Date(+now - hour) },
      slot: {
        business: { reminders: true },
        start: { gt: now, lte: new Date(+now + 24 * hour) },
      },
    },
    select: { id: true },
    orderBy: { slot: { start: "asc" } },
    take: 50,
  });
  for (const { id } of due) {
    if (Date.now() >= deadline) break;
    const claimed = await prisma.reservation.updateMany({
      where: { id, remindedAt: null, state: "CONFIRMED" },
      data: { remindedAt: now },
    });
    if (!claimed.count) continue;
    try {
      await notifyReservation(id, true);
      processed++;
    } catch {
      await prisma.reservation.updateMany({
        where: { id, remindedAt: now },
        data: { remindedAt: null },
      });
      failed++;
      console.error("No se pudo enviar un recordatorio");
    }
  }
  return { processed, failed, pending: due.length - processed - failed };
}
