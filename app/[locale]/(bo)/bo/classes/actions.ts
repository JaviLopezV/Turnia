"use server";

import { prisma } from "@/app/lib/prisma";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";
import { redirect } from "next/navigation";

export type ClassActionState =
  | { ok: true; classId?: string }
  | { ok: false; fieldErrors?: Record<string, string[]>; formError?: string };

async function requireBoUser(locale: string) {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;

  if (!session) redirect(`/${locale}/login`);
  if (role !== "ADMIN" && role !== "SUPERADMIN") redirect(`/${locale}`);

  return true;
}

const ClassUpsertSchema = z.object({
  title: z.string().min(1, "Título obligatorio"),
  type: z.string().min(1, "Tipo obligatorio"),
  // Solo para clases colectivas: cuántos meses crear en recurrencia.
  // Valores UI: "3m" | "6m" | "9m" | "12m"
  recurrence: z.string().optional().nullable(),
  instructor: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  // UI: date/time split in 4 inputs (start date/time + end date/time).
  // Nota: por reglas de negocio, inicio y fin siempre son el mismo día.
  startDate: z.string().min(1, "Día de inicio obligatorio"),
  startTime: z.string().min(1, "Hora de inicio obligatoria"),
  endDate: z.string().min(1, "Día de fin obligatorio"),
  endTime: z.string().min(1, "Hora de fin obligatoria"),
  capacity: z.coerce.number().int().min(1, "Aforo mínimo 1"),
});

function normalizeType(v: string) {
  // Permitimos varias escrituras ("Colectiva", "COLECTIVA", etc.)
  const s = (v ?? "").trim().toLowerCase();
  if (s === "colectiva" || s === "colectivas") return "COLECTIVA";
  if (s === "privada" || s === "privadas") return "PRIVADA";
  // Si en el futuro hay más tipos, devolvemos el original.
  return v;
}

function recurrenceToMonths(v: string | null | undefined): number | null {
  if (!v) return null;
  const s = String(v).trim().toLowerCase();
  if (s === "3m" || s === "3" || s === "3mes" || s === "3meses") return 3;
  if (s === "6m" || s === "6" || s === "6mes" || s === "6meses") return 6;
  if (s === "9m" || s === "9" || s === "9mes" || s === "9meses") return 9;
  if (s === "12m" || s === "12" || s === "1a" || s === "1año" || s === "1ano")
    return 12;
  return null;
}

function addMonths(d: Date, months: number) {
  const out = new Date(d);
  const day = out.getDate();
  out.setMonth(out.getMonth() + months);
  // Ajuste por meses con menos días.
  if (out.getDate() !== day) out.setDate(0);
  return out;
}

function addDays(d: Date, days: number) {
  const out = new Date(d);
  out.setDate(out.getDate() + days);
  return out;
}

function parseDateOrThrow(v: string, key: string) {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new Error(`INVALID_${key}`);
  return d;
}

function dateKeyInTz(d: Date, timeZone: string) {
  // YYYY-MM-DD en una zona horaria específica (estable para comparar días)
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(d);
}

function assertNotInPastDay(d: Date) {
  // BO: no permitir clases en días anteriores al día actual (Europe/Madrid)
  const tz = "Europe/Madrid";
  const startDay = dateKeyInTz(d, tz);
  const today = dateKeyInTz(new Date(), tz);
  if (startDay < today) throw new Error("PAST_DAY");
}

function combineLocalDateTime(date: string, time: string) {
  // date: YYYY-MM-DD, time: HH:mm
  return `${date}T${time}`;
}

export async function createClassSession(
  locale: string,
  _prev: ClassActionState,
  formData: FormData,
): Promise<ClassActionState> {
  await requireBoUser(locale);

  const parsed = ClassUpsertSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    type: String(formData.get("type") ?? ""),
    recurrence: (formData.get("recurrence") as string) || null,
    instructor: (formData.get("instructor") as string) || null,
    notes: (formData.get("notes") as string) || null,
    startDate: String(formData.get("startDate") ?? ""),
    startTime: String(formData.get("startTime") ?? ""),
    endDate: String(formData.get("endDate") ?? ""),
    endTime: String(formData.get("endTime") ?? ""),
    capacity: formData.get("capacity"),
  });

  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      ok: false,
      fieldErrors: flat.fieldErrors,
      formError: flat.formErrors?.[0],
    };
  }

  try {
    // Regla: inicio y fin siempre son el mismo día => forzamos endDate = startDate
    const startsAtStr = combineLocalDateTime(
      parsed.data.startDate,
      parsed.data.startTime,
    );
    const endsAtStr = combineLocalDateTime(
      parsed.data.startDate,
      parsed.data.endTime,
    );

    const starts = parseDateOrThrow(startsAtStr, "STARTS_AT");
    const ends = parseDateOrThrow(endsAtStr, "ENDS_AT");

    assertNotInPastDay(starts);
    if (ends <= starts)
      return {
        ok: false,
        formError: "La hora de fin debe ser posterior al inicio.",
      };

    const normalizedType = normalizeType(parsed.data.type);
    const months = recurrenceToMonths(parsed.data.recurrence);

    // Si es colectiva, creamos una clase semanal en el mismo día/hora
    // durante el periodo elegido.
    if (normalizedType === "COLECTIVA") {
      if (!months) {
        return {
          ok: false,
          fieldErrors: { recurrence: ["Selecciona la recurrencia."] },
        };
      }

      const until = addMonths(starts, months);
      const durationMs = ends.getTime() - starts.getTime();
      const toCreate: Array<{
        title: string;
        type: string;
        instructor: string | null;
        notes: string | null;
        startsAt: Date;
        endsAt: Date;
        capacity: number;
      }> = [];

      // Incluimos la clase del día seleccionado (siempre) y luego cada +7 días
      for (let cur = new Date(starts); cur < until; cur = addDays(cur, 7)) {
        const curEnds = new Date(cur.getTime() + durationMs);
        toCreate.push({
          title: parsed.data.title,
          type: normalizedType,
          instructor: parsed.data.instructor || null,
          notes: parsed.data.notes || null,
          startsAt: new Date(cur),
          endsAt: curEnds,
          capacity: parsed.data.capacity,
        });
      }

      if (toCreate.length === 0) {
        return {
          ok: false,
          formError: "No hay fechas para crear con esa recurrencia.",
        };
      }

      const created = await prisma.$transaction(async (tx) => {
        const ids: string[] = [];
        for (const data of toCreate) {
          const r = await tx.classSession.create({
            data,
            select: { id: true },
          });
          ids.push(r.id);
        }
        return ids;
      });

      return { ok: true, classId: created[0] };
    }

    // No colectiva => una sola sesión.
    const created = await prisma.classSession.create({
      data: {
        title: parsed.data.title,
        type: normalizedType,
        instructor: parsed.data.instructor || null,
        notes: parsed.data.notes || null,
        startsAt: starts,
        endsAt: ends,
        capacity: parsed.data.capacity,
      },
      select: { id: true },
    });

    return { ok: true, classId: created.id };
  } catch (e: any) {
    const msg = typeof e?.message === "string" ? e.message : "";
    if (msg === "PAST_DAY") {
      return {
        ok: false,
        formError: "No se pueden crear clases en fechas anteriores a hoy.",
      };
    }
    return { ok: false, formError: "No se pudo crear la clase." };
  }
}

export async function updateClassSession(
  locale: string,
  classId: string,
  _prev: ClassActionState,
  formData: FormData,
): Promise<ClassActionState> {
  await requireBoUser(locale);

  const parsed = ClassUpsertSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    type: String(formData.get("type") ?? ""),
    recurrence: (formData.get("recurrence") as string) || null,
    instructor: (formData.get("instructor") as string) || null,
    notes: (formData.get("notes") as string) || null,
    startDate: String(formData.get("startDate") ?? ""),
    startTime: String(formData.get("startTime") ?? ""),
    endDate: String(formData.get("endDate") ?? ""),
    endTime: String(formData.get("endTime") ?? ""),
    capacity: formData.get("capacity"),
  });

  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      ok: false,
      fieldErrors: flat.fieldErrors,
      formError: flat.formErrors?.[0],
    };
  }

  try {
    const startsAtStr = combineLocalDateTime(
      parsed.data.startDate,
      parsed.data.startTime,
    );
    const endsAtStr = combineLocalDateTime(
      parsed.data.startDate,
      parsed.data.endTime,
    );

    const starts = parseDateOrThrow(startsAtStr, "STARTS_AT");
    const ends = parseDateOrThrow(endsAtStr, "ENDS_AT");

    // En edición: no permitir mover la clase a un día anterior a hoy.
    // (Pero si la clase ya estaba en el pasado, permitimos guardar cambios
    //  sin cambiar el día, para no bloquear correcciones administrativas.)
    const tz = "Europe/Madrid";
    const newDay = dateKeyInTz(starts, tz);
    const today = dateKeyInTz(new Date(), tz);
    if (newDay < today) {
      const existing = await prisma.classSession.findUnique({
        where: { id: classId },
        select: { startsAt: true },
      });
      const existingDay = existing?.startsAt
        ? dateKeyInTz(existing.startsAt, tz)
        : null;
      if (!existingDay || existingDay !== newDay) throw new Error("PAST_DAY");
    }
    if (ends <= starts)
      return {
        ok: false,
        formError: "La hora de fin debe ser posterior al inicio.",
      };

    await prisma.classSession.update({
      where: { id: classId },
      data: {
        title: parsed.data.title,
        type: parsed.data.type,
        instructor: parsed.data.instructor || null,
        notes: parsed.data.notes || null,
        startsAt: starts,
        endsAt: ends,
        capacity: parsed.data.capacity,
      },
      select: { id: true },
    });

    return { ok: true, classId };
  } catch (e: any) {
    const msg = typeof e?.message === "string" ? e.message : "";
    if (msg === "PAST_DAY") {
      return {
        ok: false,
        formError: "No se pueden guardar clases en fechas anteriores a hoy.",
      };
    }
    return { ok: false, formError: "No se pudo guardar la clase." };
  }
}

export async function deleteClassSession(locale: string, classId: string) {
  await requireBoUser(locale);
  await prisma.classSession.delete({
    where: { id: classId },
    select: { id: true },
  });
}

export async function cancelBookingAsAdmin(locale: string, bookingId: string) {
  await requireBoUser(locale);

  await prisma.$transaction(async (tx) => {
    const now = new Date();

    const b = await tx.booking.findUnique({
      where: { id: bookingId },
      select: {
        id: true,
        status: true,
        userId: true,
        session: { select: { startsAt: true } },
      },
    });
    if (!b) throw new Error("NOT_FOUND");

    // Regla: no se puede cancelar una clase pasada (ni siquiera admin).
    if (b.session.startsAt.getTime() <= now.getTime()) {
      throw new Error("PAST_CLASS");
    }

    // Si ya está cancelada, no hacemos nada (idempotente).
    if (b.status === "CANCELED") return;

    // Al cancelar, devolvemos 1 clase disponible.
    await tx.user.update({
      where: { id: b.userId },
      data: { availableClasses: { increment: 1 } },
      select: { id: true },
    });

    await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: "CANCELED",
        canceledAt: now,
        // Si se cancela una reserva, limpiamos asistencia por coherencia.
        attended: false,
        attendedAt: null,
      },
      select: { id: true },
    });
  });
}

export async function setBookingAttendance(
  locale: string,
  bookingId: string,
  attended: boolean,
) {
  await requireBoUser(locale);

  await prisma.booking.update({
    where: { id: bookingId },
    data: {
      attended: !!attended,
      attendedAt: attended ? new Date() : null,
    },
    select: { id: true },
  });
}

export type AdminBookState =
  | { ok: true }
  | { ok: false; error: string; details?: string };

/**
 * Reserva una clase en nombre de un cliente (ADMIN/SUPERADMIN).
 * Aplica las mismas reglas que la reserva del propio cliente:
 * - No reservar clases pasadas
 * - Respetar aforo
 * - Consumir 1 crédito (availableClasses) del cliente
 * - Si la reserva existía cancelada, reactivarla (consumiendo 1 crédito)
 */
export async function createBookingAsAdmin(
  locale: string,
  sessionId: string,
  userId: string,
): Promise<AdminBookState> {
  await requireBoUser(locale);

  if (!sessionId || !userId) {
    return { ok: false, error: "MISSING_PARAMS" };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const now = new Date();

      const cs = await tx.classSession.findUnique({
        where: { id: sessionId },
        select: { id: true, capacity: true, startsAt: true },
      });
      if (!cs) throw new Error("NOT_FOUND");

      // No se puede reservar una clase pasada.
      if (cs.startsAt.getTime() <= now.getTime()) {
        throw new Error("PAST_CLASS");
      }

      // Validamos que el usuario existe y es un cliente activo.
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          role: true,
          deleted: true,
          disabled: true,
          availableClasses: true,
        },
      });
      if (!user) throw new Error("USER_NOT_FOUND");
      if (user.role !== "CLIENT") throw new Error("USER_NOT_CLIENT");
      if (user.deleted || user.disabled) throw new Error("USER_INACTIVE");

      const bookedCount = await tx.booking.count({
        where: { sessionId, status: "ACTIVE" },
      });
      if (bookedCount >= cs.capacity) throw new Error("FULL");

      // Si ya existe una reserva para ese usuario/sesión:
      // - Si está activa, no permitimos duplicar.
      // - Si está cancelada, reactivar consume 1 crédito.
      const existing = await tx.booking.findUnique({
        where: { sessionId_userId: { sessionId, userId } },
        select: { id: true, status: true },
      });

      if (existing) {
        if (existing.status === "ACTIVE") throw new Error("ALREADY_BOOKED");

        const dec = await tx.user.updateMany({
          where: { id: userId, availableClasses: { gt: 0 } },
          data: { availableClasses: { decrement: 1 } },
        });
        if (dec.count === 0) throw new Error("NO_CLASSES");

        await tx.booking.update({
          where: { id: existing.id },
          data: {
            status: "ACTIVE",
            canceledAt: null,
          },
          select: { id: true },
        });
        return;
      }

      if ((user.availableClasses ?? 0) <= 0) throw new Error("NO_CLASSES");

      const dec = await tx.user.updateMany({
        where: { id: userId, availableClasses: { gt: 0 } },
        data: { availableClasses: { decrement: 1 } },
      });
      if (dec.count === 0) throw new Error("NO_CLASSES");

      await tx.booking.create({
        data: { sessionId, userId },
        select: { id: true },
      });
    });

    return { ok: true };
  } catch (e: any) {
    const msg = typeof e?.message === "string" ? e.message : "BOOKING_FAILED";
    return { ok: false, error: msg };
  }
}
