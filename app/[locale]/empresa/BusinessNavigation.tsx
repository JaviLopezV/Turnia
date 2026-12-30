import Link from "next/link";
import { useLocale } from "next-intl";
import AddRounded from "@mui/icons-material/AddRounded";
import BarChartOutlined from "@mui/icons-material/BarChartOutlined";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import PeopleOutline from "@mui/icons-material/PeopleOutline";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";
import ShareOutlined from "@mui/icons-material/ShareOutlined";
import SpaceDashboardOutlined from "@mui/icons-material/SpaceDashboardOutlined";
import PanelNav from "./PanelNav";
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
  politicas: "Reservas",
  privacy: "Privacidad",
};

function sectionFor(tab: string) {
  return sections.find(({ tabs }) => tabs.includes(tab));
}

export function businessTab(tab?: string) {
  return tab && (tab === "compartir" || sectionFor(tab)) ? tab : "inicio";
}

export function sectionTitle(tab: string) {
  return sectionFor(tab)?.title ?? "Compartir";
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
    <>
      <small className="railLabel">{t("Panel del negocio")}</small>
      <PanelNav current={current} label={t("Panel del negocio")}>
        {sections.map(({ tabs, title, icon: Icon }) => (
          <Link
            key={tabs[0]}
            href={`/${locale}/empresa?tab=${tabs[0]}`}
            aria-current={tabs.includes(current) ? "location" : undefined}
          >
            <Icon fontSize="small" />
            {t(title)}
          </Link>
        ))}
        <Link
          href={`/${locale}/equipo?admin=1`}
          aria-current={current === "equipo" ? "page" : undefined}
        >
          <PeopleOutline fontSize="small" />
          {t("Equipo")}
        </Link>
      </PanelNav>
      <nav className="bookingActions" aria-label={t("Página de reservas")}>
        <small className="railLabel">{t("Página de reservas")}</small>
        <Link
          href={`/${locale}/reservar/${business.slug}?preview=1`}
          aria-current={current === "ver" ? "page" : undefined}
          aria-label={t("Ver página de reservas")}
          title={t("Ver página de reservas")}
        >
          <VisibilityOutlined fontSize="small" />
          <span>{t("Ver")}</span>
        </Link>
        <Link
          href={`/${locale}/empresa?tab=compartir`}
          aria-current={current === "compartir" ? "page" : undefined}
          aria-label={t("Compartir")}
          title={t("Compartir")}
        >
          <ShareOutlined fontSize="small" />
          <span>{t("Compartir")}</span>
        </Link>
      </nav>
    </>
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
