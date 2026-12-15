import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 proxy (replaces middleware.ts).
 * Enforces basic request hygiene and cache-control headers on authenticated portals & APIs.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();

  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/doctor") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/book")
  ) {
    response.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, private"
    );
    response.headers.set("Pragma", "no-cache");
  }

  return response;
}

export const config = {
  matcher: [
    "/api/:path*",
    "/admin/:path*",
    "/doctor/:path*",
    "/dashboard/:path*",
    "/book/:path*",
  ],
};
