import { owner } from "@/app/lib/owner";
import { customer, limited } from "@/app/lib/customer";
import { exportData } from "@/app/lib/privacy";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ scope: string }> },
) {
  const { scope } = await params;
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return new Response(null, { status: 403, headers });
  const user =
    scope === "empresa"
      ? await owner()
      : scope === "cliente"
        ? await customer()
        : null;
  if (!user) return new Response(null, { status: 401, headers });
  if (await limited("export-" + user.id, 5))
    return new Response(null, { status: 429, headers });
  return Response.json(await exportData(scope, user.id), {
    headers: {
      ...headers,
      "Content-Disposition": 'attachment; filename="bookmyhour-' + scope + '.json"',
    },
  });
}
