import { Button, Stack } from "@mui/material";
import { prisma } from "@/app/lib/prisma";
import { requireBoUser } from "@/app/lib/backoffice-auth";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

import BoPage from "../../components/BoPage";
import ImportUsersDialog from "./ImportUsersDialog";
import UsersAdminClient from "./users-admin-client";
import type { BoUserItem } from "./types";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function BoUsersPage({ params }: Props) {
  const { locale } = await params;
  const { role: actorRole, userId: actorId } = await requireBoUser(locale);
  const t = await getTranslations("bo.users");

  const users: BoUserItem[] = await prisma.user.findMany({
    where: { deleted: false },
    orderBy: [{ role: "asc" }, { email: "asc" }],
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      disabled: true,
      availableClasses: true,
      availablePrivateClasses: true,
    },
    take: 500,
  });

  return (
    <BoPage
      title={t("title")}
      subtitle={t("subtitle")}
      actions={
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
          <ImportUsersDialog locale={locale} actorRole={actorRole} />
          <Link href="/bo/users/new" style={{ textDecoration: "none" }}>
            <Button variant="contained">{t("actions.create")}</Button>
          </Link>
        </Stack>
      }
    >
      <UsersAdminClient
        locale={locale}
        actorRole={actorRole}
        actorId={actorId}
        users={users}
      />
    </BoPage>
  );
}
