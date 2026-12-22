import Link from "next/link";
import { notFound } from "next/navigation";
import { sectors, sectorLabels, sectorLanguage } from "@/app/lib/sector-pages";
import { metadataFor } from "@/app/lib/seo";
import { capacity } from "@/app/lib/capacity";
import { Frame } from "../empresa/ui";
import Planner from "../calculadora/Planner";
import "../calculadora/planner.css";
import "./sector.css";

type Props = {
  params: Promise<{ locale: string; sector: string }>;
  searchParams: Promise<{ plan?: string | string[] }>;
};
async function resolveSector(params: Props["params"]) {
  const { locale, sector } = await params;
  const item = sectors.find((s) => s.slug === sector);
  if (!item) notFound();
  const lang = sectorLanguage(locale);
  return { item, lang, content: item[lang] };
}
export async function generateMetadata({ params }: Props) {
  const { item, lang, content } = await resolveSector(params);
  return metadataFor(lang, "/" + item.slug, content[1], content[2]);
}
export default async function SectorPage({ params, searchParams }: Props) {
  const { item, lang, content } = await resolveSector(params);
  const [name, title, intro, first, second, q, a, q2, a2] = content;
  const [all, signup, simulate, faq, hint] = sectorLabels[lang];
  const { plan } = await searchParams;
  const values =
    typeof plan === "string" && plan.length < 40 ? plan.split(",") : [];
  const initial = capacity(values) ? values : item.plans[0];
  const register = "/" + lang + "/empresa/registro";
  return (
    <Frame back>
      <article className="capacity sectorPage">
        <Link href={"/" + lang + "#sectores"}>← {all}</Link>
        <h1>{title}</h1>
        <p>{intro}</p>
        <Link className="cta" href={register}>
          {signup} ↗
        </Link>
        <h2>{simulate}</h2>
        <p>{hint}</p>
        <Planner
          key={name + initial.join(",")}
          locale={lang}
          initial={initial}
          presets={[
            { name: first, values: item.plans[0] },
            { name: second, values: item.plans[1] },
          ]}
        />
        <h2>{faq}</h2>
        <h3>{q}</h3>
        <p>{a}</p>
        <h3>{q2}</h3>
        <p>{a2}</p>
        <Link className="cta" href={register}>
          {signup} ↗
        </Link>
      </article>
    </Frame>
  );
}
