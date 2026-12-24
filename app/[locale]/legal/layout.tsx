import LocaleSwitcher from "../components/LocaleSwitcher";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { platform } from "@/app/lib/platform";
import "../empresa/agenda.css";
export default async function LegalPagesLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations("legalDocs");
  const f = await getTranslations("legal.footer");
  const root = "/" + locale;
  return (
    <div className="agenda">
      <header>
        <Link className="mark" href={root}>
          <i />
          {platform.name}
        </Link>
        <LocaleSwitcher />
        <Link href={root + "/ayuda"}>{t("help")}</Link>
      </header>
      <main className="legalCopy" id="main-content" tabIndex={-1}>
        <nav className="row">
          {[
            ["legal-notice", "legalNotice"],
            ["privacy", "privacy"],
            ["cookies", "cookies"],
            ["use-terms", "useTerms"],
            ["terms-and-conditions", "termsAndConditions"],
          ].map(([path, label]) => (
            <Link key={path} href={root + "/legal/" + path}>
              {f(label)}
            </Link>
          ))}
          <Link href={root + "/legal/processing"}>{t("processingTitle")}</Link>
        </nav>
        <section>{children}</section>
      </main>
    </div>
  );
}
