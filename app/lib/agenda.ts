import { currentAcceptance } from "./legal";
import { allowedBusiness, nonMedical } from "./sectors";
import { agendaText } from "./agenda-language";
import { prisma } from "./prisma";

export const methods = [
  "En el centro",
  "Transferencia",
  "Bizum",
  "Bono",
  "Cuota",
  "Gratis",
] as const;
export function price(
  s: { cents: number; payment: string },
  locale = "es",
  perDiner = false,
) {
  const t = agendaText(locale);
  const unit = perDiner ? " " + t("por comensal") : "";
  return s.payment === "Gratis"
    ? t("Gratis")
    : s.payment === "Bono"
      ? t("1 crédito de bono") + unit
      : s.payment === "Cuota"
        ? t("Incluido en cuota")
        : new Intl.NumberFormat(locale === "en" ? "en-GB" : locale, {
            style: "currency",
            currency: "EUR",
          }).format(s.cents / 100) +
          unit +
          " · " +
          t(s.payment);
}
export function when(date: Date, locale = "es") {
  return date.toLocaleString(locale === "en" ? "en-GB" : locale, {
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
      where: {
        id: serviceId,
        businessId,
        business: { acceptances: currentAcceptance },
      },
      include: { business: true },
    });
    if (
      !service ||
      !allowedBusiness(service.business) ||
      !nonMedical(service.title)
    )
      return "invalid";
    const dates = await tx.$queryRaw<
      { epoch: number; unambiguous: boolean }[]
    >`
      WITH weekly AS (
        SELECT ${local}::timestamp + i * interval '7 days' AS wall_time
        FROM generate_series(0, ${weeks}::int - 1) i
      ), madrid AS (
        SELECT wall_time, wall_time AT TIME ZONE 'Europe/Madrid' AS instant
        FROM weekly
      )
      SELECT (EXTRACT(EPOCH FROM instant) * 1000)::float8 AS epoch,
        (instant AT TIME ZONE 'Europe/Madrid') = wall_time
        AND ((instant - interval '1 hour') AT TIME ZONE 'Europe/Madrid') <> wall_time
        AND ((instant + interval '1 hour') AT TIME ZONE 'Europe/Madrid') <> wall_time
        AS unambiguous
      FROM madrid
    `;
    if (dates.some(({ unambiguous }) => !unambiguous)) return "clockChange";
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
      return "overlap";
    await tx.slot.createMany({ data: slots });
    return "ok";
  });
}
