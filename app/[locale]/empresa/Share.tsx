"use client";
import { agendaText } from "@/app/lib/agenda-language";
import { useLocale } from "next-intl";

import ShareGuide from "./ShareGuide";
import Link from "next/link";
import { QRCodeCanvas } from "qrcode.react";
import { useRef, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
const browserOrigin = () => window.location.origin;
const serverOrigin = () => "";

export default function Share({ slug, name }: { slug: string; name?: string }) {
  const locale = useLocale();
  const t = agendaText(locale);

  const origin = useSyncExternalStore(subscribe, browserOrigin, serverOrigin);
  const path = `/${locale}/reservar/` + slug;
  const url = origin + path;
  const qr = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("");
  const message = t("Reserva en") + " " + name;
  const whatsapp = "https://wa.me/?text=" + encodeURIComponent(message + " " + url);
  const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(
    origin,
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      return t("Enlace copiado");
    } catch {
      return t("Selecciona el enlace de arriba y cópialo manualmente.");
    }
  }

  function download() {
    if (!qr.current) return;
    const link = document.createElement("a");
    link.href = qr.current.toDataURL("image/png");
    link.download = "bookmyhour-" + slug + ".png";
    link.click();
  }

  async function share() {
    try {
      await navigator.share({ title: message, text: message, url });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setStatus(t("No se pudo compartir. Puedes copiar el enlace."));
    }
  }

  return (
    <div className={name ? "shareGrid" : ""}>
      <div>
        <strong>{t("Enlace público de reservas")}</strong>
        <div className="shareLink">
          <a href={path} target="_blank" rel="noopener noreferrer">
            {url}
          </a>
          <button
            type="button"
            className="light"
            onClick={async () => setStatus(await copy())}
            disabled={!origin}
          >
            {t("Copiar enlace")}
          </button>
        </div>
        {local && (
          <p>
            {t(
              "Enlace local. Para compartir con clientes, abre el panel en producción.",
            )}
          </p>
        )}
        <small role="status">{status}</small>
        <div className="row">
          <Link href={path + "?preview=1"}>
            {t("Vista previa de cliente ↗")}
          </Link>
          {!name && <Link href="?tab=compartir">{t("Compartir con →")}</Link>}
        </div>
        {name && origin && (
          <>
            <div className="shareActions">
              <a
                className="cta"
                target="_blank"
                rel="noopener noreferrer"
                href={whatsapp}
              >
                {t("Compartir por WhatsApp")}
              </a>
              {typeof navigator.share === "function" && (
                <button className="light" type="button" onClick={share}>
                  {t("Más opciones")}
                </button>
              )}
            </div>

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
            title={t("Código QR de reservas de") + " " + name}
            style={{ width: "100%", maxWidth: 216, height: "auto" }}
          />
          <button type="button" className="light" onClick={download}>
            {t("Descargar QR en PNG")}
          </button>
        </div>
      )}
      {name && origin && (
            <ShareGuide locale={locale} name={name} url={url} whatsapp={whatsapp} copy={copy} download={download}>
              <strong>{t("Añadir a Google Maps y la Búsqueda")}</strong>
              <ol>
                <li>{t("Copia el enlace público de arriba.")}</li>
                <li>
                  {t("Abre tu Perfil de Empresa en Google y busca «Reservas».")}
                </li>
                <li>
                  {t(
                    "Si está disponible, pulsa «Añadir enlace», pega la URL y guarda los cambios.",
                  )}
                </li>
              </ol>
              <a
                href="https://support.google.com/business/answer/6218037?hl=es"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("Ayuda de Google ↗")}
              </a>
            </ShareGuide>
      )}
    </div>
  );
}
