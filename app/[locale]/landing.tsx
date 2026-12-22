import { sectors, sectorLanguage, sectorLabels } from "@/app/lib/sector-pages";
import { calculatorCopy } from "@/app/lib/seo";
import { getNow } from "next-intl/server";
import LocaleSwitcher from "./components/LocaleSwitcher";
import { agendaText } from "@/app/lib/agenda-language";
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
import "./demo.css";
export async function Landing({ locale }: { locale: string }) {
  const t = agendaText(locale);
  const lang = sectorLanguage(locale);

  const logged = await owner();
  const root = "/" + locale;
  const signup = root + "/empresa/registro";
  const target = logged ? root + "/empresa" : signup;
  const icons = [Calendar, LinkIcon, Shield, Bell, People, Settings];
  return (
    <div className="turnia">
      <div className="cover">
        <Image
          src="/bookmyhour-studio.webp"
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
          <nav aria-label={t("Producto")}>
            <a href="#como-funciona">{t("Cómo funciona")}</a>
            <a href="#funcionalidades">{t("Funcionalidades")}</a>
            <a href="#preguntas">{t("Preguntas")}</a>
            <Link href={root + "/ayuda"}>{t("Ayuda")}</Link>
          </nav>
          <div className="access">
            <LocaleSwitcher />
            <Link href={root + "/cliente"}>{t("Área de clientes")}</Link>
            {!logged && (
              <Link href={root + "/empresa/acceso"}>
                {t("Acceso negocios")}
              </Link>
            )}
            <Link className="solid" href={target}>
              {logged ? t("Mi agenda") : t("Registrarse")}
            </Link>
          </div>
        </header>
        <div className="hero">
          <div className="pitch">
            <span className="kicker">
              <i /> {t("Reservas online para negocios no sanitarios")}
            </span>
            <h1>
              {t("Más tiempo")}
              <br />
              {t("para")} <em>{t("lo tuyo.")}</em>
            </h1>
            <p>
              {t(
                "Comparte un enlace para que tus clientes elijan día y hora. Gestiona servicios, plazas y cancelaciones desde tu panel.",
              )}
            </p>
            <div className="heroLinks">
              <Link className="solid" href={target}>
                {logged ? t("Ir a mi agenda") : t("Crear mi agenda")} ↗
              </Link>
              <a href="#como-funciona">{t("Probar la demo ↓")}</a>
            </div>
          </div>
        </div>
      </div>
      <main>
        <Preview
          now={(await getNow()).getTime()}
          signup={target}
          logged={!!logged}
        />
        <section id="funcionalidades">
          <span className="kicker">{t("Funcionalidades")}</span>
          <h2>{t("Tu agenda, tus reglas.")}</h2>
          <div className="features">
            {[
              [
                t("Agenda online"),
                t(
                  "Organiza citas y clases en pestañas. Publica hasta 12 semanas y consulta la disponibilidad por día, semana o mes.",
                ),
              ],
              [
                t("Enlace propio"),
                t(
                  "Copia tu enlace, envíalo por WhatsApp o añádelo a tu Perfil de Empresa en Google si admite enlaces de reserva.",
                ),
              ],
              [
                t("Control de reservas"),
                t(
                  "Tus clientes verifican su correo con un código. Limita las reservas por día y decide qué solicitudes revisar.",
                ),
              ],
              [
                t("Avisos y recordatorios"),
                t(
                  "Activa los recordatorios por correo para avisar a tus clientes durante las 24 horas previas a su cita.",
                ),
              ],
              [
                t("Historial de asistencia"),
                t(
                  "Registra ausencias, corrige errores y revisa futuras solicitudes de clientes reincidentes.",
                ),
              ],
              [
                t("Normas del centro"),
                t(
                  "Fija la antelación mínima, el plazo de cancelación y las condiciones de pago.",
                ),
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
          <p>
            <Link className="help" href={root + "/calculadora"}>
              {
                calculatorCopy[
                  locale === "en" || locale === "ca" ? locale : "es"
                ][0]
              }{" "}
              →
            </Link>
          </p>
          <a className="help" href="#como-funciona">
            {t("Volver al simulador ↑")}
          </a>
        </section>
        <section id="sectores">
          <h2>{sectorLabels[lang][0]}</h2>
          <div className="sectorLinks">
            {sectors.map((s) => (
              <Link key={s.slug} href={root + "/" + s.slug}>
                <strong>{s[lang][0]}</strong>
                <span aria-hidden="true">↗</span>
                <small>
                  {s[lang][3]} · {s[lang][4]}
                </small>
              </Link>
            ))}
          </div>
        </section>
        <section id="preguntas">
          <div>
            <span className="kicker">{t("Ayuda")}</span>
            <h2>{t("Preguntas frecuentes")}</h2>
          </div>
          <div>
            {[
              [
                t("¿Cómo empiezo como negocio?"),
                t(
                  "Registra tu negocio, revisa y acepta las condiciones y el contrato de encargo del tratamiento. Verifica tu correo con el código que recibirás y configura tu primer servicio y horario.",
                ),
              ],
              [
                t("¿Cómo consulto o cancelo una cita?"),
                t(
                  "Abre el enlace del negocio y entra en «Mis reservas». Verifica tu correo para acceder durante una hora. Verás tus citas activas y hasta 20 citas o cancelaciones en el historial. Antes de cancelar, revisa las condiciones y confirma la acción.",
                ),
              ],
              [
                t("¿Puedo usar BookMyHour para citas sanitarias?"),
                t(
                  "Solo se admiten actividades no sanitarias. Si la tuya no aparece, elige «Otro» y escribe la actividad. No incluyas información médica.",
                ),
              ],
              [
                t("¿Mis clientes necesitan una cuenta?"),
                t(
                  "Pueden reservar con un código por correo o crear una cuenta opcional para consultar todas sus citas y guardar negocios favoritos.",
                ),
              ],
              [
                t("¿Puedo ofrecer citas individuales y clases en grupo?"),
                t(
                  "Sí. Elige una plaza para las citas individuales o indica el aforo de cada clase. Cada negocio tiene una agenda y los turnos no pueden solaparse.",
                ),
              ],
              [
                t("¿Cómo se cobran las reservas?"),
                t(
                  "Puedes indicar pago en el centro, transferencia, Bizum, bono, cuota o servicio gratuito. Tú gestionas el cobro fuera de la plataforma y lo marcas como validado en el panel.",
                ),
              ],
              [
                t("¿Una solicitud pendiente ocupa plaza?"),
                t(
                  "No. Solo se descuenta una plaza cuando el centro confirma la reserva. Si eliges aprobación manual, revisa las solicitudes antes de que empiece el turno.",
                ),
              ],
              [
                t("¿Qué ocurre si alguien no se presenta?"),
                t(
                  "Puedes registrar la ausencia, exigir revisión manual tras varias faltas o bloquear nuevas reservas de ese correo. Verificar el correo no garantiza la asistencia. No se cobran penalizaciones automáticas.",
                ),
              ],
              [
                t("Soy cliente, ¿cómo reservo o cancelo?"),
                t(
                  "Abre el enlace que te ha enviado tu centro. Verifica tu correo para ver y cancelar tus reservas. Para cambios, contacta con el centro.",
                ),
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
            <Link className="help" href={root + "/ayuda"}>
              {t("Ver todas las guías de ayuda →")}
            </Link>
          </div>
        </section>
      </main>
      <footer>
        <strong>{platform.name}</strong>
        <Link href={root + "/home"}>{t("Portal de clases")}</Link>
        <Link href={root + "/legal/privacy"}>{t("Privacidad")}</Link>
        <Link href={root + "/legal/legal-notice"}>{t("Aviso legal")}</Link>
        <Link href={root + "/legal/cookies"}>{t("Cookies")}</Link>
        <Link href={root + "/legal/use-terms"}>{t("Uso")}</Link>
        <Link href={root + "/legal/terms-and-conditions"}>{t("Reservas")}</Link>
        <Link href={root + "/legal/processing"}>
          {t("Encargo del tratamiento")}
        </Link>
        <a href="#">{t("Volver arriba ↑")}</a>
      </footer>
    </div>
  );
}
