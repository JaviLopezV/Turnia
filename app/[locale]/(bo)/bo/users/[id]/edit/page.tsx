import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";
import { notFound } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import { getTranslations } from "next-intl/server";
import EditUserForm from "./EditUserForm";
import BoPage from "../../../../components/BoPage";
import UserNavTabs from "../UserNavTabs";

type Params = { params: Promise<{ id: string; locale: string }> };

export default async function EditUserPage({ params }: Params) {
  const { id, locale } = await params;
  const t = await getTranslations("bo.boEditUser");

  const session = await getServerSession(authOptions);
  const actorId = (session?.user as { id?: string } | undefined)?.id;
  const actor = actorId
    ? await prisma.user.findUnique({
        where: { id: actorId },
        select: { role: true, disabled: true, deleted: true },
      })
    : null;
  const canEditPassword =
    actor?.role === "SUPERADMIN" && !actor.disabled && !actor.deleted;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      notes: true,
      role: true,
      disabled: true,
      availableClasses: true,
      availablePrivateClasses: true,
    },
  });

  if (!user) return notFound();

  return (
    <BoPage
      title={t("title")}
      backHref="/bo/users"
      maxWidth={900}
      actions={<UserNavTabs id={id} active="edit" />}
    >
      <EditUserForm
        locale={locale}
        user={user}
        canEditPassword={canEditPassword}
      />
    </BoPage>
  );
}
