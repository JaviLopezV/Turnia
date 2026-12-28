"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useLocale } from "next-intl";
import { agendaText } from "@/app/lib/agenda-language";
import { publishFromCalendar } from "./actions";
import SlotFields, { type ServiceOption } from "./SlotFields";

const errors = {
  overlap: "Hay horarios pasados o solapados. No se ha publicado ningún turno.",
  clockChange:
    "La hora de inicio de alguna semana se salta o se repite por el cambio de hora. Elige otra hora de inicio. No se ha publicado ningún turno.",
  invalid: "Revisa el servicio y los acuerdos del negocio antes de publicar.",
};

export default function NewSlot({
  date,
  services,
  onPublished,
}: {
  date: string;
  services: ServiceOption[];
  onPublished: () => void;
}) {
  const locale = useLocale();
  const t = agendaText(locale);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  return (
    <section className="slotCard">
      <h2>{t("Crear turno")}</h2>
      <p>
        <time dateTime={date}>
          {new Date(date).toLocaleDateString(locale, {
            dateStyle: "full",
            timeZone: "UTC",
          })}
        </time>
      </p>
      {services.length ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            data.set("local", date + "T" + data.get("time"));
            setError("");
            startTransition(async () => {
              const result = await publishFromCalendar(data);
              if (result === "ok") onPublished();
              else setError(errors[result]);
            });
          }}
        >
          <fieldset className="stack slotFields" disabled={pending}>
            <SlotFields services={services}>
              <label>
                {t("Hora de inicio · hora peninsular española")}
                <input required type="time" name="time" />
              </label>
            </SlotFields>
            {error && (
              <div role="alert" className="notice">
                {t(error)}
              </div>
            )}
            <button type="submit" aria-busy={pending}>
              {pending ? t("Publicando horarios…") : t("Publicar horarios")}
            </button>
          </fieldset>
        </form>
      ) : (
        <p>
          <Link href="?tab=servicios">{t("Añade tu primer servicio")}</Link>{" "}
          {t("para publicar horarios.")}
        </p>
      )}
    </section>
  );
}
