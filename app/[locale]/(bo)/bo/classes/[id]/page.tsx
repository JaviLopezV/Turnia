import { requireBoUser } from "@/app/lib/backoffice-auth";
import { notFound } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import ClassDetailTabsClient from "./ClassDetailTabsClient";

type Params = { params: Promise<{ id: string; locale: string }> };

export default async function BoClassDetailPage({ params }: Params) {
  const { id, locale } = await params;
  await requireBoUser(locale);

  const cs = await prisma.classSession.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      type: true,
      instructor: true,
      notes: true,
      startsAt: true,
      endsAt: true,
      capacity: true,
      bookings: {
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          createdAt: true,
          attended: true,
          attendedAt: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  if (!cs) return notFound();

  const clients = await prisma.user.findMany({
    where: {
      role: "CLIENT",
      deleted: false,
      disabled: false,
    },
    select: {
      id: true,
      name: true,
      email: true,
      availableClasses: true,
      availablePrivateClasses: true,
    },
    orderBy: [{ availableClasses: "desc" }, { email: "asc" }],
    take: 500,
  });

  return (
    <ClassDetailTabsClient
      cs={{
        ...cs,
        startsAt: cs.startsAt.toISOString(),
        endsAt: cs.endsAt.toISOString(),
        bookings: cs.bookings.map((b) => ({
          id: b.id,
          createdAt: b.createdAt.toISOString(),
          attended: b.attended,
          attendedAt: b.attendedAt ? b.attendedAt.toISOString() : null,
          user: b.user,
        })),
      }}
      clients={clients}
    />
  );
}
