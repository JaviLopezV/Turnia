import { Button, Stack } from "@mui/material";
import { prisma } from "@/app/lib/prisma";
import { authOptions } from "@/app/lib/auth";
import { getServerSession } from "next-auth";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

import BoPage from "../../components/BoPage";
import ImportUsersDialog from "./ImportUsersDialog";
import UsersAdminClient from "./users-admin-client";
import type { BoUserItem, Role } from "./types";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function BoUsersPage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations("bo.users");

  const session = await getServerSession(authOptions);
  const actorRole = ((session?.user as any)?.role ?? "CLIENT") as Role;
  const actorId = ((session?.user as any)?.id ?? "") as string;

  const users = await prisma.user.findMany({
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

  const items: BoUserItem[] = users.map(
    (u: {
      id: string;
      email: string;
      name: string | null;
      role: Role;
      disabled: boolean;
      availableClasses: number;
      availablePrivateClasses: number;
    }) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role as Role,
      disabled: u.disabled,
      availableClasses: u.availableClasses,
      availablePrivateClasses: u.availablePrivateClasses,
    }),
  );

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
        users={items}
      />
    </BoPage>
  );
}
