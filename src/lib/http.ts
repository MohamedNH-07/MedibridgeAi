import { NextResponse } from "next/server";
import { verifyOrigin } from "@/lib/security";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";

export function jsonError(
  message: string,
  status = 400,
  extraHeaders?: Record<string, string>
) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...extraHeaders,
      },
    }
  );
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export function guardMutation(
  request: Request,
  rateLimit?: { namespace: string; limit: number; windowMs: number; keySuffix?: string }
): NextResponse | null {
  const originCheck = verifyOrigin(request);
  if (!originCheck.valid) {
    return jsonError(originCheck.reason ?? "Cross-site request blocked.", 403);
  }

  if (rateLimit) {
    const ip = getClientIp(request);
    const suffix = rateLimit.keySuffix ? `:${rateLimit.keySuffix}` : "";
    const rl = checkRateLimit(
      `${rateLimit.namespace}:${ip}${suffix}`,
      rateLimit.limit,
      rateLimit.windowMs
    );
    if (!rl.allowed) {
      return jsonError(
        `Too many requests. Please wait ${rl.retryAfterSec} seconds and try again.`,
        429,
        { "Retry-After": String(rl.retryAfterSec) }
      );
    }
  }

  return null;
}

export function formatBookingDateTime(date: string, time: string): string {
  const iso = `${date}T${time}:00`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return `${date} ${time}`;
  }
  return parsed.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatTimestamp(value: Date | string): string {
  const parsed = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
