import { useLocale, useTranslations } from "next-intl";
import { legalVersion } from "@/app/lib/legal";

export default function Agreement() {
  const locale = useLocale();
  const t = useTranslations("legalDocs");
  return (
    <fieldset className="stack agreement">
      <legend>
        {t("usageTitle")} · v{legalVersion.slice(0, 10)}
      </legend>
      <input type="hidden" name="version" value={legalVersion} />
      {(["usage", "processing", "nonMedical"] as const).map((name) => (
        <div key={name}>
          {name !== "nonMedical" && (
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={`/${locale}/legal/${name === "usage" ? "use-terms" : "processing"}`}
            >
              {t(name + "Title")} ↗
            </a>
          )}
          <label className="check">
            <input type="checkbox" name={name} value="yes" required />
            {t(name + "Ack")}
          </label>
        </div>
      ))}
    </fieldset>
  );
}
