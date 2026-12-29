"use client";
import { useActionState } from "react";
import Link from "next/link";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import PersonOutlineRounded from "@mui/icons-material/PersonOutlineRounded";
import { useLocale } from "next-intl";
import { agendaText } from "@/app/lib/agenda-language";
import { searchDirectory } from "./directory-actions";

type Results = Awaited<ReturnType<typeof searchDirectory>>;

export default function Directory({ initial }: { initial: Results }) {
  const t = agendaText(useLocale());
  const [{ index, more, q, customers }, submit, pending] = useActionState(
    async (_: Results, data: FormData) => searchDirectory(data),
    initial,
  );
  return (
    <section className="directory" aria-busy={pending}>
      <form
        id="directorySearch"
        action={submit}
        role="search"
        className="tools"
      >
        <input
          type="search"
          name="q"
          defaultValue={q}
          maxLength={90}
          autoComplete="off"
          aria-label={t("Nombre o correo")}
          placeholder={t("Nombre o correo")}
        />
        <button className="light" disabled={pending}>
          {pending ? t("Cargando…") : t("Buscar")}
        </button>
      </form>
      {!customers.length && <p role="status">{t("Sin resultados")}</p>}
      {customers.map(({ name, email, visits }) => (
        <details key={email}>
          <summary>
            <span className="monogram">
              <PersonOutlineRounded />
            </span>
            <span>
              {name}
              <small>{email}</small>
            </span>
            <small>
              {visits.length} {t(visits.length === 1 ? "cita" : "citas")}
            </small>
            <ExpandMoreRounded />
          </summary>
          {visits.map((visit) => (
            <Link className="summaryLine" key={visit.id} href={visit.href}>
              <span>
                {visit.title}
                <small>{visit.date}</small>
              </span>
              {visit.state} →
            </Link>
          ))}
        </details>
      ))}
      <div className="row">
        {index > 0 && (
          <button
            form="directorySearch"
            name="page"
            value={index - 1}
            className="light"
            disabled={pending}
          >
            ← {t("Atrás")}
          </button>
        )}
        {more && (
          <button
            form="directorySearch"
            name="page"
            value={index + 1}
            className="light"
            disabled={pending}
          >
            {t("Siguiente")} →
          </button>
        )}
      </div>
    </section>
  );
}
