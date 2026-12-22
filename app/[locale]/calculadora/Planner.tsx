"use client";
import { useState } from "react";
import { capacity, group, salon } from "@/app/lib/capacity";

const labels = {
  es: {
    fields: [
      "Apertura",
      "Cierre",
      "Duración (min)",
      "Pausa entre turnos (min)",
      "Plazas por turno",
    ],
    examples: ["Peluquería", "Clases en grupo"],
    results: ["Turnos", "Plazas totales", "Minutos libres al final"],
    invalid: "Revisa las horas del mismo día, la duración y las plazas.",
    share: "Copiar enlace al horario",
    copied: "Enlace copiado",
    more: "Ver horario completo",
    empty: "El turno no cabe en este horario.",
  },
  en: {
    fields: [
      "Opening time",
      "Closing time",
      "Duration (min)",
      "Gap between sessions (min)",
      "Seats per session",
    ],
    examples: ["Hair salon", "Group classes"],
    results: ["Sessions", "Total seats", "Minutes left at the end"],
    invalid: "Check the times within the same day, duration and seats.",
    share: "Copy schedule link",
    copied: "Link copied",
    more: "View full schedule",
    empty: "The session does not fit in these hours.",
  },
  ca: {
    fields: [
      "Obertura",
      "Tancament",
      "Durada (min)",
      "Pausa entre torns (min)",
      "Places per torn",
    ],
    examples: ["Perruqueria", "Classes en grup"],
    results: ["Torns", "Places totals", "Minuts lliures al final"],
    invalid: "Revisa les hores del mateix dia, la durada i les places.",
    share: "Copia l’enllaç a l’horari",
    copied: "Enllaç copiat",
    more: "Mostra tot l’horari",
    empty: "El torn no cap en aquest horari.",
  },
};
function clock(n: number) {
  return [Math.floor(n / 60), n % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}
export default function Planner({
  locale,
  initial,
  presets,
}: {
  locale: keyof typeof labels;
  initial: string[];
  presets?: { name: string; values: string[] }[];
}) {
  const t = labels[locale];
  const [values, set] = useState(initial);
  const [message, notify] = useState("");
  const result = capacity(values);
  const examples =
    presets ??
    t.examples.map((name, i) => ({ name, values: i ? group : salon }));
  function update(next: string[]) {
    set(next);
    notify("");
  }
  async function share() {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set("plan", values.join(","));
    try {
      await navigator.clipboard.writeText(url.href);
      notify(t.copied);
    } catch {
      notify(url.href);
    }
  }
  return (
    <div className="planner">
      <div>
        {examples.map(({ name, values: example }) => (
          <button
            className="light"
            key={name}
            aria-pressed={example.every((v, i) => v === values[i])}
            onClick={() => update(example)}
          >
            {name}
          </button>
        ))}
        <div className="inputs">
          {t.fields.map((name, i) => (
            <label key={name}>
              {name}
              <input
                type={i < 2 ? "time" : "number"}
                min={i < 2 ? undefined : i === 3 ? 0 : 1}
                max={i < 2 ? undefined : 9999}
                value={values[i]}
                onChange={(e) =>
                  update(values.map((v, j) => (i === j ? e.target.value : v)))
                }
              />
            </label>
          ))}
        </div>
      </div>
      <div>
        {result ? (
          <>
            <dl aria-live="polite">
              {[result.slots.length, result.total, result.remaining].map(
                (n, i) => (
                  <div key={i}>
                    <dt>{t.results[i]}</dt>
                    <dd>{n}</dd>
                  </div>
                ),
              )}
            </dl>
            {result.total > 0 ? (
              <>
                <details>
                  <summary>{t.more}</summary>
                  <ol>
                    {result.slots.map((n) => (
                      <li key={n}>
                        {clock(n)} – {clock(n + result.duration)}
                      </li>
                    ))}
                  </ol>
                </details>
                <button onClick={share}>{t.share}</button>
                <span role="status">{message}</span>
              </>
            ) : (
              <p>{t.empty}</p>
            )}
          </>
        ) : (
          <p role="alert">{t.invalid}</p>
        )}
      </div>
    </div>
  );
}
