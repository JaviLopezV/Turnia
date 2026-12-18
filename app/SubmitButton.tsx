"use client";
import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";

import { useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { LoaderVisual } from "./site-loader";

const messages: Record<string, string> = {
  signup: "Enviando código…",
  recover: "Solicitando código…",
  resend: "Reenviando código…",
  activate: "Activando tu agenda…",
  updatePassword: "Actualizando contraseña…",
  login: "Iniciando sesión…",
  logout: "Cerrando sesión…",
  send: "Enviando código…",
  verify: "Verificando código…",
  reset: "Actualizando acceso…",
  reserve: "Procesando tu reserva…",
  cancel: "Procesando la cancelación…",
  publish: "Publicando horarios…",
  service: "Guardando servicio…",
};

function Progress({ label }: { label: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    // Keep fast operations inline. The dialog also prevents conflicting edits.
    const timer = setTimeout(() => element.showModal(), 450);
    return () => {
      clearTimeout(timer);
      element.close();
    };
  }, []);
  return (
    <dialog ref={dialog} className="turnia-progress-dialog" aria-label={label}>
      <LoaderVisual label={label} />
    </dialog>
  );
}

export default function SubmitButton({
  value,
  className,
  children,
}: {
  value: string;
  className?: string;
  children: ReactNode;
}) {
  const locale = useLocale();
  const t = agendaText(locale);

  const { pending } = useFormStatus();
  const label = t(messages[value] ?? "Guardando cambios…");
  return (
    <>
      <button
        type="submit"
        name="intent"
        value={value}
        className={className}
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? label : children}
      </button>
      {pending && <Progress label={label} />}
    </>
  );
}
