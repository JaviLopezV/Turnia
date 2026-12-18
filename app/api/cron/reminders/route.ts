import { reminders } from "@/app/lib/guest-mail";

export const maxDuration = 120;

// Leave 20 seconds of cron-job.org’s 30-second window for the last SMTP send.
const batchStartWindowMs = 10_000;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return new Response(null, { status: 401 });
  }
  const result = await reminders(Date.now() + batchStartWindowMs);
  return Response.json(result, {
    status: result.failed ? 503 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
