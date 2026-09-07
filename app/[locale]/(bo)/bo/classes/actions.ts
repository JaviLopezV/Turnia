"use server";

import {
  reserveClass,
  cancelReservation,
  updateBookableClass,
} from "@/app/lib/bookings";
import { prisma } from "@/app/lib/prisma";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  MAX_CLASS_IMPORT_BYTES,
  parseClassImport,
} from "@/app/lib/class-import";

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
  type: z.enum(["COMUN", "PRIVADA"]),
  // Solo para clases comunes: cuántos meses crear en recurrencia.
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

    const normalizedType = parsed.data.type;
    const months = recurrenceToMonths(parsed.data.recurrence);

    // Si es común, creamos una clase semanal en el mismo día/hora
    // durante el periodo elegido.
    if (normalizedType === "COMUN") {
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
        type: "COMUN" | "PRIVADA";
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

    // No común => una sola sesión.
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

    await updateBookableClass(classId, {
      title: parsed.data.title,
      type: parsed.data.type,
      instructor: parsed.data.instructor || null,
      notes: parsed.data.notes || null,
      startsAt: starts,
      endsAt: ends,
      capacity: parsed.data.capacity,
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
    const messages: Record<string, string> = {
      CAPACITY_BELOW_BOOKINGS:
        "El aforo no puede ser inferior al número de reservas activas.",
      TYPE_HAS_BOOKINGS:
        "Cancela las reservas activas antes de cambiar el tipo de clase.",
      OVERLAPPING_CLASS:
        "Ese horario se solapa con otra reserva de uno de los clientes inscritos.",
      RETRY_REQUIRED: "Hay cambios simultáneos. Inténtalo de nuevo.",
    };
    return {
      ok: false,
      formError: messages[msg] || "No se pudo guardar la clase.",
    };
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

  await cancelReservation(bookingId, { isAdmin: true });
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
 * - Consumir 1 crédito del saldo correspondiente al tipo de clase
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
    await reserveClass(sessionId, userId, true);

    return { ok: true };
  } catch (e: any) {
    const msg = typeof e?.message === "string" ? e.message : "BOOKING_FAILED";
    return { ok: false, error: msg };
  }
}

export async function importClasses(locale: string, formData: FormData) {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id;
  const actor = id
    ? await prisma.user.findUnique({
        where: { id },
        select: { role: true, disabled: true, deleted: true },
      })
    : null;
  if (
    !actor ||
    actor.disabled ||
    actor.deleted ||
    !["ADMIN", "SUPERADMIN"].includes(actor.role)
  ) {
    return { ok: false as const, error: "unauthorized" as const };
  }
  const file = formData.get("file");
  if (
    !(file instanceof File) ||
    !file.name.toLowerCase().endsWith(".json") ||
    file.size === 0 ||
    file.size > MAX_CLASS_IMPORT_BYTES
  ) {
    return { ok: false as const, error: "invalidFile" as const };
  }
  const parsed = parseClassImport(await file.text(), actor.role);
  if (!parsed.ok) return parsed;
  try {
    const result = await prisma.$transaction(
      async (tx) => {
        const existing = await tx.classSession.findMany({
          where: {
            OR: parsed.sessions.map(({ title, type, startsAt, endsAt }) => ({
              title,
              type,
              startsAt,
              endsAt,
            })),
          },
          select: { title: true, startsAt: true },
          take: 10,
        });
        if (existing.length)
          return {
            ok: false as const,
            error: "existing" as const,
            details: existing
              .map((s) => `${s.title} (${s.startsAt.toISOString()})`)
              .join(", "),
          };
        const created = await tx.classSession.createMany({
          data: parsed.sessions,
        });
        return { ok: true as const, count: created.count };
      },
      { isolationLevel: "Serializable" },
    );
    if (result.ok) {
      revalidatePath(`/${locale}/bo/classes`);
      revalidatePath(`/${locale}/classes`);
    }
    return result;
  } catch {
    return { ok: false as const, error: "saveFailed" as const };
  }
}
