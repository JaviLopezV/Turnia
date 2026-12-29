import type { ReactNode } from "react";
import Link from "next/link";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import HelpOutlineRounded from "@mui/icons-material/HelpOutlineRounded";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import { useLocale } from "next-intl";
import { platform } from "@/app/lib/platform";
import { agendaText } from "@/app/lib/agenda-language";
import SubmitButton from "@/app/SubmitButton";
import PanelTheme from "../empresa/PanelTheme";
import LocaleSwitcher from "./LocaleSwitcher";
import "../empresa/agenda.css";
import "./workspace.css";

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();
}

export default function Workspace({
  name,
  subtitle,
  profile,
  section,
  navigation,
  logout,
  initialDark,
  children,
}: {
  name: string;
  subtitle: string;
  profile: string;
  section: string;
  navigation: ReactNode;
  logout: (data: FormData) => Promise<void>;
  initialDark?: boolean;
  children: ReactNode;
}) {
  const locale = useLocale();
  const t = agendaText(locale);
  const business = initialDark !== undefined;
  const area = t(business ? "Panel del negocio" : "Área de clientes");
  return (
    <div className="agenda workspace">
      <aside className="panelRail" aria-label={area}>
        <Link href={`/${locale}`} className="mark">
          <i />
          {platform.name}
        </Link>
        <div className="railMenu">{navigation}</div>
        <div className="railEnd">
          <Link
            href={`/${locale}/ayuda#${business ? "negocios" : "clientes"}`}
            aria-label={t("Ayuda")}
          >
            <HelpOutlineRounded fontSize="small" />
            <span>{t("Ayuda")}</span>
          </Link>
          <form action={logout}>
            <SubmitButton value="logout">
              <LogoutRounded fontSize="small" />
              <span>{t("Cerrar sesión")}</span>
            </SubmitButton>
          </form>
        </div>
      </aside>
      <header className="panelBar">
        <div className="panelPath">
          {area}
          <ChevronRightRounded fontSize="small" />
          <strong>{section}</strong>
        </div>
        <LocaleSwitcher />
        {business && <PanelTheme initialDark={initialDark} locale={locale} />}
        <Link className="panelProfile" href={profile} title={t("Mi perfil")}>
          <span className="monogram" aria-hidden="true">
            {initials(name)}
          </span>
          <span>
            {name}
            <small>{subtitle}</small>
          </span>
        </Link>
      </header>
      <main className="desk" id="main-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}

export function DashboardHeading({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  const locale = useLocale();
  return (
    <div className="dashboardHeading">
      <div>
        <h1>{title}</h1>
        <p>
          {new Date().toLocaleDateString(locale, {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "Europe/Madrid",
          })}
        </p>
      </div>
      {children}
    </div>
  );
}
