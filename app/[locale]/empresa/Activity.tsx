import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";
import { sectors } from "@/app/lib/sectors";

export default function Activity({ current }: { current?: string }) {
  const t = agendaText(useLocale());
  return (
    <label>
      {t("Actividad")}
      <select
        name="sector"
        required
        defaultValue={sectors.find((s) => s === current) ?? ""}
      >
        <option value="" disabled>
          {t("Elige una actividad no sanitaria")}
        </option>
        {sectors.map((sector) => (
          <option key={sector} value={sector}>
            {t(sector)}
          </option>
        ))}
      </select>
    </label>
  );
}
