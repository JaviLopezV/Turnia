import Link from "next/link";
import { useLocale } from "next-intl";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import PersonOutlineRounded from "@mui/icons-material/PersonOutlineRounded";
import { platform } from "@/app/lib/platform";
import { agendaText } from "@/app/lib/agenda-language";
import CalendarArt from "./CalendarArt";
import PanelTheme from "./PanelTheme";
import LocaleSwitcher from "./LocaleSwitcher";
import "../empresa/agenda.css";
import "./access.css";

export default function AccessLayout({
  business = false,
  children,
}: {
  business?: boolean;
  children: React.ReactNode;
}) {
  const locale = useLocale();
  const t = agendaText(locale);
  const Icon = business ? StorefrontOutlined : PersonOutlineRounded;
  return (
    <div className="agenda accessPage">
      <aside className="accessVisual">
        <Link href={`/${locale}`} className="mark">
          <i />
          {platform.name}
        </Link>
        <div>
          <CalendarArt />
          <p>
            {t(
              business
                ? "Tu negocio, a tu ritmo."
                : "Tus citas, en un solo lugar.",
            )}
          </p>
        </div>
      </aside>
      <header>
        <LocaleSwitcher />
        <PanelTheme locale={locale} />
        <Link href={`/${locale}/ayuda#${business ? "negocios" : "clientes"}`}>
          {t("Ayuda")}
        </Link>
        <Link href={`/${locale}/${business ? "cliente" : "empresa"}`}>
          {t(business ? "Área de clientes" : "Área de empresas ↗")}
        </Link>
      </header>
      <main id="main-content" tabIndex={-1}>
        <div className="accessArea">
          <Icon fontSize="small" />
          {t(business ? "Panel del negocio" : "Área de clientes")}
        </div>
        {children}
      </main>
    </div>
  );
}
