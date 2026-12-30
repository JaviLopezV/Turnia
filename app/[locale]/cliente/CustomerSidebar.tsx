import SpaceDashboardOutlined from "@mui/icons-material/SpaceDashboardOutlined";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import HistoryRounded from "@mui/icons-material/HistoryRounded";
import FavoriteBorderRounded from "@mui/icons-material/FavoriteBorderRounded";
import PersonOutlineRounded from "@mui/icons-material/PersonOutlineRounded";
import LockOutlined from "@mui/icons-material/LockOutlined";
import ShieldOutlined from "@mui/icons-material/ShieldOutlined";
import WorkOutline from "@mui/icons-material/WorkOutline";
import Link from "next/link";
import PanelNav from "../empresa/PanelNav";
import { prisma } from "@/app/lib/prisma";
import { agendaText } from "@/app/lib/agenda-language";

export function customerTabs(locale: string) {
  const t = agendaText(locale);
  const tabs = [
    { id: "", label: t("Inicio"), icon: SpaceDashboardOutlined },
    { id: "bookings", label: t("Mis reservas"), icon: CalendarMonthOutlined },
    { id: "history", label: t("Historial"), icon: HistoryRounded },
    { id: "favorites", label: t("Favoritos"), icon: FavoriteBorderRounded },
  ];
  const accountTabs = [
    { id: "profile", label: t("Mi perfil"), icon: PersonOutlineRounded },
    { id: "security", label: t("Seguridad"), icon: LockOutlined },
    { id: "privacy", label: t("Privacidad"), icon: ShieldOutlined },
  ];
  return { tabs, accountTabs };
}
export default async function CustomerSidebar({
  me,
  locale,
  current,
  back = "",
}: {
  me: { id: string; email: string };
  locale: string;
  current: string;
  back?: string;
}) {
  const t = agendaText(locale),
    { tabs, accountTabs } = customerTabs(locale);
  const home = "/" + locale + "/cliente";
  const link = (tab: string) =>
    home + "?tab=" + tab + (back ? "&slug=" + back : "");
  const teams = await prisma.teamMember.findMany({
    where: {
      enabled: true,
      business: { suspendedAt: null },
      OR: [
        { customerId: me.id },
        { customerId: null, email: me.email, expires: { gt: new Date() } },
      ],
    },
    select: { customerId: true },
  });
  const pending = teams.filter((m) => !m.customerId).length;
  const tabLink = ({ id, label, icon: Icon }: (typeof tabs)[number]) => (
    <Link
      aria-current={current === id ? "page" : undefined}
      key={id}
      href={link(id)}
    >
      <Icon fontSize="small" />
      {id === "bookings" ? (
        <>
          <span className="fullLabel">{label}</span>
          <span className="mobileLabel">{t("Reservas")}</span>
        </>
      ) : (
        label
      )}
    </Link>
  );
  return (
    <>
      <small className="railLabel">{t("Área de clientes")}</small>
      <PanelNav
        key={current}
        className="accountTabs"
        current={current}
        label={t("Área de clientes")}
        account={{
          label: t("Cuenta"),
          active: accountTabs.some(({ id }) => id === current),
          links: accountTabs.map(tabLink),
        }}
      >
        {tabs.map(tabLink)}
        {teams.length > 0 && (
          <Link href={"/" + locale + "/equipo"}>
            <WorkOutline fontSize="small" />
            <span className="fullLabel">{t("Área profesional")}</span>
            <span className="mobileLabel">{t("Equipo")}</span>
            {pending > 0 && (
              <strong aria-label={t("Invitaciones") + " " + pending}>
                ({pending})
              </strong>
            )}
          </Link>
        )}
      </PanelNav>
    </>
  );
}
