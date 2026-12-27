"use server";

import { owner } from "@/app/lib/owner";
import { getLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import { agendaText } from "@/app/lib/agenda-language";
import { reservationLabel } from "@/app/lib/protection";
import { when } from "@/app/lib/agenda";

export async function searchDirectory(data?: FormData) {
  const locale = await getLocale();
  const business = await owner();
  if (!business) redirect(`/${locale}/empresa/acceso`);
  const businessId = business.id;
  const query = data?.get("q");
  const page = String(data?.get("page") ?? "0");
  const t = agendaText(locale),
    now = new Date();
  const q = typeof query === "string" ? query.trim().slice(0, 90) : "";
  const index = Math.max(0, Math.min(100000, parseInt(page ?? "0", 10) || 0));
  const match = { contains: q, mode: "insensitive" as const };
  const clients = await prisma.reservation.groupBy({
    by: ["email"],
    where: {
      slot: { businessId },
      ...(q ? { OR: [{ email: match }, { name: match }] } : {}),
    },
    orderBy: { email: "asc" },
    take: 16,
    skip: index * 15,
  });
  const rows = await prisma.reservation.findMany({
    where: {
      slot: { businessId },
      email: { in: clients.slice(0, 15).map((c) => c.email) },
    },
    select: {
      id: true,
      email: true,
      name: true,
      state: true,
      slot: {
        select: {
          start: true,
          end: true,
          id: true,
          service: { select: { title: true } },
        },
      },
    },
    orderBy: { slot: { start: "desc" } },
  });

  return {
    index,
    more: clients.length > 15,
    q,
    customers: clients.slice(0, 15).flatMap(({ email }) => {
      const visits = rows.filter((r) => r.email === email);
      if (!visits.length) return [];
      const upcoming = visits.filter((r) => r.slot.end >= now).reverse();
      return [
        {
          email,
          name: visits[0].name,
          visits: [...upcoming, ...visits.filter((r) => r.slot.end < now)].map(
            (r) => ({
              id: r.id,
              title: r.slot.service.title,
              date: when(r.slot.start, locale),
              state: t(reservationLabel(r.state, r.slot.start, now)),
              href:
                "?tab=" +
                (r.slot.end < now ? "historial" : "turnos") +
                "#turno-" +
                r.slot.id,
            }),
          ),
        },
      ];
    }),
  };
}
