"use server";
import { publishSlots } from "@/app/lib/agenda";
import {
  startTransfer,
  cancelTransfer,
  authorizeTransfer,
  takeOwnership,
} from "@/app/lib/ownership";
import { createStaffService } from "@/app/lib/services";
import { getLocale } from "next-intl/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { customer, limited } from "@/app/lib/customer";
import { digest, owner } from "@/app/lib/owner";
import { acceptInvite, administer, setAvailability } from "@/app/lib/team";
import { change } from "@/app/lib/protection";
import { mail, notifyReservation } from "@/app/lib/guest-mail";
import { platform } from "@/app/lib/platform";
import { agendaText } from "@/app/lib/agenda-language";

export async function teamAction(form: FormData) {
  const locale = await getLocale(),
    t = agendaText(locale);
  const field = (k: string) => String(form.get(k) ?? "");
  const intent = field("intent"),
    id = field("id"),
    businessId = field("businessId"),
    admin = field("admin") === "1";
  const path =
    "/" +
    locale +
    "/equipo?" +
    (admin ? "admin=1&" : "business=" + encodeURIComponent(businessId) + "&");
  let status = "error";
  if (admin) {
    const b = await owner();
    const token = (await cookies()).get("agenda-owner")?.value;
    if (
      b &&
      b.id === businessId &&
      token &&
      !(await limited("team-" + b.id, 50))
    ) {
      const result = await administer(
        digest(token),
        b.id,
        intent,
        id,
        intent === "visibility"
          ? field("show") === "yes"
          : intent === "assign"
            ? field("slot")
            : {
                serviceIds: form.getAll("service"),
                email: field("email"),
                name: field("name"),
                role: field("role"),
                permissions: form.getAll("permissions"),
              },
      );
      if (result) status = "ok";
      if (result?.email) {
        try {
          await mail(
            result.email,
            t("Invitación al equipo"),
            b.name +
              "\n" +
              t("Accede con este correo y acepta en 72 horas.") +
              "\n" +
              platform.url +
              "/" +
              locale +
              "/equipo",
          );
        } catch {
          status = "mail";
        }
      }
    }
  } else {
    const me = await customer();
    if (me) {
      if (intent === "publish") {
        if (!(await limited("staff-publish-" + me.id, 20)))
          status = await publishSlots(businessId, form, me.sessionId);
      } else if (intent === "service") {
        if (
          !(await limited("staff-service-" + me.id, 20)) &&
          (await createStaffService(
            me.sessionId,
            businessId,
            Object.fromEntries(form),
          ))
        )
          status = "ok";
      } else if (intent === "accept") {
        if (await acceptInvite(me.sessionId, businessId, id)) status = "ok";
      } else if (intent === "open" || intent === "close") {
        if (
          await setAvailability(me.sessionId, businessId, id, intent === "open")
        )
          status = "ok";
      } else if (
        await change(businessId, id, intent, undefined, me.sessionId)
      ) {
        status = "ok";
        if (["CONFIRMED", "DECLINED", "CANCELED"].includes(intent)) {
          try {
            await notifyReservation(id);
          } catch {
            status = "mail";
          }
        }
      }
    }
  }
  redirect(path + "status=" + status);
}

export async function ownershipAction(form: FormData) {
  if (process.env.BOOKMYHOUR_OWNERSHIP_TRANSFER !== "enabled") return;
  const locale = await getLocale(),
    t = agendaText(locale),
    jar = await cookies();
  const read = (key: string) => String(form.get(key) ?? "");
  const id = read("id"),
    businessId = read("businessId"),
    intent = read("intent");
  const path = "/" + locale + "/equipo?";
  if (intent === "take") {
    const me = await customer();
    if (
      me &&
      read("ack") === "yes" &&
      read("password") === read("repeat") &&
      !(await limited("ownership-" + me.id, 6)) &&
      (await takeOwnership(
        me.sessionId,
        businessId,
        id,
        read("offer"),
        read("password"),
      ))
    ) {
      redirect("/" + locale + "/empresa/acceso");
    }
    redirect(
      path + "business=" + encodeURIComponent(businessId) + "&status=error",
    );
  }
  const token = jar.get("agenda-owner")?.value;
  const b = await owner();
  if (
    !token ||
    !b ||
    b.id !== businessId ||
    (await limited("transfer-" + businessId, 12))
  )
    redirect(path + "admin=1&status=error");
  const session = digest(token);
  let status = "error";
  if (intent === "request") {
    const issued = await startTransfer(businessId, id, session);
    if (issued) {
      try {
        await mail(
          issued.email,
          t("Transferir propiedad"),
          b.name +
            " → " +
            issued.target +
            "\n" +
            t(
              "Código de transferencia válido durante 10 minutos. No lo compartas.",
            ) +
            " " +
            issued.code,
        );
        jar.set("agenda-transfer", issued.nonce, {
          secure: process.env.NODE_ENV === "production",
          httpOnly: true,
          sameSite: "strict",
          path: "/",
          maxAge: 600,
        });
        status = "sent";
      } catch {
        status = "error";
      }
    }
  } else if (intent === "approve" && read("ack") === "yes") {
    if (
      await authorizeTransfer(
        businessId,
        id,
        session,
        jar.get("agenda-transfer")?.value ?? "",
        read("code"),
      )
    ) {
      jar.delete("agenda-transfer");
      status = "offered";
    }
  } else if (
    intent === "revoke" &&
    (await cancelTransfer(businessId, session))
  ) {
    jar.delete("agenda-transfer");
    status = "ok";
  }
  redirect(path + "admin=1&status=" + status);
}
