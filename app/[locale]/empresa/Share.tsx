"use client";

import Link from "next/link";
import { QRCodeCanvas } from "qrcode.react";
import { useRef, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
const browserOrigin = () => window.location.origin;
const serverOrigin = () => "";

export default function Share({ slug, name }: { slug: string; name?: string }) {
  const origin = useSyncExternalStore(subscribe, browserOrigin, serverOrigin);
  const path = "/es/reservar/" + slug;
  const url = origin + path;
  const qr = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("");
  const message = "Reserva en " + name;
  const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(
    origin,
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Enlace copiado");
    } catch {
      setStatus("Selecciona el enlace de arriba y cópialo manualmente.");
    }
  }

  function download() {
    if (!qr.current) return;
    const link = document.createElement("a");
    link.href = qr.current.toDataURL("image/png");
    link.download = "turnia-" + slug + ".png";
    link.click();
  }

  async function share() {
    try {
      await navigator.share({ title: message, text: message, url });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setStatus("No se pudo compartir. Puedes copiar el enlace.");
    }
  }

  return (
    <div className={name ? "shareGrid" : ""}>
      <div>
        <strong>Enlace público de reservas</strong>
        <div className="shareLink">
          <a href={path} target="_blank" rel="noopener noreferrer">
            {url}
          </a>
          <button
            type="button"
            className="light"
            onClick={copy}
            disabled={!origin}
          >
            Copiar enlace
          </button>
        </div>
        {local && (
          <p>
            Enlace local. Para compartir con clientes, abre el panel en
            producción.
          </p>
        )}
        <small role="status">{status}</small>
        <div className="row">
          <Link href={path + "?preview=1"}>Vista previa de cliente ↗</Link>
          {!name && <Link href="?tab=compartir">Compartir con →</Link>}
        </div>
        {name && origin && (
          <>
            <div className="shareActions">
              <a
                className="cta"
                target="_blank"
                rel="noopener noreferrer"
                href={
                  "https://wa.me/?text=" +
                  encodeURIComponent(message + " " + url)
                }
              >
                Compartir por WhatsApp
              </a>
              {typeof navigator.share === "function" && (
                <button className="light" type="button" onClick={share}>
                  Más opciones
                </button>
              )}
            </div>
            <details>
              <summary>Añadir a Google Maps y la Búsqueda</summary>
              <ol>
                <li>Copia el enlace público de arriba.</li>
                <li>Abre tu Perfil de Empresa en Google y busca «Reservas».</li>
                <li>
                  Si está disponible, pulsa «Añadir enlace», pega la URL y
                  guarda los cambios.
                </li>
              </ol>
              <a
                href="https://support.google.com/business/answer/6218037?hl=es"
                target="_blank"
                rel="noopener noreferrer"
              >
                Ayuda de Google ↗
              </a>
            </details>
          </>
        )}
      </div>
      {name && origin && (
        <div className="shareQr">
          <QRCodeCanvas
            ref={qr}
            value={url}
            size={768}
            marginSize={4}
            level="M"
            title={"Código QR de reservas de " + name}
            style={{ width: "100%", maxWidth: 216, height: "auto" }}
          />
          <button type="button" className="light" onClick={download}>
            Descargar QR en PNG
          </button>
        </div>
      )}
    </div>
  );
}
