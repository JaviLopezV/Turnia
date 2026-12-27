import AgendaPasswordField from "../components/AgendaPasswordField";
import PanelTheme from "./PanelTheme";
import Agreement from "./Agreement";
import LocaleSwitcher from "../components/LocaleSwitcher";
import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";
import SubmitButton from "@/app/SubmitButton";
import { riskNotice } from "@/app/lib/protection";
import { platform } from "@/app/lib/platform";
import Link from "next/link";
import Activity from "./Activity";
import { access, manage } from "./actions";
import "./agenda.css";
export function Frame({
  children,
  logged = false,
  initialDark = false,
  back = false,
}: {
  children: React.ReactNode;
  logged?: boolean;
  initialDark?: boolean;
  back?: boolean;
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  return (
    <div className="agenda">
      <header>
        <Link href={`/${locale}`} className="mark">
          <i />
          {platform.name}
        </Link>
        <LocaleSwitcher />
        {logged && <PanelTheme initialDark={initialDark} locale={locale} />}
        <div className="agendaLinks">
          <Link
            className="helpLink"
            href={
              logged || back
                ? `/${locale}/ayuda#negocios`
                : `/${locale}/ayuda#clientes`
            }
          >
            {t("Ayuda")}
          </Link>
          {!logged && !back && (
            <Link href={`/${locale}/cliente`}>{t("Área de clientes")}</Link>
          )}
          {logged ? (
            <Action intent="logout">{t("Cerrar sesión")}</Action>
          ) : back ? (
            <Link href={`/${locale}`}>{t("Volver al inicio")}</Link>
          ) : (
            <Link href={`/${locale}/empresa`}>{t("Área de empresas ↗")}</Link>
          )}
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
export function Action({
  id,
  intent,
  history = false,
  children,
}: {
  id?: string;
  intent: string;
  history?: boolean;
  children: React.ReactNode;
}) {
  const t = agendaText(useLocale());
  const sensitive = ["BLOCK", "DECLINED", "remove", "UNPAID"].includes(intent);
  const form = (
    <form action={manage}>
      {history && <input type="hidden" name="history" value="1" />}
      <input type="hidden" name="id" value={id} />
      <SubmitButton className="light" value={intent}>
        {sensitive ? t("Confirmar") : children}
      </SubmitButton>
    </form>
  );
  return sensitive ? (
    <details className="confirmAction">
      <summary>{children}</summary>
      {form}
    </details>
  ) : (
    form
  );
}
export function Profile({
  b,
}: {
  b?: { name: string; sector: string; contact: string };
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  return (
    <>
      <label>
        {t("Nombre del negocio")}
        <input
          name="name"
          required
          minLength={2}
          maxLength={90}
          defaultValue={b?.name}
        />
      </label>
      <Activity current={b?.sector} />
      <label>
        {t("Contacto público")}
        <input
          name="contact"
          required
          minLength={2}
          maxLength={90}
          placeholder={t("Teléfono o correo de atención")}
          defaultValue={b?.contact}
        />
      </label>
    </>
  );
}
export function Credentials({
  signup = false,
  initialSlug = "",
}: {
  signup?: boolean;
  initialSlug?: string;
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  return (
    <form className="stack" action={access}>
      {signup && (
        <>
          <small>
            {t(
              "El contacto será visible en tu agenda. Usaremos el correo de acceso para identificar tu cuenta. Consulta la",
            )}{" "}
            <Link href={`/${locale}/legal/privacy`}>{t("privacidad")}</Link>{" "}
            {t("y las")}{" "}
            <Link href={`/${locale}/legal/use-terms`}>
              {t("condiciones de uso")}
            </Link>
            .
          </small>
          <Profile />
          <label>
            {t("Identificador del enlace público")}
            <input
              required
              name="slug"
              defaultValue={initialSlug}
              placeholder="estudio-norte"
              maxLength={60}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
            />
            <small>
              {t(
                "Usa minúsculas, números y guiones. El enlace será permanente.",
              )}
            </small>
          </label>
        </>
      )}
      <label>
        {t("Correo de acceso")}
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <AgendaPasswordField
        label={t("Contraseña")}
        name="password"
        minLength={10}
        required
        autoComplete={signup ? "new-password" : "current-password"}
        hint={signup ? t("Mínimo 10 caracteres") : undefined}
      />
      {signup && (
        <label className="check">
          <input type="checkbox" name="risk" value="yes" required />
          {t(riskNotice)}
        </label>
      )}
      {signup && <Agreement />}
      <SubmitButton value={signup ? "signup" : "login"}>
        {signup ? t("Enviar código de verificación") : t("Entrar")}
      </SubmitButton>
    </form>
  );
}
const messages: Record<string, string> = {
  legal: "Revisa los acuerdos y la actividad del negocio antes de continuar.",
  issued: "Revisa tu bandeja de entrada y la carpeta de spam.",
  password:
    "Usa la misma contraseña en ambos campos, con al menos 10 caracteres y un máximo de 72 bytes.",
  changed: "Contraseña actualizada. Inicia sesión con tu nueva contraseña.",
  activated: "Correo verificado. Tu agenda ya está activa.",
  welcomeFailed:
    "Tu agenda está activa, pero no se pudo enviar el correo de bienvenida.",
  fields: "Revisa los datos de acceso y el formato de los campos.",
  conflict:
    "No se pudo aplicar. Revisa las plazas, la hora, el bloqueo y el estado actual.",
  slotChanged:
    "No se pudo cambiar el turno. Revisa su estado y si tiene reservas.",
  sent: "Código enviado. Todavía no has reservado ninguna plaza.",
  wrong: "Código incorrecto, agotado o caducado. Puedes solicitar otro.",
  expired: "Vuelve a verificar tu correo.",
  throttle:
    "Espera al menos un minuto. Se permiten tres códigos por correo cada diez minutos.",
  mail: "No se pudo enviar el código. Inténtalo más tarde.",
  saved: "Cambio guardado. No se pudo enviar el aviso por correo.",
  denied:
    "No se pudo completar. Revisa la disponibilidad, los límites y las condiciones o contacta con el centro.",
  limit: "Acceso temporalmente limitado. Vuelve a intentarlo en unos minutos.",
  invalid:
    "Revisa los campos. Los servicios de pago requieren un importe positivo.",
  taken: "Ese correo o enlace ya está registrado.",
  login: "Correo o contraseña incorrectos.",
  overlap: "Hay horarios pasados o solapados. No se ha publicado ningún turno.",
  clockChange:
    "La hora de inicio de alguna semana se salta o se repite por el cambio de hora. Elige otra hora de inicio. No se ha publicado ningún turno.",
  ok: "Cambios guardados.",
  full: "La plaza ya no está disponible o ya has reservado con este correo.",
};
export function Notice({ msg }: { msg?: string }) {
  const locale = useLocale();
  const t = agendaText(locale);

  return msg && Object.hasOwn(messages, msg) ? (
    <p
      className="notice"
      role="status"
      data-error={[
        "invalid",
        "denied",
        "mail",
        "conflict",
        "full",
        "slotChanged",
        "fields",
        "wrong",
        "overlap",
        "expired",
        "login",
        "limit",
        "clockChange",
      ].includes(msg)}
    >
      {t(messages[msg])}
    </p>
  ) : null;
}
