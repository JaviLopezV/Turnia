import Link from "next/link";
import { Frame } from "./empresa/ui";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/app/lib/auth";
import { enforceFoPageStatus } from "@/app/lib/pages";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function Home({ params }: Props) {
  const { locale } = await params;

  const session = await getServerSession(authOptions);

  if (!session) {
    return (
      <Frame>
        <div className="hero">
          <div>
            <small>Reservas para profesionales</small>
            <h1>Tu agenda, abierta a tus clientes.</h1>
            <p>
              Publica citas o clases, fija tus tarifas y comparte un enlace para
              que tus clientes elijan su horario.
            </p>
            <Link className="cta" href="/es/empresa#alta">
              Crear mi agenda →
            </Link>
            <p>
              <Link href={`/${locale}/home`}>Acceder al portal de clases</Link>
            </p>
          </div>
          <section>
            <small>Agenda de ejemplo</small>
            <h2>Martes, 15 de diciembre</h2>
            {[
              ["09:00", "Consulta dental", "30 min · 1 plaza"],
              ["11:00", "Pilates en grupo", "55 min · 8 plazas"],
              ["16:30", "Clase de piano", "45 min · 1 plaza"],
              ["18:00", "Entrenamiento funcional", "60 min · 12 plazas"],
            ].map(([time, title, info]) => (
              <div key={time} className="sample">
                <strong>{time}</strong>
                <div>
                  <b>{title}</b>
                  <br />
                  {info}
                </div>
              </div>
            ))}
          </section>
        </div>
        <p>¿Quieres reservar? Abre el enlace que te ha facilitado tu centro.</p>
      </Frame>
    );
  }

  const role = (session.user as { role?: string })?.role;

  // Ajusta estas rutas a las reales de tu proyecto
  if (role === "ADMIN" || role === "SUPERADMIN") {
    redirect(`/${locale}/bo/classes`);
  }

  // CLIENT (o cualquier otro caso)
  // Home ahora se puede controlar desde BO (ACTIVE / UNDER_CONSTRUCTION / INACTIVE)
  await enforceFoPageStatus({ locale, path: "/home" });
  redirect(`/${locale}/home`);
  // redirect(`/home`);
}
