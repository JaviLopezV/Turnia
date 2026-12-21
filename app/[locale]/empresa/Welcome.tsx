import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";
import Link from "next/link";
import Share from "./Share";

export default function Welcome({
  paused,
  slug,
  hasServices,
  reviewed,
  published,
}: {
  paused: boolean;
  slug: string;
  hasServices: boolean;
  reviewed: boolean;
  published: boolean;
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  const steps = [
    { title: t("Cuenta y contacto público"), href: "?tab=perfil", done: true },
    {
      title: t("Añadir un servicio y su tarifa"),
      href: "?tab=servicios",
      done: hasServices,
    },
    {
      title: t("Revisar y guardar las políticas"),
      href: "?tab=politicas",
      done: reviewed,
    },
    { title: t("Publicar un turno"), href: "?tab=horarios", done: published },
  ];
  const done = steps.filter((s) => s.done).length;
  return (
    <section className="welcome">
      <div className="row">
        <h2>
          {done === steps.length
            ? paused
              ? t("Configuración")
              : t("Agenda configurada")
            : t("Primeros pasos")}
        </h2>
        <strong>
          {done} {t("de")} {steps.length}
        </strong>
      </div>
      <progress
        value={done}
        max={steps.length}
        aria-label={t("Configuración de la agenda")}
      />
      {done < steps.length && (
        <ol>
          {steps.map((s) => (
            <li key={s.href}>
              <span aria-label={s.done ? t("Completado") : t("Pendiente")}>
                {s.done ? "✓" : "○"}
              </span>
              {paused &&
              ["?tab=horarios", "?tab=servicios"].includes(s.href) ? (
                s.title
              ) : (
                <Link href={s.href}>{s.title}</Link>
              )}
            </li>
          ))}
        </ol>
      )}
      {!paused && (
        <>
          <p>
            {published
              ? t(
                  "Comprueba qué horarios ven tus clientes antes de compartir el enlace.",
                )
              : t(
                  "El enlace ya funciona. Los clientes verán turnos cuando publiques horarios con plazas y suficiente antelación.",
                )}
          </p>
          <Share slug={slug} />
        </>
      )}
    </section>
  );
}
