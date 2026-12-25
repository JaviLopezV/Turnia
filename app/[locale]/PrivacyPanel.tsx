import { getLocale } from "next-intl/server";
import { prisma } from "@/app/lib/prisma";
import { platform } from "@/app/lib/platform";
import { operatorAccess } from "@/app/lib/privacy";
import SubmitButton from "@/app/SubmitButton";
import { privacyAction } from "./privacy-actions";
import type { ReactNode } from "react";

export default async function PrivacyPanel({
  scope,
  user,
  result,
  children,
}: {
  scope: "cliente" | "empresa";
  user: { id: string; email?: string };
  result?: string;
  children?: ReactNode;
}) {
  const locale = await getLocale();
  const l = (es: string, en: string, ca: string) =>
    locale === "en" ? en : locale === "ca" ? ca : es;
  const business = scope === "empresa";
  const admin =
    !business && operatorAccess({ id: user.id, email: user.email ?? "" });
  const [policy, centers, mine, inbox] = await Promise.all([
    business
      ? prisma.business.findUniqueOrThrow({
          where: { id: user.id },
          select: { retentionDays: true, blockDays: true },
        })
      : null,
    !business && user.email
      ? prisma.business.findMany({
          where: {
            slots: { some: { reservations: { some: { email: user.email } } } },
          },
          select: { id: true, name: true, slug: true },
        })
      : [],
    prisma.privacyRequest.findMany({
      where: { sender: scope, accountId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    business || admin
      ? prisma.privacyRequest.findMany({
          where: { recipient: business ? user.id : null },
          orderBy: [
            { closedAt: { sort: "desc", nulls: "first" } },
            { dueAt: "asc" },
          ],
        })
      : [],
  ]);
  const labels: Record<string, string> = {
    access: l("Acceso", "Access", "Accés"),
    correct: l("Rectificación", "Correction", "Rectificació"),
    erase: l("Supresión", "Erasure", "Supressió"),
    restrict: l("Limitación", "Restriction", "Limitació"),
    object: l("Oposición", "Objection", "Oposició"),
    portable: l("Portabilidad", "Portability", "Portabilitat"),
    other: l("Otra petición", "Other request", "Altra petició"),
    close: l(
      "Cierre del negocio",
      "Close business account",
      "Tancament del negoci",
    ),
  };
  const hidden = <input type="hidden" name="scope" value={scope} />;
  const date = (d: Date) =>
    d.toLocaleDateString(locale, { timeZone: "Europe/Madrid" });
  const list = (items: typeof mine, incoming: boolean) =>
    items.map((r) => (
      <details key={r.id}>
        <summary>
          {labels[r.kind]} ·{" "}
          {incoming
            ? r.email
            : r.recipient
              ? (centers.find((c) => c.id === r.recipient)?.name ??
                l("Centro", "Business", "Centre"))
              : platform.name}{" "}
          ·{" "}
          {r.closedAt
            ? l("Respuesta", "Answered", "Resposta") + " " + date(r.closedAt)
            : l("Pendiente hasta ", "Due ", "Pendent fins al ") + date(r.dueAt)}
        </summary>
        <p>
          {date(r.createdAt)} · {r.id}
        </p>
        <p>{r.message}</p>
        {r.response && <p style={{ whiteSpace: "pre-wrap" }}>{r.response}</p>}
        {incoming && !r.closedAt && (
          <form action={privacyAction}>
            {hidden}
            <input type="hidden" name="id" value={r.id} />
            <label>
              {l(
                "Tramita primero la petición. La respuesta se mostrará en el panel. Si perdió el acceso, contesta también por un canal verificado.",
                "Process the request first. Replies appear here. If access was lost, also reply through a verified channel.",
                "Tramita primer la petició. La resposta apareixerà al panell. Si ha perdut l’accés, respon també per un canal verificat.",
              )}
              <textarea name="reply" required maxLength={2000} />
            </label>
            <SubmitButton value="reply">
              {l("Responder y cerrar", "Reply and close", "Respondre i tancar")}
            </SubmitButton>
          </form>
        )}
      </details>
    ));
  return (
    <div className="stack" style={{ overflowWrap: "anywhere" }}>
      {result && (
        <p role="status" className="notice">
          {result === "saved"
            ? l("Cambios guardados.", "Saved.", "Canvis desats.")
            : l(
                "No se pudo guardar. Revisa los datos o contacta por correo.",
                "Unable to save. Check the form or email us.",
                "No s’ha pogut desar. Revisa les dades o escriu-nos.",
              )}
        </p>
      )}
      <section>
        <h2>
          {l("Privacidad y datos", "Privacy and data", "Privacitat i dades")}
        </h2>
        <p>
          {business
            ? l(
                "La copia incluye datos de tus clientes y reservas. Guárdala en un lugar seguro.",
                "Includes customer and booking data. Store securely.",
                "Inclou dades de clients i reserves. Desa-la en un lloc segur.",
              )
            : l(
                "Incluye tu perfil, favoritos, solicitudes y citas asociadas a tu correo.",
                "Includes your profile, favorites, requests and bookings linked to your email.",
                "Inclou el perfil, els favorits, les sol·licituds i les cites vinculades al correu.",
              )}
        </p>
        <div className="row">
          <a download href={"/api/privacy/" + scope}>
            {l("Descargar copia", "Download copy", "Descarrega una còpia")} ↓
            JSON
          </a>
          <a href={"/" + locale + "/legal/privacy"}>
            {l(
              "Política de privacidad",
              "Privacy policy",
              "Política de privacitat",
            )}
          </a>
        </div>
      </section>
      {(business || admin) && (
        <section>
          <h2>
            {l(
              "Solicitudes recibidas",
              "Incoming requests",
              "Sol·licituds rebudes",
            )}{" "}
            · {inbox.filter((r) => !r.closedAt).length}
          </h2>
          {list(inbox, true)}
        </section>
      )}
      <section>
        <h2>
          {l(
            "Ejercer mis derechos",
            "Exercise my rights",
            "Exercir els meus drets",
          )}
        </h2>
        <p>
          {l(
            "Consulta la respuesta aquí. Para recibirla por otra vía, escribe a",
            "Check replies here. For another channel, contact",
            "Consulta aquí la resposta. Per a altres canals, escriu a",
          )}{" "}
          <a href={"mailto:" + platform.email}>{platform.email}</a>.
        </p>
        <form action={privacyAction}>
          {hidden}
          <label>
            {l("Responsable", "Controller", "Responsable")}
            <select name="recipient">
              <option value="">{platform.name}</option>
              {centers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.slug}
                </option>
              ))}
            </select>
          </label>
          <label>
            {l("Derecho", "Right", "Dret")}
            <select name="kind">
              {Object.entries(labels)
                .filter(([id]) => id !== "close")
                .map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
          <label>
            {l(
              "Detalle opcional. Evita datos sensibles.",
              "Optional details. Avoid sensitive data.",
              "Detall opcional. Evita dades sensibles.",
            )}
            <textarea name="message" maxLength={500} />
          </label>
          <SubmitButton value="request">
            {l(
              "Registrar solicitud",
              "Submit request",
              "Registra la sol·licitud",
            )}
          </SubmitButton>
        </form>
        {list(mine, false)}
      </section>
      {policy && (
        <section>
          <h2>
            {l(
              "Conservación del historial",
              "History retention",
              "Conservació de l’historial",
            )}
          </h2>
          <p>
            {l(
              "Desde el final del turno. Después se retiran las reservas y eventos vinculados del panel y las exportaciones. Tras el bloqueo se destruyen. Pausar no detiene la destrucción de lo ya bloqueado.",
              "Measured from slot end. Bookings and related events leave the dashboard and exports, then are destroyed after restriction. Pausing does not stop existing destruction schedules.",
              "Des del final del torn. Les reserves i els esdeveniments vinculats surten del panell i les exportacions. Després del bloqueig es destrueixen. La pausa no atura la destrucció ja programada.",
            )}
          </p>
          <form action={privacyAction}>
            {hidden}
            <label>
              {l("Días visibles", "Visible days", "Dies visibles")}
              <select name="days" defaultValue={policy.retentionDays ?? 0}>
                <option value="0">
                  {l("Sin automatizar", "Manual", "Manual")}
                </option>
                {[90, 180, 365, 730].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              {l(
                "Días de bloqueo según responsabilidades aplicables",
                "Restriction days based on applicable liabilities",
                "Dies de bloqueig segons les responsabilitats aplicables",
              )}
              <input
                type="number"
                min="1"
                max="36500"
                name="block"
                defaultValue={policy.blockDays ?? undefined}
              />
            </label>
            <label className="check">
              <input type="checkbox" required name="agree" />
              {l(
                "He revisado los plazos y autorizo esta instrucción.",
                "I have reviewed and authorize this schedule.",
                "He revisat els terminis i autoritzo aquesta instrucció.",
              )}
            </label>
            <SubmitButton value="retain">
              {l("Guardar plazos", "Save schedule", "Desa els terminis")}
            </SubmitButton>
          </form>
        </section>
      )}
      <section>
        {children ?? (
          <details>
            <summary>{labels.close}</summary>
            <p>
              {l(
                `Descarga tu copia antes. ${platform.name} verificará tu identidad y acordará la devolución o supresión y las citas pendientes antes del cierre.`,
                `Download a copy first. ${platform.name} will verify identity, agree on return or deletion and handle outstanding bookings before closing.`,
                `Descarrega la còpia abans. ${platform.name} verificarà la identitat i acordarà la devolució o supressió i les cites pendents abans del tancament.`,
              )}
            </p>
            <form action={privacyAction}>
              {hidden}
              <input type="hidden" name="kind" value="close" />
              <SubmitButton value="request">
                {l(
                  "Solicitar cierre",
                  "Request closure",
                  "Sol·licita el tancament",
                )}
              </SubmitButton>
            </form>
            <h3>
              {l(
                "Eliminar cuenta sin reservas",
                "Delete account without bookings",
                "Elimina el compte sense reserves",
              )}
            </h3>
            <p>
              {l(
                "Solo si no hay reservas, ni siquiera históricas, ni solicitudes abiertas. Se eliminan el perfil, servicios, turnos y bloqueos de clientes. Se reservan el enlace y las evidencias necesarias.",
                "Requires no bookings, including past bookings, or open requests. Removes profile, services, slots and customer blocks. The link stays reserved and required evidence is retained.",
                "Cal que no hi hagi reserves, ni històriques, ni peticions obertes. S’eliminen el perfil, serveis, torns i bloquejos de clients. Es reserven l’enllaç i les evidències necessàries.",
              )}
            </p>
            <form action={privacyAction}>
              {hidden}
              <label>
                {l(
                  "Contraseña actual",
                  "Current password",
                  "Contrasenya actual",
                )}
                <input
                  type="password"
                  autoComplete="current-password"
                  name="password"
                  required
                />
              </label>
              <label className="check">
                <input type="checkbox" name="confirm" required />
                {l(
                  "Confirmo la eliminación irreversible.",
                  "I confirm permanent deletion.",
                  "Confirmo l’eliminació irreversible.",
                )}
              </label>
              <SubmitButton value="close">
                {l("Eliminar cuenta", "Delete account", "Elimina el compte")}
              </SubmitButton>
            </form>
          </details>
        )}
      </section>
    </div>
  );
}
