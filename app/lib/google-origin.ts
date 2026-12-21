// The state, nonce and PKCE cookie is host-only. Start on the callback host
// even when the user followed a Vercel deployment link.
export function googleStartRedirect(request: URL, callback: string) {
  const target = new URL(callback);
  if (!request.searchParams.has("start") || request.origin === target.origin)
    return null;

  // Never forward an authorization code, state or an arbitrary redirect target.
  for (const key of ["start", "area", "slug"]) {
    const value = request.searchParams.get(key);
    if (value) target.searchParams.set(key, value);
  }
  if (!target.searchParams.has("start")) target.searchParams.set("start", "es");
  return target;
}
