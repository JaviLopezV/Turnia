"use client";
import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";

import { type ReactNode } from "react";
import { useFormStatus } from "react-dom";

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
      <span className="visually-hidden" role="status">
        {pending ? label : ""}
      </span>
    </>
  );
}
