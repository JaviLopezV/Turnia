import { z } from "zod";

const required = z.string().trim().min(1);
const https = z.url({ protocol: /^https$/ });
const origin = https.refine(value => new URL(value).origin === value);
const schema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }).refine(value =>
    URL.canParse(value) && !["localhost", "127.0.0.1", "[::1]"].includes(new URL(value).hostname)),
  NEXTAUTH_SECRET: required.min(32),
  CRON_SECRET: required.min(32),
  APP_URL: origin,
  NEXTAUTH_URL: origin,
  NEXT_PUBLIC_SITE_URL: origin,
  NEXT_PUBLIC_PLATFORM_NAME: required,
  NEXT_PUBLIC_CONTACT_EMAIL: z.email().refine(v => !v.endsWith("@example.com")),
  NEXT_PUBLIC_LEGAL_OWNER: required.refine(v => v !== "[Titular]"),
  UPSTASH_REDIS_REST_URL: https,
  UPSTASH_REDIS_REST_TOKEN: required,
  SMTP_HOST: required,
  SMTP_PORT: z.coerce.number().int().min(1).max(65535),
  SMTP_SECURE: z.enum(["true", "false"]),
  SMTP_USER: required,
  SMTP_PASS: required,
  SMTP_FROM: required.refine(v => z.email().safeParse(v.match(/<([^<>]+)>$/)?.[1] ?? v).success &&
    !/@(resend\.dev|tu-dominio\.es|example\.com)>?$/i.test(v)),
}).refine(v => v.NEXTAUTH_SECRET !== v.CRON_SECRET, {path: ["CRON_SECRET"]})
  .refine(v => v.APP_URL === v.NEXTAUTH_URL && v.APP_URL === v.NEXT_PUBLIC_SITE_URL,
    {path: ["APP_URL", "NEXTAUTH_URL", "NEXT_PUBLIC_SITE_URL"]});

const result = schema.safeParse(process.env);
if (!result.success) {
  console.error("Revisa estas variables de Vercel", result.error.issues.flatMap(i => i.path));
  process.exit(1);
}
