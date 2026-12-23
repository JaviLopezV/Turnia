import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { hasLocale } from "next-intl";

const intlMiddleware = createMiddleware(routing);

function getLocaleFromPath(pathname: string) {
  const seg = pathname.split("/").filter(Boolean);
  const maybe = seg[0];
  return hasLocale(routing.locales, maybe) ? maybe : routing.defaultLocale;
}

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Deja pasar cosas que no quieres proteger
  // (API ya está fuera por matcher, pero esto evita sustos si cambias config)
  if (pathname.startsWith("/api")) return intlMiddleware(req);

  const locale = getLocaleFromPath(pathname);

  const isAuthRoute = pathname.startsWith(`/${locale}/auth`);
  if (isAuthRoute) {
    return intlMiddleware(req);
  }

  const isBO = pathname === `/${locale}/bo` || pathname.startsWith(`/${locale}/bo/`);
  const isAccount = pathname === `/${locale}/account` || pathname.startsWith(`/${locale}/account/`);

  // Solo protegemos estas zonas (ajusta si quieres más)
  const isProtected = isBO || isAccount;

  if (isProtected) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

    if (!token) {
      const url = req.nextUrl.clone();
      url.pathname = `/${locale}/login`;
      url.search = "";
      return NextResponse.redirect(url);
    }

    // BO solo ADMIN
    const role = token.role;
    const isAdmin = role === "ADMIN" || role === "SUPERADMIN";

    if (isBO && !isAdmin) {
      const url = req.nextUrl.clone();
      url.pathname = `/${locale}`;
      url.search = "";
      return NextResponse.redirect(url);
    }

    if (role === "ADMIN" && (pathname === `/${locale}/bo` || pathname === `/${locale}/bo/`)) {
      const url = req.nextUrl.clone();
      url.pathname = `/${locale}/bo/classes`;
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // Siempre aplicar i18n al final (o devolver redirects/rewrites de locale)
  return intlMiddleware(req);
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
