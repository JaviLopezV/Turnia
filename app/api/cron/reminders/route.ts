import { privacyJobs } from "@/app/lib/privacy";
import { reminders } from "@/app/lib/guest-mail";

export const maxDuration = 120;

// Leave 20 seconds of cron-job.org’s 30-second window for the last SMTP send.
const batchStartWindowMs = 10_000;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return new Response(null, { status: 401 });
  }
  const [result, clean] = await Promise.all([
    reminders(Date.now() + batchStartWindowMs),
    privacyJobs.retention().then(
      () => true,
      (error: unknown) => {
        const code = error instanceof Error && "code" in error ? error.code : null;
        console.error(
          "Cron retention failed",
          typeof code === "string" && /^P\d{4}$/.test(code) ? code : "unknown",
        );
        return false;
      },
    ),
  ]);
  if (!clean)
    return Response.json(
      { ...result, retentionFailed: true },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  return Response.json(result, {
    status: result.failed ? 503 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
