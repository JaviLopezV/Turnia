import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";
import Link from "next/link";
import { Frame } from "../empresa/ui";
import { platform } from "@/app/lib/platform";
import { localInbox } from "@/app/lib/guest-mail";

const businesses = [
  [
    "¿Cómo empiezo?",
    "Registra tu negocio con un correo de acceso y un contacto público. Confirma el código de seis cifras en el mismo navegador para activar tu agenda. El identificador forma parte de tu enlace permanente. Desde el panel puedes cambiar el nombre, la actividad y el contacto.",
  ],
  [
    "¿Cómo recupero mi contraseña?",
    "En Iniciar sesión, elige ¿Has olvidado tu contraseña? e indica tu correo de acceso. Introduce el código y la nueva contraseña en el mismo navegador. El código caduca en diez minutos. Si no llega, revisa el spam o solicita otro pasado un minuto.",
  ],
  [
    "¿Cómo configuro citas o grupos?",
    "En Ajustes, abre Servicios y añade un servicio. Pon una plaza para una cita individual o indica el aforo del grupo. Define la duración, el método de pago y el precio por persona. Para cambiar una tarifa, crea otro servicio y úsalo en nuevos turnos.",
  ],
  [
    "¿Cómo publico horarios?",
    "En Turnos, pulsa un día o elige «Publicar horarios». Selecciona servicio, profesional si corresponde y hora de inicio en hora peninsular española. Puedes encadenar hasta 12 turnos y repetirlos hasta 12 semanas. Si hay un conflicto, no se publica la serie.",
  ],
  [
    "¿Necesito configurar un equipo?",
    "Si trabajas por tu cuenta, publica directamente. En Equipo puedes invitar a un empleado o encargado, elegir sus permisos y servicios y consultar el historial de actividad. La invitación se acepta con una cuenta de cliente del mismo correo en Área profesional o Equipo en móvil. Si perteneces a varios negocios, selecciona el que quieras gestionar.",
  ],
  [
    "¿Puedo publicar turnos simultáneos?",
    "Asigna cada turno a un profesional distinto. Un turno sin asignar ocupa la franja para todo el negocio. Una persona no puede tener turnos solapados, incluso en negocios distintos. En Ajustes → Reservas puedes mostrar los nombres para que el cliente elija.",
  ],
  [
    "¿Por qué no aparece un turno?",
    "Abre la agenda pública desde el panel. Comprueba que el turno sigue abierto, tiene plazas y cumple la antelación mínima. Cerrar reservas conserva las citas existentes. Solo puedes eliminar un turno cerrado sin registros de reserva.",
  ],
  [
    "¿Cómo valido un pago?",
    "Recibe el pago directamente o comprueba el bono o la cuota en tu propio sistema. Luego pulsa «Validar cobro o saldo». Puedes retirar la validación si te equivocas. La plataforma no mueve dinero, descuenta bonos ni emite reembolsos.",
  ],
  [
    "¿Cómo reduzco las ausencias?",
    "En Ajustes, abre Reservas y limita las reservas activas y diarias por correo. Elige cuántas ausencias activan la revisión manual o revisa todas las solicitudes. Las pendientes cuentan para los límites, pero solo las confirmadas ocupan plaza. Aprueba o rechaza antes del inicio.",
  ],
  [
    "¿Cómo registro o corrijo la asistencia?",
    "Al terminar el turno, entra en Turnos y abre Historial. Marca «Asistió» o «No se presentó». Puedes cambiarlo si hubo un error. En Condiciones y gestión del cliente puedes bloquear o desbloquear ese correo en tu negocio. El bloqueo conserva las reservas ya confirmadas.",
  ],
  [
    "¿Qué ocurre con los avisos?",
    "Se genera un aviso al solicitar, confirmar, rechazar o cancelar. Si activas los recordatorios, se intenta enviar uno durante las 24 horas previas para reservas confirmadas creadas hace más de una hora. Depende de la configuración de correo y del proceso de recordatorios. Revisa siempre el panel.",
  ],
];
const clients = [
  [
    "¿Dónde reservo?",
    "Pide al centro su enlace. No necesitas una cuenta de empresa. Abre el enlace y verifica tu correo. El acceso dura una hora y solo sirve en ese centro. Las horas corresponden a la España peninsular.",
  ],
  [
    "¿Puedo elegir profesional o reservar para varias personas?",
    "Si el negocio muestra los nombres, selecciona un profesional o deja «Cualquier profesional disponible». En restaurantes, indica los comensales antes de confirmar. Todos deben caber en el mismo turno. En una clase grupal reservas una plaza.",
  ],
  [
    "¿Dónde veo las citas con mi cuenta?",
    "En Área de clientes, abre Mis reservas y pulsa Gestionar. Verás las citas de los negocios donde reservaste con ese correo, incluso como invitado. Puedes guardar un negocio en Favoritos y volver a reservar desde allí.",
  ],
  [
    "¿Y si no recibo el código?",
    "Comprueba el correo y la carpeta de spam. Usa el mismo navegador que solicitó el código. Caduca en 10 minutos y admite cinco intentos. Para pedir otro, pulsa «Cambiar correo o solicitar otro código». Espera al menos un minuto. Se permiten hasta tres solicitudes por correo cada diez minutos.",
  ],
  [
    "¿Tengo la plaza asegurada?",
    "Elige un turno, introduce tu nombre, revisa las condiciones y envía la solicitud. Comprueba el estado en Mis reservas. Solo «Confirmada» garantiza plaza. Si sigue pendiente, el centro debe aprobarla antes del inicio. Si se agotan las plazas, contacta con el centro.",
  ],
  [
    "¿Cómo cancelo o cambio de hora?",
    "Vuelve al mismo enlace y verifica el mismo correo. Antes del inicio, abre Mis reservas y confirma la cancelación o retira la solicitud pendiente. Si cancelas tarde quedará registrado. Para cambiar de hora o solicitar una devolución, habla con el centro.",
  ],
  [
    "¿Por qué no puedo reservar?",
    "Comprueba la antelación mínima, el aforo y los límites del centro. No se admiten horarios solapados ni más de tres reservas para el mismo turno en una hora, aunque canceles. Si el problema continúa o hay una ausencia incorrecta, pide una revisión al centro.",
  ],
];
export default function Help() {
  const locale = useLocale();
  const t = agendaText(locale);

  return (
    <Frame back>
      <small>
        {platform.name} {t("· Ayuda")}
      </small>
      <h1>{t("Centro de ayuda")}</h1>
      <nav className="row" aria-label={t("Temas de ayuda")}>
        <a href="#negocios">{t("Gestiono un negocio ↓")}</a>
        <a href="#clientes">{t("Quiero reservar ↓")}</a>
      </nav>
      {localInbox && (
        <p className="notice">
          {t("Estás en modo local. Los códigos y avisos se guardan en")}{" "}
          <code>.local/mail.jsonl</code>{" "}
          {t(
            "en el equipo que ejecuta la aplicación. Usa datos de prueba. Los recordatorios solo se revisan mientras el servidor está activo.",
          )}
        </p>
      )}
      {[
        { id: "negocios", title: t("Para empresas"), items: businesses },
        { id: "clientes", title: t("Para clientes"), items: clients },
      ].map(({ id, title, items }) => (
        <section key={id} id={id}>
          <h2>{title}</h2>
          {items.map(([q, a]) => (
            <details key={t(q)}>
              <summary>{t(q)}</summary>
              <p>{t(a)}</p>
            </details>
          ))}
          {id === "negocios" ? (
            <div className="row">
              <Link href={`/${locale}/empresa`}>{t("Abrir mi panel →")}</Link>
              <Link href={`/${locale}/empresa/registro`}>
                {t("Registrar negocio")}
              </Link>
            </div>
          ) : (
            <div className="row">
              <Link href={`/${locale}/cliente`}>{t("Área de clientes")}</Link>
              <Link href={`/${locale}/legal/terms-and-conditions`}>
                {t("Consultar condiciones de reserva →")}
              </Link>
            </div>
          )}
        </section>
      ))}
      <p>
        {t(
          "Para gestionar una cita, utiliza el contacto publicado en la agenda del centro.",
        )}
      </p>
      {platform.email !== "contacto@example.com" && (
        <a href={"mailto:" + platform.email}>
          {t("Soporte técnico ·")} {platform.email}
        </a>
      )}
    </Frame>
  );
}
