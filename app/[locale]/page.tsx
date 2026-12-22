import { publicMetadata } from "@/app/lib/seo";
import { Landing } from "./landing";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/app/lib/auth";
import { enforceFoPageStatus } from "@/app/lib/pages";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function Home({ params }: Props) {
  const { locale } = await params;

  const session = await getServerSession(authOptions);

  if (!session) return <Landing locale={locale} />;

  const role = (session.user as { role?: string })?.role;

  // Ajusta estas rutas a las reales de tu proyecto
  if (role === "ADMIN" || role === "SUPERADMIN") {
    redirect(`/${locale}/bo/classes`);
  }

  // CLIENT (o cualquier otro caso)
  // Home ahora se puede controlar desde BO (ACTIVE / UNDER_CONSTRUCTION / INACTIVE)
  await enforceFoPageStatus({ locale, path: "/home" });
  redirect(`/${locale}/home`);
  // redirect(`/home`);
}

export const generateMetadata = publicMetadata("home");
