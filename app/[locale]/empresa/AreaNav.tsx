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
