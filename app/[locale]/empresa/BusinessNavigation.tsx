import Link from "next/link";
import { useLocale } from "next-intl";
import AddRounded from "@mui/icons-material/AddRounded";
import BarChartOutlined from "@mui/icons-material/BarChartOutlined";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import PeopleOutline from "@mui/icons-material/PeopleOutline";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";
import ShareOutlined from "@mui/icons-material/ShareOutlined";
import SpaceDashboardOutlined from "@mui/icons-material/SpaceDashboardOutlined";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import { agendaText } from "@/app/lib/agenda-language";

const sections = [
  { title: "Inicio", icon: SpaceDashboardOutlined, tabs: ["inicio"] },
  {
    title: "Turnos",
    icon: CalendarMonthOutlined,
    tabs: ["turnos", "historial", "horarios"],
  },
  { title: "Clientes", icon: PeopleOutline, tabs: ["clientes"] },
  { title: "Informes", icon: BarChartOutlined, tabs: ["informes"] },
  {
    title: "Ajustes",
    icon: SettingsOutlined,
    tabs: ["perfil", "servicios", "politicas", "privacy"],
  },
];

const labels: Record<string, string> = {
  turnos: "Próximos",
  historial: "Historial",
  horarios: "Publicar horarios",
  perfil: "Perfil",
  servicios: "Servicios",
  politicas: "Políticas",
  privacy: "Privacidad",
};

function sectionFor(tab: string) {
  return sections.find(({ tabs }) => tabs.includes(tab));
}

export function businessTab(tab?: string) {
  return tab && (tab === "compartir" || sectionFor(tab)) ? tab : "inicio";
}

export function BusinessSidebar({
  business,
  current,
}: {
  business: { name: string; sector: string; slug: string };
  current: string;
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  return (
    <aside className="businessSidebar" aria-label={business.name}>
      <div className="businessHeading">
        <StorefrontOutlined />
        <div>
          <h1>{business.name}</h1>
          <small>{t(business.sector)}</small>
        </div>
      </div>
      <nav className="businessTabs" aria-label={t("Panel del negocio")}>
        {sections.map(({ tabs, title, icon: Icon }) => (
          <Link
            key={tabs[0]}
            href={`?tab=${tabs[0]}`}
            aria-current={tabs.includes(current) ? "location" : undefined}
          >
            <Icon fontSize="small" />
            {t(title)}
          </Link>
        ))}
      </nav>
      <nav className="bookingActions" aria-label={t("Página de reservas")}>
        <small>{t("Página de reservas")}</small>
        <Link
          href={`/${locale}/reservar/${business.slug}?preview=1`}
          aria-label={t("Ver página de reservas")}
          title={t("Ver página de reservas")}
        >
          <VisibilityOutlined fontSize="small" />
          <span>{t("Ver")}</span>
        </Link>
        <Link
          href="?tab=compartir"
          aria-current={current === "compartir" ? "page" : undefined}
          aria-label={t("Compartir")}
          title={t("Compartir")}
        >
          <ShareOutlined fontSize="small" />
          <span>{t("Compartir")}</span>
        </Link>
      </nav>
    </aside>
  );
}

export function SectionNav({ current }: { current: string }) {
  const t = agendaText(useLocale());
  const section = sectionFor(current);
  if (!section || section.tabs.length === 1) return null;
  return (
    <nav className="sectionNav" aria-label={t(section.title)}>
      {section.tabs.map((tab) => (
        <Link
          key={tab}
          href={`?tab=${tab}`}
          className={tab === "horarios" ? "publishSlots" : undefined}
          aria-current={tab === current ? "page" : undefined}
        >
          {tab === "horarios" && <AddRounded fontSize="small" />}
          {t(labels[tab])}
        </Link>
      ))}
    </nav>
  );
}
