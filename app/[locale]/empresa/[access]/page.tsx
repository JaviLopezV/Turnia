import DataNotice from "../../components/DataNotice";
import { googleEnabled } from "@/app/lib/customer";
import {
  googleTicketKey,
  pendingBusinessGoogle,
} from "@/app/lib/business-google";
import { AreaSwitch } from "../AreaNav";
import PasswordInput from "../PasswordInput";
import { agendaText } from "@/app/lib/agenda-language";
import { cookies } from "next/headers";
import SubmitButton from "@/app/SubmitButton";
import { pendingCode } from "@/app/lib/business-codes";
import { access as requestAccess, confirmAccount } from "../actions";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { owner } from "@/app/lib/owner";
import { Credentials, Frame, Notice } from "../ui";
export default async function Account({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; access: string }>;
  searchParams: Promise<{ msg?: string; slug?: string; google?: string }>;
}) {
  const { locale, access } = await params;
  const t = agendaText(locale);
  if (
    !["registro", "acceso", "verificar", "recuperar", "restablecer"].includes(
      access,
    )
  )
    notFound();
  const root = "/" + locale + "/empresa";
  if (await owner()) redirect(root);
  const { msg, slug, google } = await searchParams;
  if (access === "recuperar")
    return (
      <Frame back>
        <section className="accountBox">
          <h1>{t("Recupera tu contraseña")}</h1>
          <p>
            {t(
              "Introduce el correo de acceso de tu negocio. Si hay una cuenta asociada, recibirás un código de seis cifras.",
            )}
          </p>
          <Notice msg={msg} />
          <form className="stack" action={requestAccess}>
            <label>
              {t("Correo de acceso")}
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                maxLength={254}
              />
            </label>
            <SubmitButton value="recover">{t("Enviar código")}</SubmitButton>
          </form>
          <p>
            <Link href={root + "/acceso"}>{t("Volver a iniciar sesión")}</Link>
          </p>
        </section>
      </Frame>
    );
  if (access === "verificar" || access === "restablecer") {
    const signup = access === "verificar";
    const purpose = signup ? "signup" : "recover";
    const restart = root + (signup ? "/registro" : "/recuperar");
    const nonce = (await cookies()).get("agenda-" + purpose)?.value;
    const current = await pendingCode(nonce || "", purpose);
    if (!current) redirect(restart + "?msg=expired");
    return (
      <Frame back>
        <section className="accountBox">
          <h1>
            {signup ? t("Verifica tu correo") : t("Elige una nueva contraseña")}
          </h1>
          <p>
            {signup
              ? t("Hemos enviado un código a") + " "
              : t("Si existe una cuenta, recibirás un código en") + " "}
            <strong>{current.email}</strong>.
          </p>
          <Notice msg={msg} />
          <form className="stack" action={confirmAccount}>
            <input type="hidden" name="purpose" value={purpose} />
            <label>
              {t("Código de seis cifras")}
              <input
                name="code"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="000000"
              />
              <small>{t("Caduca en 10 minutos. Tienes cinco intentos.")}</small>
            </label>
            {!signup && (
              <>
                <PasswordInput
                  label={t("Nueva contraseña")}

                  name="password"
                  required
                  minLength={10}
                  autoComplete="new-password"
                  placeholder={t("Mínimo 10 caracteres")}
                />
                <PasswordInput
                  label={t("Repite la contraseña")}

                  name="repeat"
                  required
                  minLength={10}
                  autoComplete="new-password"
                />
              </>
            )}
            <SubmitButton value={signup ? "activate" : "updatePassword"}>
              {signup
                ? t("Verificar y crear mi agenda")
                : t("Cambiar contraseña")}
            </SubmitButton>
          </form>
          <form action={confirmAccount}>
            <input type="hidden" name="purpose" value={purpose} />
            <p>
              <small>
                {t(
                  "¿No lo has recibido? Puedes pedir otro código pasado un minuto.",
                )}
              </small>
            </p>
            <SubmitButton className="light" value="resend">
              {t("Reenviar código")}
            </SubmitButton>
          </form>
          <p>
            <Link href={restart}>{t("Cambiar correo")}</Link>
          </p>
        </section>
      </Frame>
    );
  }
  const signup = access === "registro";
  const ticket =
    google === "1" && googleEnabled
      ? await pendingBusinessGoogle(
          (await cookies()).get(googleTicketKey)?.value ?? "",
        )
      : null;
  if (google === "1" && (!ticket || signup === !!ticket.businessId))
    redirect(root + "/" + access + "?msg=expired");
  const initialSlug =
    typeof slug === "string" &&
    slug.length <= 60 &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
      ? slug
      : "";
  const start =
    "/api/customer/google/callback?" +
    new URLSearchParams({ start: locale, area: "empresa", slug: initialSlug });
  return (
    <Frame back>
      <section className="accountBox">
        <AreaSwitch business />
        <h1>
          {ticket && !signup
            ? t("Vincular Google")
            : signup
              ? t("Registra tu negocio")
              : t("Iniciar sesión")}
        </h1>
        <Notice msg={msg} />
        <DataNotice />
        {googleEnabled && !ticket && (
          <>
            <a className="businessGoogle" href={start}>
              {t("Continuar con Google")}
            </a>
            <div className="businessDivider">{t("o con correo")}</div>
          </>
        )}
        <p>
          {ticket
            ? signup
              ? ticket.authoritative
                ? t(
                    "Google ha verificado tu correo. Completa los datos de tu negocio.",
                  )
                : t(
                    "Completa los datos de tu negocio. Te enviaremos un código para confirmar el correo.",
                  )
              : t(
                  "Ya hay un negocio con este correo. Confirma su contraseña de BookMyHour para vincular Google.",
                )
            : signup
              ? t("Te enviaremos un código por correo para activar tu agenda.")
              : t("Accede con el correo de tu empresa.")}
        </p>
        {ticket && (
          <p>
            <strong>{ticket.email}</strong> ·{" "}
            <a href={start}>{t("Cambiar cuenta")}</a>
          </p>
        )}
        <Credentials
          google={
            ticket
              ? { email: ticket.email, authoritative: ticket.authoritative }
              : undefined
          }
          signup={signup}
          initialSlug={initialSlug}
        />
        <p className="accessLinks">
          {!signup && (
            <>
              <Link href={root + "/recuperar"}>
                {t("¿Has olvidado tu contraseña?")}
              </Link>
              <br />
            </>
          )}
          {ticket ? (
            <Link href={root + "/" + access}>{t("Continuar sin Google")}</Link>
          ) : (
            <>
              {signup ? t("¿Ya tienes cuenta?") : t("¿Aún no tienes cuenta?")}{" "}
              <Link href={root + (signup ? "/acceso" : "/registro")}>
                {signup ? t("Inicia sesión") : t("Registra tu negocio")}
              </Link>
            </>
          )}
        </p>
      </section>
    </Frame>
  );
}
