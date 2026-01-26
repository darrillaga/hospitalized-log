import { withAuth } from "next-auth/middleware";
import createIntlMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { routing } from "./i18n/routing";

// Create the internationalization middleware
const intlMiddleware = createIntlMiddleware(routing);

// Public paths that don't require authentication
const publicPaths = ["/login", "/unauthorized", "/api/auth", "/api/webhooks"];

// Check if path is public
function isPublicPath(pathname: string): boolean {
  return publicPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`) || pathname.includes(path)
  );
}

// Combined middleware that handles both i18n and auth
export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;

    // Skip i18n for API routes
    if (pathname.startsWith("/api")) {
      return NextResponse.next();
    }

    // Apply i18n middleware
    return intlMiddleware(req);
  },
  {
    callbacks: {
      authorized: ({ req, token }) => {
        const { pathname } = req.nextUrl;

        // Allow public paths
        if (isPublicPath(pathname)) {
          return true;
        }

        // Check for API routes (handled separately)
        if (pathname.startsWith("/api")) {
          return true;
        }

        // Require token for all other paths
        return !!token;
      },
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  // Match all paths except static files and _next
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
