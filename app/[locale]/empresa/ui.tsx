import { platform } from "@/app/lib/platform";
import Link from "next/link";
import { sectors } from "@/app/lib/agenda";
import { access, manage } from "./actions";
import "./agenda.css";
export function Frame({
  children,
  logged = false,
}: {
  children: React.ReactNode;
  logged?: boolean;
}) {
  return (
    <div className="agenda">
      <header>
        <Link href="/es" className="mark">
          <i />
          {platform.name}
        </Link>
        {logged ? (
          <Action intent="logout">Cerrar sesión</Action>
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
  children,
}: {
  id?: string;
  intent: string;
  children: React.ReactNode;
}) {
  return (
    <form action={manage}>
      <input type="hidden" name="id" value={id} />
      <button className="light" name="intent" value={intent}>
        {children}
      </button>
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
      <label>
        Actividad
        <select name="sector" defaultValue={b?.sector}>
          {sectors.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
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
export function Credentials({ signup = false }: { signup?: boolean }) {
  return (
    <form className="stack" action={access}>
      {signup && (
        <>
          <Profile />
          <label>
            Identificador del enlace público
            <input
              required
              name="slug"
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
      <button name="intent" value={signup ? "signup" : "login"}>
        {signup ? "Crear mi agenda" : "Entrar"}
      </button>
    </form>
  );
}
const messages: Record<string, string> = {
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
