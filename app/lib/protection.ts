import { operations, canManageSlot } from "./team-rights";
import { currentAcceptance } from "./legal";
import { allowedBusiness, isRestaurant, nonMedical } from "./sectors";
import { prisma } from "./prisma";
import type { Business, Prisma } from "@prisma/client";
import { price, when } from "./agenda";
import { partyLabel } from "./agenda-language";
import { createHash, randomBytes, randomInt, createHmac } from "node:crypto";
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const token = () => randomBytes(32).toString("hex");
const mac = (nonce: string, code: string) =>
  createHmac("sha256", nonce).update(code).digest("hex");
export const riskNotice =
  "Entiendo que verificar el correo no garantiza la asistencia. Mi negocio define las condiciones de reserva, gestiona cobros y devoluciones y decide si acepta reservas sin anticipo.";
export const hour = 3600000;
export const active = ["REQUESTED", "CONFIRMED"];
// Requests expire at the start. Confirmed visits stay visible until the end.
export function currentReservations(now: Date): Prisma.ReservationWhereInput {
  return {
    OR: [
      { state: "REQUESTED", slot: { start: { gt: now } } },
      { state: "CONFIRMED", slot: { end: { gt: now } } },
    ],
  };
}

export function reservationLabel(state: string, start: Date, now: Date) {
  return state === "REQUESTED" && start <= now
    ? "Solicitud vencida"
    : labels[state];
}

export const labels: Record<string, string> = {
  REQUESTED: "Pendiente de aprobación",
  CONFIRMED: "Confirmada",
  CANCELED: "Cancelada",
  LATE: "Cancelación tardía",
  ATTENDED: "Asistió",
  ABSENT: "No se presentó",
  DECLINED: "Rechazada",
  BLOCK: "Bloqueo",
  UNBLOCK: "Desbloqueo",
  POLICY: "Cambio de normas",
  PAID: "Cobro validado",
  UNPAID: "Validación retirada",
  BUSINESS_SUSPENDED: "Negocio suspendido",
  BUSINESS_REACTIVATED: "Negocio reactivado",
};
export function rules(
  b: Pick<
    Business,
    | "revision"
    | "maxActive"
    | "maxDaily"
    | "cancelHours"
    | "leadHours"
    | "review"
    | "reviewAfter"
    | "terms"
  >,
  locale = "es",
) {
  if (locale === "en")
    return [
      `Rules v${b.revision} · Up to ${b.maxActive} active bookings or requests and ${b.maxDaily} per day. Minimum notice: ${b.leadHours} h. Cancellations less than ${b.cancelHours} h before the start are recorded as late.`,
      b.review
        ? "All requests require approval."
        : `Approval required after ${b.reviewAfter} recorded no-shows.`,
      "Pending requests do not guarantee a place. The centre handles payments directly.",
      b.terms,
    ]
      .join(" ")
      .trim();
  if (locale === "ca")
    return [
      `Normes v${b.revision} · Màxim de ${b.maxActive} reserves o sol·licituds actives i ${b.maxDaily} per dia. Antelació mínima de ${b.leadHours} h. Les cancel·lacions a menys de ${b.cancelHours} h es registren com a tardanes.`,
      b.review
        ? "Totes les sol·licituds requereixen aprovació."
        : `Després de ${b.reviewAfter} absències registrades cal aprovació.`,
      "Una sol·licitud pendent no garanteix plaça. El centre gestiona els pagaments directament.",
      b.terms,
    ]
      .join(" ")
      .trim();
  return [
    `Normas v${b.revision} · Máximo de ${b.maxActive} reservas o solicitudes activas y ${b.maxDaily} por día. Antelación mínima de ${b.leadHours} h. Las cancelaciones a menos de ${b.cancelHours} h se registran como tardías.`,
    b.review
      ? "Todas las solicitudes requieren aprobación."
      : `Tras ${b.reviewAfter} ausencias registradas se requiere aprobación.`,
    "Una solicitud pendiente no garantiza plaza. El centro gestiona los pagos directamente.",
    b.terms,
  ]
    .join(" ")
    .trim();
}
export async function challenge(businessId: string, email: string) {
  const nonce = token();
  const code = randomInt(100000, 1000000).toString();
  const created = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM (SELECT pg_advisory_xact_lock(hashtext(${email}))) AS locked`;
    const now = Date.now();
    await tx.guestAccess.deleteMany({
      where: { expires: { lt: new Date(now - hour) } },
    });
    const recent = await tx.guestAccess.findMany({
      where: { email, createdAt: { gt: new Date(now - 600000) } },
      select: { createdAt: true },
    });
    if (recent.length >= 3 || recent.some((r) => +r.createdAt > now - 60000))
      return false;
    await tx.guestAccess.create({
      data: {
        id: hash(nonce),
        businessId,
        email,
        codeHash: mac(nonce, code),
        expires: new Date(now + 600000),
      },
    });
    return true;
  });
  return created ? { nonce, code } : null;
}
export async function verify(businessId: string, nonce: string, code: string) {
  const id = hash(nonce);
  return prisma.$transaction(async (tx) => {
    const tried = await tx.guestAccess.updateMany({
      where: {
        id,
        businessId,
        expires: { gt: new Date() },
        attempts: { lt: 5 },
        codeHash: { not: null },
      },
      data: { attempts: { increment: 1 } },
    });
    if (!tried.count) return null;
    const session = token();
    const valid = await tx.guestAccess.updateMany({
      where: { id, codeHash: mac(nonce, code) },
      data: {
        codeHash: null,
        sessionHash: hash(session),
        expires: new Date(Date.now() + hour),
      },
    });
    return valid.count ? session : null;
  });
}
export async function guest(
  businessId: string,
  session: string,
  tx: Prisma.TransactionClient = prisma,
) {
  if (session.startsWith("customer:")) {
    const entry = await tx.customerSession.findFirst({
      where: { id: hash(session.slice(9)), expires: { gt: new Date() } },
      select: { customer: { select: { email: true } } },
    });
    return entry?.customer ?? null;
  }
  return tx.guestAccess.findFirst({
    where: {
      businessId,
      sessionHash: hash(session),
      expires: { gt: new Date() },
    },
    select: { email: true },
  });
}
type Tx = Prisma.TransactionClient;
export async function lock(tx: Tx, businessId: string) {
  await tx.$queryRaw`SELECT id FROM "Business" WHERE id=${businessId} FOR UPDATE`;
}
export function audit(
  tx: Tx,
  businessId: string,
  action: string,
  detail: string,
  reservationId?: string,
  actor = "Empresa",
) {
  return tx.agendaEvent.create({
    data: { businessId, actor, action, detail, reservationId },
  });
}
const day = (date: Date) =>
  date.toLocaleDateString("es-ES", { timeZone: "Europe/Madrid" });
export async function book(
  businessId: string,
  session: string,
  id: string,
  name: string,
  revision: number,
  locale = "es",
  partySize = 1,
  professional?: string,
) {
  if (!Number.isSafeInteger(partySize) || partySize < 1) return null;
  return prisma.$transaction(async (tx) => {
    await lock(tx, businessId);
    const client = await guest(businessId, session, tx);
    if (!client) return null;
    const { email } = client;
    const b = await tx.business.findUniqueOrThrow({
      where: { id: businessId },
      include: {
        acceptances: { where: currentAcceptance.some, select: { id: true } },
      },
    });
    if (
      b.suspendedAt ||
      !allowedBusiness(b) ||
      (partySize !== 1 && !isRestaurant(b.sector)) ||
      !b.acceptances.length ||
      !nonMedical(b.terms) ||
      b.revision !== revision ||
      (await tx.guestBlock.findUnique({
        where: { businessId_email: { businessId, email } },
      }))
    )
      return null;
    const any = professional === "any";
    if (professional && !any && !b.showProfessionals) return null;
    // Lock equivalent slots in deterministic order before checking their capacity.
    const candidates = await tx.$queryRaw<{ id: string }[]>`
      SELECT s.id FROM "Slot" anchor JOIN "Slot" s
      ON s."businessId"=anchor."businessId" AND s."serviceId"=anchor."serviceId"
        AND s.start=anchor.start AND s.end=anchor.end
      WHERE anchor.id=${id} AND anchor."businessId"=${businessId}
        AND (${any} OR s.id=anchor.id)
      ORDER BY s.id FOR UPDATE OF s`;
    const now = new Date();
    const available = await tx.slot.findMany({
      where: {
        businessId,
        id: { in: candidates.map((c) => c.id) },
        open: true,
        ...(professional && !any ? { memberId: professional } : {}),
        OR: [
          { memberId: null },
          { member: { enabled: true, customerId: { not: null } } },
        ],
        start: { gt: new Date(+now + b.leadHours * hour) },
      },
      include: {
        service: true,
        reservations: {
          where: { state: { in: active } },
          select: { state: true, partySize: true },
        },
      },
      orderBy: { id: "asc" },
    });
    const fits = (slot: (typeof available)[number]) =>
      slot.reservations.length < slot.service.capacity * 3 &&
      slot.reservations.reduce(
        (sum, r) => sum + (r.state === "CONFIRMED" ? r.partySize : 0),
        0,
      ) +
        partySize <=
        slot.service.capacity;
    const s =
      available.find((slot) => slot.id === id && fits(slot)) ??
      available.find(fits);
    if (!s || !nonMedical(s.service.title)) return null;
    // Count repeated cancellations too, so one verified address cannot churn the same slot.
    if (
      (await tx.reservation.count({
        where: {
          email,
          slotId: s.id,
          createdAt: { gt: new Date(+now - hour) },
        },
      })) >= 3
    )
      return null;
    const current = await tx.reservation.findMany({
      where: {
        email,
        OR: [
          { ...currentReservations(now), slot: { businessId } },
          {
            state: { in: ["ATTENDED", "ABSENT", "CONFIRMED"] },
            slot: {
              businessId,
              end: { lte: now },
              start: { gt: new Date(+now - 26 * hour) },
            },
          },
        ],
      },
      select: { slot: { select: { start: true, end: true } } },
    });
    if (
      current.filter((r) => r.slot.end > now).length >= b.maxActive ||
      current.filter((r) => day(r.slot.start) === day(s.start)).length >=
        b.maxDaily ||
      current.some((r) => r.slot.start < s.end && r.slot.end > s.start)
    )
      return null;
    const missed = await tx.reservation.count({
      where: { email, slot: { businessId }, state: "ABSENT" },
    });
    const state =
      b.review || missed >= b.reviewAfter ? "REQUESTED" : "CONFIRMED";
    const conditions = [
      rules(b, locale),
      s.service.title,
      when(s.start, locale),
      price(s.service, locale, isRestaurant(b.sector)),
      ...(isRestaurant(b.sector) ? [partyLabel(partySize, locale)] : []),
    ].join(" · ");
    const r = await tx.reservation.create({
      data: {
        slotId: s.id,
        name,
        email,
        partySize,
        state,
        acceptedAt: now,
        conditions,
        locale,
        cancelHours: b.cancelHours,
      },
    });
    await audit(tx, businessId, state, conditions, r.id, "Cliente");
    return r;
  });
}
export async function change(
  businessId: string,
  id: string,
  action: string,
  session?: string,
  staffSessionId?: string,
) {
  return prisma.$transaction(async (tx) => {
    await lock(tx, businessId);
    if (action === "CONFIRMED") {
      // Owners can close a slot without taking the business lock.
      // Wait for that write before reading whether the slot is open.
      await tx.$queryRaw`
        SELECT s.id
        FROM "Slot" s
        JOIN "Reservation" r ON r."slotId" = s.id
        WHERE r.id = ${id} AND s."businessId" = ${businessId}
        FOR UPDATE OF s
      `;
    }
    const r = await tx.reservation.findFirst({
      where: { id, slot: { businessId } },
      include: { slot: { include: { service: true } } },
    });
    if (!r) return null;
    const s = r.slot;
    let actor = session === undefined ? "Empresa" : "Cliente";
    if (staffSessionId !== undefined) {
      if (session !== undefined || !Object.hasOwn(operations, action))
        return null;
      const member = await tx.teamMember.findFirst({
        where: {
          businessId,
          enabled: true,
          business: { suspendedAt: null },
          customer: {
            sessions: {
              some: { id: staffSessionId, expires: { gt: new Date() } },
            },
          },
          permissions: { has: operations[action as keyof typeof operations] },
        },
        select: { id: true, permissions: true },
      });
      if (!member || !canManageSlot(member, s.memberId)) return null;
      actor = member.id;
    }
    const now = Date.now();
    const email = r.email;
    if (
      session !== undefined &&
      (action !== "CANCELED" ||
        (await guest(businessId, session, tx))?.email !== email)
    )
      return null;
    let state = action;
    switch (action) {
      case "BLOCK":
      case "UNBLOCK": {
        const where = { businessId_email: { businessId, email } };
        if (action === "BLOCK")
          await tx.guestBlock.upsert({
            where,
            create: { businessId, email },
            update: {},
          });
        else await tx.guestBlock.deleteMany({ where: { businessId, email } });
        await audit(tx, businessId, action, r.state, id, actor);
        return r;
      }
      case "PAID":
      case "UNPAID": {
        if (!["CONFIRMED", "ABSENT", "ATTENDED"].includes(r.state)) return null;
        await audit(tx, businessId, action, r.state, id, actor);
        return tx.reservation.update({
          where: { id },
          data: { paid: action === "PAID" },
        });
      }
      case "CANCELED":
        if (!active.includes(r.state) || +s.start <= now) return null;
        if (
          session !== undefined &&
          r.state === "CONFIRMED" &&
          +s.start - now < r.cancelHours * hour
        )
          state = "LATE";
        break;
      case "CONFIRMED": {
        const business = await tx.business.findFirst({
          where: {
            id: businessId,
            suspendedAt: null,
            acceptances: currentAcceptance,
          },
        });
        if (
          !business ||
          !allowedBusiness(business) ||
          !nonMedical(s.service.title)
        )
          return null;
        if (
          r.state !== "REQUESTED" ||
          +s.start <= now ||
          !s.open ||
          (await tx.guestBlock.findFirst({ where: { businessId, email } }))
        )
          return null;
        const { _sum } = await tx.reservation.aggregate({
          where: { slotId: s.id, state: "CONFIRMED" },
          _sum: { partySize: true },
        });
        if ((_sum.partySize ?? 0) + r.partySize > s.service.capacity)
          return null;
        break;
      }
      case "DECLINED":
        if (r.state !== "REQUESTED" || +s.start <= now) return null;
        break;
      case "ATTENDED":
      case "ABSENT":
        if (
          +s.end > now ||
          !["CONFIRMED", "ATTENDED", "ABSENT"].includes(r.state)
        )
          return null;
        break;
      default:
        return null;
    }
    await audit(tx, businessId, state, r.state, id, actor);
    return tx.reservation.update({ where: { id }, data: { state } });
  });
}
