"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import Close from "@mui/icons-material/Close";
import { agendaText } from "@/app/lib/agenda-language";
import { teamAction } from "./actions";
import styles from "./team.module.css";

const Busy = createContext("");
const progress: Record<string, string> = {
  invite: "Enviando invitación…",
  resend: "Enviando invitación…",
  publish: "Publicando horarios…",
  service: "Guardando servicio…",
};
const success: Record<string, string> = {
  invite: "Invitación enviada",
  resend: "Invitación enviada",
  accept: "Invitación aceptada",
  assign: "Turno actualizado",
  publish: "Horarios publicados",
  disable: "Acceso desactivado",
  enable: "Acceso activado",
};
const failure: Record<string, string> = {
  assign: "Revisa los solapamientos y la disponibilidad del profesional.",
  invite: "Comprueba el correo y si ya existe una invitación.",
  edit: "Revisa los datos y los servicios de los turnos asignados.",
  accept: "Invitación caducada o no disponible.",
};
const errors: Record<string, string> = {
  limited: "No se pudo guardar. Vuelve a intentarlo en unos minutos.",
  overlap: "Hay horarios pasados o solapados. No se ha publicado ningún turno.",
  clockChange:
    "La hora de inicio de alguna semana se salta o se repite por el cambio de hora. Elige otra hora de inicio. No se ha publicado ningún turno.",
  invalid: "Revisa el servicio y los acuerdos del negocio antes de publicar.",
};

export function TeamFeedback() {
  const [message, set] = useState("");
  useEffect(() => {
    let timer: number;
    function notify(e: Event) {
      set((e as CustomEvent<string>).detail);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => set(""), 5500);
    }
    window.addEventListener("team-saved", notify);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("team-saved", notify);
    };
  }, []);
  return message ? (
    <div className={styles.toast} role="status">
      {message}
    </div>
  ) : null;
}

export function TeamButton({
  value,
  children,
}: {
  value: string;
  children: ReactNode;
}) {
  const busy = useContext(Busy),
    t = agendaText(useLocale());
  return (
    <button
      type="submit"
      name="intent"
      value={value}
      disabled={!!busy}
      aria-busy={busy === value}
    >
      {busy === value && <span className={styles.spinner} aria-hidden="true" />}
      {busy === value ? t(progress[value] ?? "Guardando cambios…") : children}
    </button>
  );
}

export default function TeamForm({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const [intent, setIntent] = useState(""),
    [pending, start] = useTransition(),
    [error, setError] = useState("");
  const router = useRouter(),
    locale = useLocale(),
    t = agendaText(locale);
  return (
    <form
      className={className ?? "stack"}
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(
          form,
          (event.nativeEvent as SubmitEvent).submitter,
        );
        const action = String(data.get("intent") ?? "");
        if (!action || pending) return;
        if (
          ["disable", "CANCELED", "DECLINED", "BLOCK", "assign"].includes(
            action,
          ) &&
          !window.confirm(t("¿Confirmas esta acción?"))
        )
          return;
        setIntent(action);
        setError("");
        start(async () => {
          let status;
          try {
            status = await teamAction(data);
          } catch {
            setError(t("No se pudo guardar"));
            return;
          }
          if (status !== "ok" && status !== "mail") {
            setError(
              t(errors[status] ?? failure[action] ?? "No se pudo guardar"),
            );
            return;
          }
          form.closest("dialog")?.close();
          if (["invite", "publish", "service"].includes(action)) form.reset();
          window.dispatchEvent(
            new CustomEvent("team-saved", {
              detail: t(
                status === "mail"
                  ? "Guardado, pero falló el correo"
                  : (success[action] ?? "Cambios guardados"),
              ),
            }),
          );
          if (action === "accept")
            router.push(
              "/" +
                locale +
                "/equipo?business=" +
                encodeURIComponent(String(data.get("businessId"))),
            );
          else if (action === "invite")
            router.push("/" + locale + "/equipo?admin=1&view=invitations", {
              scroll: false,
            });
          else router.refresh();
        });
      }}
    >
      <Busy.Provider value={pending ? intent : ""}>{children}</Busy.Provider>
      {error && (
        <p role="alert" data-error="true" className="notice">
          {error}
        </p>
      )}
    </form>
  );
}

export function Editor({
  title,
  label,
  children,
  primary = false,
}: {
  title: string;
  label: string;
  children: ReactNode;
  primary?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    t = agendaText(useLocale());
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={primary ? "publishSlots" : "light"}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        {label}
      </button>
      <dialog ref={ref} aria-label={title} onClose={() => setOpen(false)}>
        <button
          type="button"
          className="dismiss light"
          aria-label={t("Cerrar")}
          onClick={() => ref.current?.close()}
        >
          <Close />
        </button>
        {open && (
          <div className={styles.editor}>
            <h2>{title}</h2>
            {children}
          </div>
        )}
      </dialog>
    </>
  );
}
