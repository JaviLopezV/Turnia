import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { owner } from "@/app/lib/owner";
import { Credentials, Frame, Notice } from "../ui";
export default async function Account({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; access: string }>;
  searchParams: Promise<{ msg?: string; slug?: string }>;
}) {
  const { locale, access } = await params;
  if (access !== "registro" && access !== "acceso") notFound();
  const root = "/" + locale + "/empresa";
  if (await owner()) redirect(root);
  const { msg, slug } = await searchParams;
  const signup = access === "registro";
  return (
    <Frame back>
      <section className="accountBox">
        <h1>{signup ? "Registra tu negocio" : "Iniciar sesión"}</h1>
        <p>
          {signup
            ? "Crea tu cuenta para configurar los servicios y horarios de tu negocio."
            : "Accede con el correo de tu empresa."}
        </p>
        <Notice msg={msg} />
        <Credentials
          signup={signup}
          initialSlug={
            typeof slug === "string" &&
            slug.length <= 60 &&
            /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
              ? slug
              : ""
          }
        />
        <p>
          {signup ? "¿Ya tienes cuenta?" : "¿Aún no tienes cuenta?"}{" "}
          <Link href={root + (signup ? "/acceso" : "/registro")}>
            {signup ? "Inicia sesión" : "Registra tu negocio"}
          </Link>
        </p>
      </section>
    </Frame>
  );
}
