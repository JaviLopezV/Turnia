import { googleStartRedirect } from "@/app/lib/google-origin";
import {
  beginBusinessGoogle,
  googleTicketKey,
  ownerMaxAge,
} from "@/app/lib/business-google";
import { owner } from "@/app/lib/owner";
import { Issuer, generators } from "openid-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import {
  limited,
  googleEnabled,
  cookieOptions,
  beginSession,
  setSession,
  sendCustomerCode,
  customer,
} from "@/app/lib/customer";
import { z } from "zod";
export async function GET(req: NextRequest) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (!googleEnabled || !origin) return new Response(null, { status: 404 });
  const callback = origin + "/api/customer/google/callback";
  const canonical = googleStartRedirect(new URL(req.url), callback);
  if (canonical) return NextResponse.redirect(canonical);
  const jar = await cookies(),
    key = "turnia-google";
  const params = req.nextUrl.searchParams;
  const [state, nonce, verifier, savedLocale, savedArea, savedSlug] =
    jar.get(key)?.value.split("|") ?? [];
  const lang = params.has("start") ? params.get("start") : savedLocale;
  const locale = lang === "en" || lang === "ca" ? lang : "es";
  // Only the initiating request selects the account type. Ignore callback query overrides.
  const business =
    (params.has("start") ? params.get("area") : savedArea) === "empresa";
  const slug = params.get("slug") ?? "";
  const home = origin + "/" + locale + (business ? "/empresa" : "/cliente");
  const fail = () =>
    NextResponse.redirect(home + (business ? "/acceso" : "") + "?msg=google");
  if (business ? await owner() : await customer())
    return NextResponse.redirect(home);
  if (await limited(business ? "business-google" : "google", 15)) return fail();
  try {
    const issuer = await Issuer.discover("https://accounts.google.com");
    const client = new issuer.Client({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uris: [callback],
      response_types: ["code"],
    });
    if (params.has("start")) {
      const state = generators.state(),
        nonce = generators.nonce(),
        verifier = generators.codeVerifier();
      if (business) jar.delete(googleTicketKey);
      jar.set(
        key,
        [
          state,
          nonce,
          verifier,
          locale,
          business ? "empresa" : "cliente",
          business && slug.length <= 60 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
            ? slug
            : "",
        ].join("|"),
        {
          ...cookieOptions,
          maxAge: 600,
        },
      );
      return NextResponse.redirect(
        client.authorizationUrl({
          scope: "openid email",
          state,
          nonce,
          code_challenge: generators.codeChallenge(verifier),
          code_challenge_method: "S256",
          prompt: "select_account",
        }),
      );
    }
    jar.delete(key);
    if (!state || !nonce || !verifier || !params.get("code")) return fail();
    const tokens = await client.callback(
      callback,
      Object.fromEntries(params),
      { state, nonce, code_verifier: verifier },
    );
    const claims = tokens.claims();
    const email = z.string().email().max(254).toLowerCase().parse(claims.email);
    if (claims.email_verified !== true || !claims.sub) return fail();
    if (business) {
      const result = await beginBusinessGoogle(
        email,
        claims.sub,
        typeof claims.hd === "string" ? claims.hd : undefined,
      );
      if (!result) return fail();
      if (result.kind === "login") {
        jar.set("agenda-owner", result.token, {
          ...cookieOptions,
          maxAge: ownerMaxAge,
        });
        return NextResponse.redirect(home);
      }
      jar.set(googleTicketKey, result.token, { ...cookieOptions, maxAge: 600 });
      const target = new URL(
        home + (result.kind === "link" ? "/acceso" : "/registro"),
      );
      target.searchParams.set("google", "1");
      if (savedSlug && result.kind === "signup")
        target.searchParams.set("slug", savedSlug);
      return NextResponse.redirect(target);
    }
    const user = await prisma.customer.findUnique({
      where: { googleId: claims.sub },
    });
    if (user) {
      if (user.email !== email) return fail();
      await setSession(await beginSession(prisma, user.id));
      return NextResponse.redirect(home);
    }
    const existing = await prisma.customer.findUnique({
      where: { email },
      select: { id: true },
    });
    if (
      !(await sendCustomerCode(
        email,
        existing ? "link" : "google",
        locale,
        claims.sub,
      ))
    )
      return fail();
    return NextResponse.redirect(home + "?tab=verify&msg=sent");
  } catch {
    return fail();
  }
}
