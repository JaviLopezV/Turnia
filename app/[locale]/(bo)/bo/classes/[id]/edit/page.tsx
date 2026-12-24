import { requireBoUser } from "@/app/lib/backoffice-auth";
import { notFound } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import { getTranslations } from "next-intl/server";
import EditClassTabsClient from "./EditClassTabsClient";
import BoPage from "../../../../components/BoPage";

type Params = { params: Promise<{ id: string; locale: string }> };

export default async function EditClassPage({ params }: Params) {
  const { id, locale } = await params;
  await requireBoUser(locale);
  const t = await getTranslations("bo.boEditClass");

  const session = await prisma.classSession.findUnique({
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

  if (!session) return notFound();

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
    <BoPage title={t("title")} backHref="/bo/classes" maxWidth={900}>
      <EditClassTabsClient
        session={session}
        bookings={session.bookings.map((b) => ({
          id: b.id,
          createdAt: b.createdAt.toISOString(),
          attended: b.attended,
          attendedAt: b.attendedAt ? b.attendedAt.toISOString() : null,
          user: b.user,
        }))}
        clients={clients}
      />
    </BoPage>
  );
}
