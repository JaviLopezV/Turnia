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
  back = false,
}: {
  children: React.ReactNode;
  logged?: boolean;
  back?: boolean;
}) {
  return (
    <div className="agenda">
      <header>
        <Link href="/es" className="mark">
          <i />
          {platform.name}
        </Link>
        <Link
          className="helpLink"
          href={logged || back ? "/es/ayuda#negocios" : "/es/ayuda#clientes"}
        >
          Ayuda
        </Link>
        {logged ? (
          <Action intent="logout">Cerrar sesión</Action>
        ) : back ? (
          <Link href="/es">Volver al inicio</Link>
        ) : (
          <Link href="/es/empresa">Área de empresas ↗</Link>
        )}
      </header>
      <main>{children}</main>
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
  return (
    <form action={manage}>
      {history && <input type="hidden" name="history" value="1" />}
      <input type="hidden" name="id" value={id} />
      <SubmitButton className="light" value={intent}>
        {children}
      </SubmitButton>
    </form>
  );
}
export function Profile({
  b,
}: {
  b?: { name: string; sector: string; contact: string };
}) {
  return (
    <>
      <label>
        Nombre del negocio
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
        Contacto público
        <input
          name="contact"
          required
          minLength={2}
          maxLength={90}
          placeholder="Teléfono o correo de atención"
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
  return (
    <form className="stack" action={access}>
      {signup && (
        <>
          <small>
            El contacto será visible en tu agenda. Usaremos el correo de acceso
            para identificar tu cuenta. Consulta la{" "}
            <Link href="/es/legal/privacy">privacidad</Link> y las{" "}
            <Link href="/es/legal/use-terms">condiciones de uso</Link>.
          </small>
          <Profile />
          <label>
            Identificador del enlace público
            <input
              required
              name="slug"
              defaultValue={initialSlug}
              placeholder="clinica-norte"
              maxLength={60}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
            />
            <small>
              Usa minúsculas, números y guiones. El enlace será permanente.
            </small>
          </label>
        </>
      )}
      <label>
        Correo de acceso
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        Contraseña
        <input
          name="password"
          type="password"
          minLength={10}
          required
          autoComplete={signup ? "new-password" : "current-password"}
          placeholder="Mínimo 10 caracteres"
        />
      </label>
      {signup && (
        <label className="check">
          <input type="checkbox" name="risk" value="yes" required />
          {riskNotice}
        </label>
      )}
      <SubmitButton value={signup ? "signup" : "login"}>
        {signup ? "Enviar código de verificación" : "Entrar"}
      </SubmitButton>
    </form>
  );
}
const messages: Record<string, string> = {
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
  ok: "Cambios guardados.",
  full: "La plaza ya no está disponible o ya has reservado con este correo.",
};
export function Notice({ msg }: { msg?: string }) {
  return msg && Object.hasOwn(messages, msg) ? (
    <p className="notice" role="status">
      {messages[msg]}
    </p>
  ) : null;
}
