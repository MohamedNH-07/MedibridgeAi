import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { verifyPassword } from "@/lib/password";
import { loginSchema, formatZodError } from "@/lib/validation";
import { setSessionCookie, type SessionRole } from "@/lib/session";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const blocked = guardMutation(request, {
    namespace: "auth:login:ip",
    limit: 20,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) return blocked;

  let rawBody: Record<string, unknown>;
  try {
    rawBody = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError("Invalid request payload.", 400);
  }

  const portal =
    rawBody.portal === "doctor" || rawBody.portal === "admin"
      ? rawBody.portal
      : "patient";

  const parsed = loginSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const { email, password } = parsed.data;
  const ip = getClientIp(request);

  // Secondary rate limit per email+portal to prevent distributed credential stuffing
  const emailLimit = checkRateLimit(
    `auth:login:${portal}:${email}`,
    10,
    15 * 60 * 1000
  );
  if (!emailLimit.allowed) {
    return jsonError(
      `Too many sign-in attempts. Please wait ${emailLimit.retryAfterSec} seconds.`,
      429,
      { "Retry-After": String(emailLimit.retryAfterSec) }
    );
  }

  try {
    if (portal === "doctor") {
      const doctor = await prisma.doctor.findUnique({
        where: { email },
        select: {
          id: true,
          fullname: true,
          email: true,
          phone: true,
          specialty: true,
          availableDays: true,
          passwordHash: true,
          isActive: true,
          tokenVersion: true,
        },
      });

      const valid = await verifyPassword(password, doctor?.passwordHash);
      if (!doctor || !valid || !doctor.isActive) {
        await recordAuditLog({
          actorRole: "GUEST",
          actorEmail: email,
          action: "DOCTOR_LOGIN_FAILED",
          ipAddress: ip,
          metadata: { reason: !doctor ? "not_found" : !doctor.isActive ? "inactive" : "bad_password" },
        });
        return jsonError("Invalid email or password.", 401);
      }

      await setSessionCookie({
        id: doctor.id,
        role: "DOCTOR",
        tokenVersion: doctor.tokenVersion,
      });

      await recordAuditLog({
        actorId: doctor.id,
        actorRole: "DOCTOR",
        actorEmail: doctor.email,
        action: "DOCTOR_LOGIN_SUCCESS",
        targetType: "Doctor",
        targetId: doctor.id,
        ipAddress: ip,
      });

      return jsonOk({
        user: {
          id: doctor.id,
          role: "DOCTOR" as SessionRole,
          fullname: doctor.fullname,
          email: doctor.email,
          phone: doctor.phone,
          specialty: doctor.specialty,
          availableDays: doctor.availableDays,
        },
      });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        fullname: true,
        email: true,
        phone: true,
        role: true,
        passwordHash: true,
        tokenVersion: true,
      },
    });

    const valid = await verifyPassword(password, user?.passwordHash);
    if (!user || !valid) {
      await recordAuditLog({
        actorRole: "GUEST",
        actorEmail: email,
        action: portal === "admin" ? "ADMIN_LOGIN_FAILED" : "PATIENT_LOGIN_FAILED",
        ipAddress: ip,
      });
      return jsonError("Invalid email or password.", 401);
    }

    const resolvedRole: SessionRole = user.role === "ADMIN" ? "ADMIN" : "PATIENT";
    if (portal === "admin" && resolvedRole !== "ADMIN") {
      await recordAuditLog({
        actorId: user.id,
        actorRole: resolvedRole,
        actorEmail: user.email,
        action: "ADMIN_LOGIN_DENIED_ROLE",
        ipAddress: ip,
      });
      return jsonError("Invalid email or password.", 401);
    }

    await setSessionCookie({
      id: user.id,
      role: resolvedRole,
      tokenVersion: user.tokenVersion,
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: resolvedRole,
      actorEmail: user.email,
      action: resolvedRole === "ADMIN" ? "ADMIN_LOGIN_SUCCESS" : "PATIENT_LOGIN_SUCCESS",
      targetType: "User",
      targetId: user.id,
      ipAddress: ip,
    });

    return jsonOk({
      user: {
        id: user.id,
        role: resolvedRole,
        fullname: user.fullname,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (err) {
    console.error("[POST /api/auth/login]", err);
    return jsonError("Sign in failed. Please try again.", 500);
  }
}
