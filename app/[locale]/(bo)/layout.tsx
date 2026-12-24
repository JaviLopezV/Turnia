import { ReactNode } from "react";
import { requireBoUser } from "@/app/lib/backoffice-auth";
import BoShellClient from "./BoShellClient";

export default async function BoLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  const { name, role } = await requireBoUser(locale);

  return (
    <BoShellClient userName={name} isSuperadmin={role === "SUPERADMIN"}>
      {children}
    </BoShellClient>
  );
}
