import Link from "next/link";
import { platform } from "@/app/lib/platform";
import { owner } from "@/app/lib/owner";
import Image from "next/image";
import Calendar from "@mui/icons-material/CalendarMonthOutlined";
import Shield from "@mui/icons-material/VerifiedUserOutlined";
import LinkIcon from "@mui/icons-material/LinkRounded";
import Bell from "@mui/icons-material/NotificationsNoneRounded";
import People from "@mui/icons-material/PeopleOutlineRounded";
import Settings from "@mui/icons-material/TuneRounded";
import Preview from "./preview";
import "./landing.css";
export async function Landing({ locale }: { locale: string }) {
  const logged = await owner();
  const root = "/" + locale;
  const signup = root + "/empresa/registro";
  const target = logged ? root + "/empresa" : signup;
  const icons = [Calendar, LinkIcon, Shield, Bell, People, Settings];
  return (
    <div className="turnia">
      <div className="cover">
        <Image
          src="/turnia-studio.webp"
          alt=""
          fill
          preload
          unoptimized
          className="heroImage"
        />
        <header>
          <Link href={root} className="brand">
            <i />
            {platform.name}
          </Link>
          <nav aria-label="Producto">
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#funcionalidades">Funcionalidades</a>
            <a href="#preguntas">Preguntas</a>
            <Link href={root + "/ayuda"}>Ayuda</Link>
          </nav>
          <div className="access">
            {!logged && (
              <Link href={root + "/empresa/acceso"}>Iniciar sesión</Link>
            )}
            <Link className="solid" href={target}>
              {logged ? "Mi agenda" : "Registrarse"}
            </Link>
          </div>
        </header>
        <div className="hero">
          <div className="pitch">
            <span className="kicker">
              <i /> Agenda online para profesionales
            </span>
            <h1>
              Más tiempo
              <br />
              para <em>lo tuyo.</em>
            </h1>
            <p>
              Que tus clientes elijan cuándo venir. Tú decides qué servicios
              ofreces, cuántas plazas hay y cómo se reserva.
            </p>
            <div className="heroLinks">
              <Link className="solid" href={target}>
                {logged ? "Ir a mi agenda" : "Crear mi agenda"} ↗
              </Link>
              <a href="#como-funciona">Probar la demo ↓</a>
            </div>
          </div>
        </div>
      </div>
      <main>
        <Preview signup={signup} />
        <section id="funcionalidades">
          <span className="kicker">Funcionalidades</span>
          <h2>Tu agenda, tus reglas.</h2>
          <div className="features">
            {[
              [
                "Agenda online",
                "Ofrece citas individuales o clases en grupo. Repite los horarios hasta 12 semanas.",
              ],
              [
                "Enlace propio",
                "Comparte una página con tus servicios, plazas disponibles y contacto público.",
              ],
              [
                "Control de reservas",
                "Exige un código por correo y limita las solicitudes por cliente y día.",
              ],
              [
                "Avisos y recordatorios",
                "Configura un recordatorio en las 24 horas previas. El envío requiere correo y programación activos.",
              ],
              [
                "Historial de asistencia",
                "Registra ausencias, corrige errores y revisa futuras solicitudes de clientes reincidentes.",
              ],
              [
                "Normas del centro",
                "Fija la antelación mínima, el plazo de cancelación y las condiciones de pago.",
              ],
            ].map(([title, copy], index) => {
              const Icon = icons[index];
              return (
                <article key={title}>
                  <Icon aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </article>
              );
            })}
          </div>
          <a className="help" href="#como-funciona">
            Volver al simulador ↑
          </a>
        </section>
        <section id="preguntas">
          <div>
            <span className="kicker">Ayuda</span>
            <h2>Preguntas frecuentes</h2>
          </div>
          <div>
            {[
              [
                "¿Mis clientes necesitan una cuenta?",
                "No. Verifican su correo con un código y eligen un horario. Puedes revisar las solicitudes antes de confirmarlas.",
              ],
              [
                "¿Puedo ofrecer citas individuales y clases en grupo?",
                "Sí. Elige una plaza para las citas individuales o indica el aforo de cada clase. Cada negocio tiene una agenda y los turnos no pueden solaparse.",
              ],
              [
                "¿Cómo se cobran las reservas?",
                "Puedes indicar pago en el centro, transferencia, Bizum, bono, cuota o servicio gratuito. Tú gestionas el cobro fuera de la plataforma y lo marcas como validado en el panel.",
              ],
              [
                "¿Una solicitud pendiente ocupa plaza?",
                "No. Solo se descuenta una plaza cuando el centro confirma la reserva. Si eliges aprobación manual, revisa las solicitudes antes de que empiece el turno.",
              ],
              [
                "¿Qué ocurre si alguien no se presenta?",
                "Puedes registrar la ausencia, exigir revisión manual tras varias faltas o bloquear nuevas reservas de ese correo. Verificar el correo no garantiza la asistencia. No se cobran penalizaciones automáticas.",
              ],
              [
                "Soy cliente, ¿cómo reservo o cancelo?",
                "Abre el enlace que te ha enviado tu centro. Verifica tu correo para ver y cancelar tus reservas. Para cambios, contacta con el centro.",
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
            <Link className="help" href={root + "/ayuda"}>
              Ver todas las guías de ayuda →
            </Link>
          </div>
        </section>
      </main>
      <footer>
        <strong>{platform.name}</strong>
        <Link href={root + "/home"}>Portal de clases</Link>
        <Link href={root + "/legal/privacy"}>Privacidad</Link>
        <Link href={root + "/legal/legal-notice"}>Aviso legal</Link>
        <Link href={root + "/legal/cookies"}>Cookies</Link>
        <Link href={root + "/legal/use-terms"}>Uso</Link>
        <Link href={root + "/legal/terms-and-conditions"}>Reservas</Link>
        <a href="#">Volver arriba ↑</a>
      </footer>
    </div>
  );
}
