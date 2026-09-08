import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";
import PublicShell from "../components/public/PublicShell";
import { ReactNode } from "react";
import FoShellClient from "./FoShellClient";
import { FO_PAGES, getFoPageStatus } from "@/app/lib/pages";

export default async function FoLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) return <PublicShell>{children}</PublicShell>;

  const entries = await Promise.all(
    FO_PAGES.map(async (p) => [p.path, await getFoPageStatus(p.path)] as const),
  );

  const pageStatuses = Object.fromEntries(entries);

  return <FoShellClient pageStatuses={pageStatuses}>{children}</FoShellClient>;
}
