import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Create the internationalization middleware
const intlMiddleware = createIntlMiddleware(routing);

// Public paths that don't require authentication (without locale prefix)
const publicPatterns = ["/login", "/unauthorized", "/api/auth", "/api/webhooks"];

// Check if path is public
function isPublicPath(pathname: string): boolean {
  // Remove locale prefix for checking
  const pathWithoutLocale = pathname.replace(/^\/(es|en)/, "") || "/";

  return publicPatterns.some(
    (pattern) =>
      pathWithoutLocale === pattern ||
      pathWithoutLocale.startsWith(`${pattern}/`) ||
      pathname.startsWith("/api/auth") ||
      pathname.startsWith("/api/webhooks")
  );
}

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for static files and API routes (except auth check)
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // First, apply i18n middleware to handle locale routing
  const intlResponse = intlMiddleware(request);

  // Get the pathname after i18n redirect (if any)
  const finalPathname = intlResponse.headers.get("x-middleware-rewrite")
    ? new URL(intlResponse.headers.get("x-middleware-rewrite")!).pathname
    : pathname;

  // Check if this is a public path
  if (isPublicPath(finalPathname)) {
    return intlResponse;
  }

  // Check authentication
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  // If not authenticated, redirect to login with locale
  if (!token) {
    const locale = pathname.split("/")[1] || routing.defaultLocale;
    const validLocale = routing.locales.includes(locale as "es") ? locale : routing.defaultLocale;

    const loginUrl = new URL(`/${validLocale}/login`, request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);

    return NextResponse.redirect(loginUrl);
  }

  return intlResponse;
}

export const config = {
  // Match all paths except static files
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png|.*\\.jpg|.*\\.svg).*)"],
};
