"use client";
import Link from "next/link";
import { useState } from "react";

export default function Welcome({
  slug,
  hasServices,
  reviewed,
  published,
}: {
  slug: string;
  hasServices: boolean;
  reviewed: boolean;
  published: boolean;
}) {
  const path = "/es/reservar/" + slug;
  const [result, setResult] = useState("");
  const steps = [
    { title: "Cuenta y contacto público", href: "?tab=perfil", done: true },
    {
      title: "Añadir un servicio y su tarifa",
      href: "?tab=servicios",
      done: hasServices,
    },
    {
      title: "Revisar y guardar las políticas",
      href: "?tab=politicas",
      done: reviewed,
    },
    { title: "Publicar un turno", href: "?tab=horarios", done: published },
  ];
  const done = steps.filter((s) => s.done).length;
  async function copy() {
    const url = new URL(path, window.location.origin);
    try {
      await navigator.clipboard.writeText(url.href);
      setResult(
        ["localhost", "127.0.0.1"].includes(url.hostname)
          ? "Enlace copiado. Solo se puede abrir en este equipo."
          : "Enlace copiado. Ya puedes compartirlo con tus clientes.",
      );
    } catch {
      setResult("Copia manualmente el enlace " + url.href);
    }
  }
  return (
    <section className="welcome">
      <div className="row">
        <h2>
          {done === steps.length ? "Agenda configurada" : "Primeros pasos"}
        </h2>
        <strong>
          {done} de {steps.length}
        </strong>
      </div>
      <progress
        value={done}
        max={steps.length}
        aria-label="Configuración de la agenda"
      />
      {done < steps.length && (
        <ol>
          {steps.map((s) => (
            <li key={s.href}>
              <span aria-label={s.done ? "Completado" : "Pendiente"}>
                {s.done ? "✓" : "○"}
              </span>
              <Link href={s.href}>{s.title}</Link>
            </li>
          ))}
        </ol>
      )}
      <p>
        {published
          ? "Comprueba qué horarios ven tus clientes antes de compartir el enlace."
          : "El enlace ya funciona. Los clientes verán turnos cuando publiques horarios con plazas y suficiente antelación."}
      </p>
      <div className="row">
        <Link href={path}>Ver agenda pública ↗</Link>
        <button className="light" type="button" onClick={copy}>
          Copiar enlace
        </button>
      </div>
      <small role="status">{result}</small>
    </section>
  );
}
