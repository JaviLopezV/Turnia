import Link from "next/link";
import { useLocale } from "next-intl";
import { agendaText } from "@/app/lib/agenda-language";
import {
  searchBusinesses,
  searchPageSize,
  searchText,
} from "@/app/lib/business-search";
import { when } from "@/app/lib/agenda";
import SubmitButton from "@/app/SubmitButton";
import { account } from "./actions";

export function SearchBox({
  query = "",
  available = false,
  compact = false,
}: {
  query?: string;
  available?: boolean;
  compact?: boolean;
}) {
  const locale = useLocale(),
    t = agendaText(locale);
  return (
    <form
      className="findBusiness"
      role="search"
      action={`/${locale}/cliente#negocios`}
      method="get"
    >
      <input type="hidden" name="tab" value="search" />
      <label htmlFor="find-business">{t("Buscar negocios")}</label>
      <div>
        <input
          id="find-business"
          name="q"
          maxLength={160}
          type="search"
          defaultValue={query}
          placeholder={t("Nombre, actividad, servicio o enlace")}
        />
        <button type="submit">{t("Buscar")}</button>
      </div>
      {compact ? (
        <Link href="?tab=search#negocios">{t("Explorar negocios")} →</Link>
      ) : (
        <div className="row">
          <label className="check">
            <input
              type="checkbox"
              name="free"
              value="1"
              defaultChecked={available}
            />
            {t("Solo con plazas libres")}
          </label>
          {(query || available) && (
            <Link href="?tab=search#negocios">{t("Quitar filtros")}</Link>
          )}
        </div>
      )}
    </form>
  );
}

export default async function BusinessSearch({
  customerId,
  locale,
  q,
  available,
  page,
}: {
  customerId: string;
  locale: string;
  q?: string;
  available: boolean;
  page: number;
}) {
  const t = agendaText(locale),
    query = searchText(q);
  const { items, total } = await searchBusinesses(
    customerId,
    locale,
    query,
    available,
    page,
  );
  const href = (n: number) =>
    "?" +
    new URLSearchParams({
      tab: "search",
      q: query,
      page: String(n),
      ...(available ? { free: "1" } : {}),
    });
  return (
    <section className="businessSearch" id="negocios">
      <SearchBox
        key={JSON.stringify([query, available])}
        query={query}
        available={available}
      />
      <p role="status">
        {t("Resultados")} · {total}
      </p>
      {!items.length && (
        <p className="emptyCopy">
          {t(
            "No encontramos negocios. Prueba otro nombre o revisa los filtros.",
          )}{" "}
          <Link href="?tab=search#negocios">{t("Explorar negocios")}</Link>
        </p>
      )}
      <div className="businessResults">
        {items.map((b) => {
          const url = `/${locale}/reservar/${b.slug}`;
          return (
            <article key={b.slug}>
              <small>{t(b.sector)}</small>
              <h2>
                <Link href={url} prefetch={false}>
                  {b.name}
                </Link>
              </h2>
              <small>/{b.slug}</small>
              {b.start && b.title ? (
                <p>
                  <strong>{b.title}</strong>
                  <br />
                  {when(b.start, locale)}
                </p>
              ) : (
                <p>{t("Sin plazas disponibles ahora")}</p>
              )}
              <div className="row">
                <Link
                  className="cta"
                  prefetch={false}
                  href={
                    b.slot ? url + "?slot=" + encodeURIComponent(b.slot) : url
                  }
                >
                  {t(b.slot ? "Ver turno" : "Ver agenda")} →
                </Link>
                <form action={account}>
                  <input type="hidden" name="slug" value={b.slug} />
                  <input type="hidden" name="from" value="search" />
                  <input type="hidden" name="q" value={query} />
                  <input
                    type="hidden"
                    name="free"
                    value={available ? "1" : "0"}
                  />
                  <input type="hidden" name="page" value={page} />
                  <SubmitButton
                    className="light"
                    value={b.favorite ? "unstar" : "star"}
                  >
                    {b.favorite ? "★ " : "☆ "}
                    {t(
                      b.favorite ? "Quitar de favoritos" : "Añadir a favoritos",
                    )}
                  </SubmitButton>
                </form>
              </div>
            </article>
          );
        })}
      </div>
      <div className="row">
        {page > 1 && (
          <Link href={href(page - 1) + "#negocios"}>← {t("Anterior")}</Link>
        )}
        {page * searchPageSize < total && (
          <Link href={href(page + 1) + "#negocios"}>{t("Siguiente")} →</Link>
        )}
      </div>
    </section>
  );
}
