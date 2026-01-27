import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Create the internationalization middleware
const intlMiddleware = createIntlMiddleware(routing);

// Public paths that don't require authentication (without locale prefix)
const publicPatterns = ["/login", "/unauthorized", "/api/auth", "/api/webhooks"];

// Old routes that should redirect to patient-scoped routes
const patientScopedRoutes = [
  "/dashboard",
  "/notes",
  "/rounds",
  "/medications",
  "/vitals",
  "/visitors",
  "/questions",
  "/timeline",
  "/chat",
  "/recap",
];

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

// Check if path is an old route that should redirect to patient-scoped
function isOldPatientRoute(pathname: string): string | null {
  const pathWithoutLocale = pathname.replace(/^\/(es|en)/, "") || "/";

  for (const route of patientScopedRoutes) {
    if (pathWithoutLocale === route || pathWithoutLocale.startsWith(`${route}/`)) {
      return pathWithoutLocale;
    }
  }

  // Also check for /patient route which should redirect to /patients
  if (pathWithoutLocale === "/patient" || pathWithoutLocale.startsWith("/patient/")) {
    return pathWithoutLocale;
  }

  return null;
}

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for static files and API routes (except auth check)
  if (pathname.startsWith("/_next") || pathname.startsWith("/api/") || pathname.includes(".")) {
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

  // Check if this is an old patient route that needs redirect
  const oldRoute = isOldPatientRoute(finalPathname);
  if (oldRoute) {
    const locale = pathname.split("/")[1] || routing.defaultLocale;
    const validLocale = routing.locales.includes(locale as "es") ? locale : routing.defaultLocale;

    // For old /patient route, redirect to /patients list
    if (oldRoute === "/patient" || oldRoute.startsWith("/patient/")) {
      const redirectUrl = new URL(`/${validLocale}/patients`, request.url);
      return NextResponse.redirect(redirectUrl);
    }

    // For other old routes, we need to get the user's primary patient
    // Since we can't easily do DB lookup in middleware, redirect to /patients
    // which will then redirect to the primary patient's dashboard
    const redirectUrl = new URL(`/${validLocale}/patients`, request.url);
    return NextResponse.redirect(redirectUrl);
  }

  return intlResponse;
}

export const config = {
  // Match all paths except static files
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png|.*\\.jpg|.*\\.svg).*)"],
};
