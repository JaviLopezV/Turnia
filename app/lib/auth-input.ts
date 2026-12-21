import { z } from "zod";

// bcrypt limits input by bytes, including for multibyte characters.
export const newPassword = z
  .string()
  .min(8)
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72);

export const mailLocale = z.enum(["es", "en", "ca"]).optional();
export const emailCode = z.string().regex(/^\d{6}$/);

export const pendingRegistration = {
  role: "CLIENT",
  disabled: true,
  deleted: false,
  emailVerifiedAt: null,
  verifyTokenHash: { not: null },
} as const;
