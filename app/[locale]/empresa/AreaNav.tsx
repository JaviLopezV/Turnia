import Link from "next/link";
import { useLocale } from "next-intl";
import { agendaText } from "@/app/lib/agenda-language";

export function AreaSwitch({ business = false }: { business?: boolean }) {
  const locale = useLocale();
  const t = agendaText(locale);
  return (
    <nav className="areaSwitch" aria-label={t("Tipo de cuenta")}>
      <Link
        href={`/${locale}/cliente`}
        aria-current={!business ? "page" : undefined}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="7" r="4" />
          <path d="M4 21v-2a8 6 0 0 1 16 0v2" />
        </svg>
        {t("Cliente")}
      </Link>
      <Link
        href={`/${locale}/empresa/acceso`}
        aria-current={business ? "page" : undefined}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 12v9h16v-9M3 9l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M9 21v-6h6v6" />
        </svg>
        {t("Empresa")}
      </Link>
    </nav>
  );
}

const icons: Record<string, string> = {
  inicio: "M3 10 12 3l9 7v11h-6v-7H9v7H3z",
  turnos: "M3 6h18v15H3zM3 10h18M8 3v5m8-5v5M7 15h3",
  clientes:
    "M15 21a7 7 0 0 0-14 0M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4a4 4 0 0 1 0 8m1 3q5 1 5 6",
  servicios: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  compartir: "M12 15V3m-5 5 5-5 5 5M4 13v8h16v-8",
  perfil: "M3 7h6m4 0h8M3 17h10m4 0h4M9 4h4v6H9zM13 14h4v6h-4z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  favorites: "M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6z",
  profile: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
};
export function PanelNav({
  items,
  current,
  label,
}: {
  items: { id: string; title: string; href: string }[];
  current: string;
  label: string;
}) {
  const t = agendaText(useLocale());
  const links = items.map(({ id, title, href }) => (
    <Link
      key={id}
      href={href}
      aria-current={current === id ? "page" : undefined}
    >
      <svg
        aria-hidden="true"
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          d={icons[id] ?? (id === "bookings" ? icons.turnos : icons.inicio)}
        />
      </svg>
      {title}
    </Link>
  ));
  const secondary = items.slice(3).find((item) => item.id === current);
  return (
    <nav className="panelNav" aria-label={label}>
      <div className="panelWide">{links}</div>
      <div className="panelCompact">
        {links.length === 4 ? (
          <div className="accountLinks">{links}</div>
        ) : (
          <>
            <div>{links.slice(0, 3)}</div>
            <details key={current}>
              <summary>{secondary?.title ?? t("Más opciones")}</summary>
              <div>{links.slice(3)}</div>
            </details>
          </>
        )}
      </div>
    </nav>
  );
}
