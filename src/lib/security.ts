import crypto from "crypto";

/**
 * Verifies same-origin semantics on state-changing HTTP requests (CSRF protection).
 * Relies on Fetch Metadata (`Sec-Fetch-Site`) and `Origin` / `Referer` header comparison
 * against the request's Host / configured NEXT_PUBLIC_APP_URL.
 */
export function verifyOrigin(request: Request): {
  valid: boolean;
  reason?: string;
} {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return { valid: true };
  }

  const secFetchSite = request.headers.get("sec-fetch-site");
  if (
    secFetchSite &&
    secFetchSite !== "same-origin" &&
    secFetchSite !== "same-site" &&
    secFetchSite !== "none"
  ) {
    return { valid: false, reason: "Cross-site request blocked." };
  }

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  const allowedOrigins = new Set<string>();
  if (host) {
    allowedOrigins.add(`http://${host}`);
    allowedOrigins.add(`https://${host}`);
  }
  if (process.env.NEXT_PUBLIC_APP_URL) {
    try {
      allowedOrigins.add(new URL(process.env.NEXT_PUBLIC_APP_URL).origin);
    } catch {
      // Ignore malformed env value
    }
  }

  if (origin) {
    if (!allowedOrigins.has(origin)) {
      return { valid: false, reason: "Invalid request origin." };
    }
    return { valid: true };
  }

  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!allowedOrigins.has(refOrigin)) {
        return { valid: false, reason: "Invalid request referer." };
      }
      return { valid: true };
    } catch {
      return { valid: false, reason: "Malformed referer header." };
    }
  }

  // In production require either Origin or Referer on browser-style mutating requests
  if (process.env.NODE_ENV === "production") {
    return { valid: false, reason: "Missing origin header." };
  }

  return { valid: true };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

export function generateBookingCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const suffix = crypto.randomInt(1000, 10000);
  return `MB-${yy}${mm}${dd}-${suffix}`;
}

export function generateSessionToken(): string {
  return crypto.randomBytes(18).toString("base64url");
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const letters = parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  return letters || "MB";
}
