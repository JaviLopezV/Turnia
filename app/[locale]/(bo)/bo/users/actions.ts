"use server";

import { prisma } from "@/app/lib/prisma";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { MAX_IMPORT_BYTES, parseUserImport } from "@/app/lib/user-import";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const RoleSchema = z.enum(["CLIENT", "ADMIN", "SUPERADMIN"]);
type Role = z.infer<typeof RoleSchema>;

export type UserActionState =
  | { ok: true; userId?: string }
  | {
      ok: false;
      formError?: string;
      fieldErrors?: Record<string, string[]>;
    };

async function requireBoUser(locale: string) {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role as Role | undefined;
  const userId = (session?.user as any)?.id as string | undefined;

  if (!session) redirect(`/${locale}/login`);
  if (role !== "ADMIN" && role !== "SUPERADMIN") redirect(`/${locale}`);

  return { role, userId };
}

function canAdminDisableTarget(actorRole: Role, targetRole: Role) {
  if (actorRole === "SUPERADMIN") return true;
  // ADMIN: no puede deshabilitar ADMIN/SUPERADMIN
  if (actorRole === "ADMIN") return targetRole === "CLIENT";
  return false;
}

function canAdminSetRole(actorRole: Role, targetRole: Role, newRole: Role) {
  if (actorRole === "SUPERADMIN") return true;

  // ADMIN: puede alternar CLIENT <-> ADMIN, pero nunca tocar SUPERADMIN
  if (actorRole === "ADMIN") {
    const canPromote = targetRole === "CLIENT" && newRole === "ADMIN";
    const canDemote = targetRole === "ADMIN" && newRole === "CLIENT";
    return canPromote || canDemote;
  }

  return false;
}

function canAdminCreateRole(actorRole: Role, newRole: Role) {
  if (actorRole === "SUPERADMIN") return true;
  // ADMIN: puede crear CLIENT o ADMIN, nunca SUPERADMIN
  if (actorRole === "ADMIN") return newRole === "CLIENT" || newRole === "ADMIN";
  return false;
}

function canAdminEditTarget(actorRole: Role, targetRole: Role) {
  if (actorRole === "SUPERADMIN") return true;
  // ADMIN: solo puede editar CLIENT y ADMIN (nunca SUPERADMIN)
  if (actorRole === "ADMIN") return targetRole !== "SUPERADMIN";
  return false;
}

const CreateUserSchema = z.object({
  email: z.string().email(),
  name: z.string().trim().optional().or(z.literal("")),
  notes: z.string().trim().optional().or(z.literal("")),
  role: RoleSchema,
  disabled: z.enum(["true", "false"]).default("false"),
  availableClasses: z.coerce.number().int().min(0).default(0),
  availablePrivateClasses: z.coerce.number().int().min(0).default(0),
});

const UpdateUserSchema = z.object({
  password: z
    .union([
      z.literal(""),
      z
        .string()
        .min(8)
        .refine((value) => Buffer.byteLength(value, "utf8") <= 72),
    ])
    .optional(),
  name: z.string().trim().optional().or(z.literal("")),
  notes: z.string().trim().optional().or(z.literal("")),
  role: RoleSchema.optional(),
  disabled: z.enum(["true", "false"]).optional(),
  availableClasses: z.coerce.number().int().min(0),
  availablePrivateClasses: z.coerce.number().int().min(0),
});

export async function createUser(
  locale: string,
  _prev: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  const { role: actorRole } = await requireBoUser(locale);

  const parsed = CreateUserSchema.safeParse({
    email: formData.get("email"),
    name: formData.get("name"),
    notes: formData.get("notes"),
    role: formData.get("role"),
    disabled: formData.get("disabled"),
    availableClasses: formData.get("availableClasses"),
    availablePrivateClasses: formData.get("availablePrivateClasses"),
  });

  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return { ok: false, fieldErrors: flat.fieldErrors as any };
  }

  if (!canAdminCreateRole(actorRole, parsed.data.role)) {
    return { ok: false, formError: "No autorizado." };
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { ok: false, fieldErrors: { email: ["Email ya existe."] } };
  }

  const created = await prisma.user.create({
    data: {
      email,
      name: parsed.data.name ? String(parsed.data.name).trim() : null,
      notes: parsed.data.notes ? String(parsed.data.notes).trim() : null,
      role: parsed.data.role as any,
      disabled: parsed.data.disabled === "true",
      availableClasses: parsed.data.availableClasses,
      availablePrivateClasses: parsed.data.availablePrivateClasses,
    },
    select: { id: true },
  });

  revalidatePath(`/${locale}/bo/users`);
  return { ok: true, userId: created.id };
}

export async function updateUser(
  locale: string,
  userId: string,
  _prev: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  const { role: actorRole, userId: actorId } = await requireBoUser(locale);

  const parsed = UpdateUserSchema.safeParse({
    name: formData.get("name"),
    notes: formData.get("notes"),
    role: formData.get("role") || undefined,
    disabled: (formData.get("disabled") as any) || undefined,
    availableClasses: formData.get("availableClasses"),
    availablePrivateClasses: formData.get("availablePrivateClasses"),
    password: formData.get("password") ?? undefined,
  });

  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return { ok: false, fieldErrors: flat.fieldErrors as any };
  }

  if (parsed.data.password) {
    const actor = actorId
      ? await prisma.user.findUnique({
          where: { id: actorId },
          select: { role: true, disabled: true, deleted: true },
        })
      : null;
    if (
      !actor ||
      actor.role !== "SUPERADMIN" ||
      actor.disabled ||
      actor.deleted
    ) {
      return { ok: false, formError: "No autorizado." };
    }
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!target) return { ok: false, formError: "Usuario no encontrado." };

  const targetRole = target.role as Role;
  if (!canAdminEditTarget(actorRole, targetRole)) {
    return { ok: false, formError: "No autorizado." };
  }

  const isSelf = actorId && actorId === userId;

  const data: any = {
    name: parsed.data.name ? String(parsed.data.name).trim() : null,
    notes: parsed.data.notes ? String(parsed.data.notes).trim() : null,
    availableClasses: parsed.data.availableClasses,
    availablePrivateClasses: parsed.data.availablePrivateClasses,
  };

  if (parsed.data.password) {
    data.password = await bcrypt.hash(parsed.data.password, 10);
    data.resetTokenHash = null;
    data.resetTokenExp = null;
  }

  // Solo permitir cambiar rol/disabled si no es self
  if (!isSelf) {
    if (parsed.data.disabled) {
      const desiredDisabled = parsed.data.disabled === "true";
      if (canAdminDisableTarget(actorRole, targetRole)) {
        data.disabled = desiredDisabled;
      }
    }

    if (parsed.data.role) {
      const newRole = parsed.data.role;
      if (canAdminSetRole(actorRole, targetRole, newRole)) {
        data.role = newRole;
      }
    }
  }

  await prisma.user.update({
    where: { id: userId },
    data,
    select: { id: true },
  });

  revalidatePath(`/${locale}/bo/users/${userId}/edit`);
  return { ok: true, userId };
}

export async function setUserDisabled(
  locale: string,
  userId: string,
  formData: FormData,
) {
  const { role: actorRole, userId: actorId } = await requireBoUser(locale);

  // Evitar auto-bloqueo accidental
  if (actorId && actorId === userId) return;

  const desired = String(formData.get("disabled") ?? "");
  const parsedDisabled = z.enum(["true", "false"]).safeParse(desired);
  if (!parsedDisabled.success) return;

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!target) return;

  const targetRole = target.role as Role;

  if (!canAdminDisableTarget(actorRole, targetRole)) return;

  await prisma.user.update({
    where: { id: userId },
    data: { disabled: parsedDisabled.data === "true" },
    select: { id: true },
  });

  revalidatePath(`/${locale}/bo/users`);
}

export async function setUserRole(
  locale: string,
  userId: string,
  formData: FormData,
) {
  const { role: actorRole, userId: actorId } = await requireBoUser(locale);

  // Evitar que alguien se quite su propio acceso por accidente
  if (actorId && actorId === userId) return;

  const desired = String(formData.get("role") ?? "");
  const parsedRole = RoleSchema.safeParse(desired);
  if (!parsedRole.success) return;

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!target) return;

  const targetRole = target.role as Role;
  const newRole = parsedRole.data;

  if (!canAdminSetRole(actorRole, targetRole, newRole)) return;

  await prisma.user.update({
    where: { id: userId },
    data: { role: newRole as any },
    select: { id: true },
  });

  revalidatePath(`/${locale}/bo/users`);
}

export async function importUsers(locale: string, formData: FormData) {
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
    file.size > MAX_IMPORT_BYTES
  ) {
    return { ok: false as const, error: "invalidFile" as const };
  }
  const parsed = parseUserImport(await file.text(), actor.role);
  if (!parsed.ok) return parsed;
  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findMany({
        where: {
          email: { in: parsed.users.map((u) => u.email), mode: "insensitive" },
        },
        select: { email: true },
      });
      if (existing.length)
        return {
          ok: false as const,
          error: "existing" as const,
          details: existing
            .slice(0, 10)
            .map((u) => u.email)
            .join(", "),
        };
      const created = await tx.user.createMany({ data: parsed.users });
      return { ok: true as const, count: created.count };
    });
    if (result.ok) revalidatePath(`/${locale}/bo/users`);
    return result;
  } catch {
    return { ok: false as const, error: "saveFailed" as const };
  }
}
