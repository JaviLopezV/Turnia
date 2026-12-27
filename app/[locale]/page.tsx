import { Landing } from "./landing";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/app/lib/auth";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function Home({ params }: Props) {
  const { locale } = await params;

  const session = await getServerSession(authOptions);

  const role = (session?.user as { role?: string })?.role;

  if (role === "SUPERADMIN") redirect(`/${locale}/bo`);
  if (role === "ADMIN") redirect(`/${locale}/bo/classes`);

  return <Landing locale={locale} />;
}

import { homepages } from "@/app/lib/public-site";
import { platform } from "@/app/lib/platform";

const copy = {
  es: ["Agenda de citas y clases online", "Publica tus horarios y comparte un enlace para que tus clientes reserven sin crear una cuenta."],
  ca: ["Agenda de cites i classes en línia", "Publica els horaris i comparteix un enllaç perquè els clients reservin sense crear un compte."],
  en: ["Online scheduling for appointments and classes", "Publish your availability and share a link so clients can book without creating an account."],
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const [heading, description] = copy[locale as keyof typeof copy] ?? copy.es;
  const title = heading + " | " + platform.name;
  const url = homepages[locale];
  return {
    title,
    description,
    alternates: url ? { canonical: url, languages: homepages } : undefined,
    openGraph: { title, description, url, siteName: platform.name },
  };
}
