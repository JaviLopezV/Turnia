import { prisma } from "./prisma";

export const sectors = [
  "Clínica dental",
  "Gimnasio",
  "Escuela de música",
  "Estudio de pilates",
  "Otro",
] as const;
export const methods = [
  "En el centro",
  "Transferencia",
  "Bizum",
  "Bono",
  "Cuota",
  "Gratis",
] as const;
export function price(s: { cents: number; payment: string }) {
  return s.payment === "Gratis"
    ? "Gratis"
    : s.payment === "Bono"
      ? "1 crédito de bono"
      : s.payment === "Cuota"
        ? "Incluido en cuota"
        : new Intl.NumberFormat("es-ES", {
            style: "currency",
            currency: "EUR",
          }).format(s.cents / 100) +
          " · " +
          s.payment;
}
export function when(date: Date) {
  return date.toLocaleString("es-ES", {
    timeZone: "Europe/Madrid",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
export async function publish(
  businessId: string,
  serviceId: string,
  local: string,
  weeks: number,
  count: number,
) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Business" WHERE id=${businessId} FOR UPDATE`;
    const service = await tx.service.findFirst({
      where: { id: serviceId, businessId },
    });
    if (!service) return false;
    const dates = await tx.$queryRaw<
      { epoch: number }[]
    >`SELECT (EXTRACT(EPOCH FROM ((${local}::timestamp + i * interval '7 days') AT TIME ZONE 'Europe/Madrid')) * 1000)::float8 AS epoch FROM generate_series(0,${weeks}::int-1) i`;
    const slots = dates.flatMap(({ epoch }) =>
      Array.from({ length: count }, (_, i) => ({
        businessId,
        serviceId,
        start: new Date(epoch + i * service.minutes * 60000),
        end: new Date(epoch + (i + 1) * service.minutes * 60000),
      })),
    );
    if (
      !slots.length ||
      slots.some((s) => +s.start <= Date.now()) ||
      (await tx.slot.findFirst({
        where: {
          businessId,
          OR: slots.map((s) => ({
            start: { lt: s.end },
            end: { gt: s.start },
          })),
        },
      }))
    )
      return false;
    await tx.slot.createMany({ data: slots });
    return true;
  });
}
export async function book(
  slug: string,
  id: string,
  name: string,
  email: string,
) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Slot" WHERE id=${id} FOR UPDATE`;
    const slot = await tx.slot.findFirst({
      where: { id, business: { slug }, open: true, start: { gt: new Date() } },
      include: { service: true, _count: { select: { reservations: true } } },
    });
    if (!slot || slot._count.reservations >= slot.service.capacity)
      return false;
    const result = await tx.reservation.createMany({
      data: [{ slotId: id, name, email }],
      skipDuplicates: true,
    });
    return result.count === 1;
  });
}
