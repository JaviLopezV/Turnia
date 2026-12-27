"use client";

import { useState, type ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import Instagram from "@mui/icons-material/Instagram";
import WhatsApp from "@mui/icons-material/WhatsApp";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import { agendaText } from "@/app/lib/agenda-language";

const text = {
  es: ["¿Dónde quieres recibir reservas?", "Elige un canal para ver un ejemplo con tu negocio.", "En el local", "Reservar", "Escanea para reservar", "Envía este mensaje cuando te pregunten por horarios. Tu cliente podrá abrir el enlace y elegir un turno.", "Copia el enlace y añádelo a los enlaces de tu perfil. Ponle el título «Reservar» para que sea fácil de encontrar.", "Imprime el QR y colócalo en recepción o en el escaparate. Pruébalo con el móvil antes de imprimir varias copias.", "Ejemplo"],
  ca: ["On vols rebre reserves?", "Tria un canal per veure un exemple amb el teu negoci.", "Al local", "Reserva", "Escaneja per reservar", "Envia aquest missatge quan et preguntin pels horaris. Els clients podran obrir l’enllaç i triar un torn.", "Copia l’enllaç i afegeix-lo als enllaços del perfil amb el títol «Reserva».", "Imprimeix el QR i posa’l a la recepció o a l’aparador. Prova’l amb el mòbil abans de fer-ne còpies.", "Exemple"],
  en: ["Where would you like to take bookings?", "Choose a channel to see an example for your business.", "In person", "Book now", "Scan to book", "Send this message when someone asks about availability. They can open the link and choose a time.", "Copy the link and add it to your profile links. Use “Book now” as the title so it’s easy to find.", "Print the QR code for your front desk or window. Test it with your phone before printing more copies.", "Example"],
};

export default function ShareGuide({ locale, name, url, whatsapp, copy, download, children }: {
  locale: string;
  name: string;
  url: string;
  whatsapp: string;
  copy: () => Promise<string>;
  download: () => void;
  children: ReactNode;
}) {
  const [channel, select] = useState("chat");
  const [feedback, setFeedback] = useState("");
  const t = agendaText(locale);
  const [heading, hint, shop, book, scan, chatTip, bioTip, printTip, example] =
    text[locale as keyof typeof text] ?? text.es;
  const channels = [
    ["chat", "WhatsApp", WhatsApp],
    ["bio", "Instagram", Instagram],
    ["map", "Google Maps", PlaceOutlined],
    ["print", shop, StorefrontOutlined],
  ] as const;

  return (
    <div className="shareGuide">
      <h3>{heading}</h3>
      <p>{hint}</p>
      <div role="group" aria-label={heading} className="channelChoices">
        {channels.map(([id, label, Icon]) => (
          <button key={id} type="button" className="light" aria-pressed={channel === id} onClick={() => { setFeedback(""); select(id); }}>
            <Icon fontSize="small" />{label}
          </button>
        ))}
      </div>
      <div className="channelDemo" data-channel={channel}>
        <figure>
          <figcaption>{example}</figcaption>
          <div className="channelMock">
            {channel === "map" && <PlaceOutlined />}
            {channel === "bio" && <strong>{Array.from(name)[0]}</strong>}
            <b>{channel === "chat" && t("Reserva en") + " "}{name}</b>
            {channel === "chat" ? <u>{url}</u> : channel === "print" ? (
              <><QRCodeSVG value={url} size={136} marginSize={4} title={scan} />{scan}</>
            ) : <span>{book}</span>}
          </div>
        </figure>
        <div aria-live="polite">
          {channel === "map" ? children : (
            <>
              <p>{channel === "chat" ? chatTip : channel === "bio" ? bioTip : printTip}</p>
              {channel === "chat" ? (
                <a className="cta" target="_blank" rel="noopener noreferrer" href={whatsapp}>{t("Compartir por WhatsApp")}</a>
              ) : (
                <button className="light" type="button" onClick={channel === "bio" ? async () => setFeedback(await copy()) : download}>
                  {channel === "bio" ? t("Copiar enlace") : t("Descargar QR en PNG")}
                </button>
              )}
              {channel === "bio" && <small>{feedback}</small>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
