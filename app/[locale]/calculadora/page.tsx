import Link from "next/link";
import { Frame } from "../empresa/ui";
import { publicMetadata, calculatorCopy } from "@/app/lib/seo";
import { salon, capacity } from "@/app/lib/capacity";
import Planner from "./Planner";
import "./planner.css";

export const generateMetadata = publicMetadata("calculator");

const guide = {
  es: [
    "¿Cuántas citas caben en una mañana?",
    "De 9:00 a 13:00 caben cinco cortes de 40 minutos con diez minutos de limpieza entre clientes. El último termina a las 13:00. Si necesitas limpiar también al final, adelanta el cierre de la calculadora a las 12:50.",
    "Para una clase de 50 minutos con diez de descanso, de 17:00 a 20:00 caben tres grupos. Con ocho plazas por grupo puedes recibir a 24 personas. La calculadora cuenta turnos completos en una sola agenda. Si cierras al mediodía, calcula cada franja por separado y suma las plazas.",
    "Crear mi agenda",
    "Probar la demo",
  ],
  en: [
    "How many appointments fit in a morning?",
    "From 09:00 to 13:00 you can fit five 40-minute haircuts with ten minutes for cleaning between clients. The last cut ends at 13:00. If you also need time to clean afterwards, set closing time to 12:50.",
    "From 17:00 to 20:00 you can run three 50-minute classes with ten-minute breaks. Eight seats per class give you room for 24 people. Only complete sessions in one calendar count. For a lunch break, calculate each block separately and add the seats together.",
    "Create my calendar",
    "Try the demo",
  ],
  ca: [
    "Quantes cites caben en un matí?",
    "De 9:00 a 13:00 hi caben cinc talls de cabell de 40 minuts amb deu minuts de neteja entre clients. L’últim acaba a les 13:00. Si també necessites netejar al final, avança el tancament de la calculadora a les 12:50.",
    "De 17:00 a 20:00 hi caben tres classes de 50 minuts amb deu minuts de descans. Amb vuit places per grup pots rebre 24 persones. Només comptem torns complets en una agenda. Si tanques al migdia, calcula cada franja per separat i suma les places.",
    "Crea la meva agenda",
    "Prova la demo",
  ],
};
export default async function Calculator({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ plan?: string | string[] }>;
}) {
  const { locale } = await params;
  const lang = locale === "ca" || locale === "en" ? locale : "es";
  const { plan } = await searchParams;
  const values =
    typeof plan === "string" && plan.length < 40 ? plan.split(",") : [];
  const [title, description] = calculatorCopy[lang];
  const [question, first, second, signup, demo] = guide[lang];
  return (
    <Frame back>
      <article className="capacity">
        <h1>{title}</h1>
        <p>{description}</p>
        <Planner locale={lang} initial={capacity(values) ? values : salon} />
        <h2>{question}</h2>
        <p>{first}</p>
        <p>{second}</p>
        <Link className="cta" href={"/" + lang + "/empresa/registro"}>
          {signup} ↗
        </Link>{" "}
        <Link className="cta light" href={"/" + lang + "#como-funciona"}>
          {demo}
        </Link>
      </article>
    </Frame>
  );
}
