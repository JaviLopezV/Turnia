import { Button, Stack } from "@mui/material";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/app/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";
import ImportClassesDialog from "./ImportClassesDialog";
import { getTranslations } from "next-intl/server";

import ClassesAdminClient from "./classes-admin-client";
import BoPage from "../../components/BoPage";

export default async function ClassesAdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await getServerSession(authOptions);
  const actorRole =
    (session?.user as { role?: string } | undefined)?.role ?? "CLIENT";
  const t = await getTranslations("bo.boClasses");

  const sessions = await prisma.classSession.findMany({
    orderBy: { startsAt: "asc" },
    select: {
      id: true,
      title: true,
      type: true,
      startsAt: true,
      endsAt: true,
      capacity: true,
      _count: {
        select: {
          bookings: { where: { status: "ACTIVE" } },
        },
      },
    },
    take: 200,
  });

  // Server -> client: Dates must be serialized.
  const items: Array<{
    id: string;
    title: string;
    type: string;
    startsAt: string;
    endsAt: string;
    capacity: number;
    bookedActive: number;
  }> = sessions.map(
    (s: {
      id: string;
      title: string;
      type: string;
      startsAt: Date;
      endsAt: Date;
      capacity: number;
      _count: { bookings: number };
    }) => ({
      id: s.id,
      title: s.title,
      type: s.type,
      startsAt: s.startsAt.toISOString(),
      endsAt: s.endsAt.toISOString(),
      capacity: s.capacity,
      bookedActive: s._count.bookings,
    }),
  );

  return (
    <BoPage
      title={t("title")}
      actions={
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
          <ImportClassesDialog locale={locale} actorRole={actorRole} />
          <Link href="/bo/classes/new" style={{ textDecoration: "none" }}>
            <Button variant="contained">{t("new")}</Button>
          </Link>
        </Stack>
      }
    >
      <ClassesAdminClient
        items={items}
        emptyLabel={t("empty")}
        editLabel={t("edit")}
      />
    </BoPage>
  );
}
