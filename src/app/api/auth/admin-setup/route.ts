import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { adminSetupSchema, formatZodError } from "@/lib/validation";
import { setSessionCookie } from "@/lib/session";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp, timingSafeStringEqual } from "@/lib/security";

export async function POST(request: Request) {
  const blocked = guardMutation(request, {
    namespace: "auth:admin-setup",
    limit: 5,
    windowMs: 30 * 60 * 1000,
  });
  if (blocked) return blocked;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request payload.", 400);
  }

  const parsed = adminSetupSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const { fullname, email, phone, password, setupToken } = parsed.data;
  const ip = getClientIp(request);

  // Optional production protection: if ADMIN_SETUP_TOKEN is configured, enforce constant-time match
  const requiredToken = process.env.ADMIN_SETUP_TOKEN?.trim();
  if (requiredToken) {
    if (!setupToken || !timingSafeStringEqual(setupToken, requiredToken)) {
      await recordAuditLog({
        actorRole: "GUEST",
        actorEmail: email,
        action: "ADMIN_SETUP_INVALID_TOKEN",
        ipAddress: ip,
      });
      return jsonError("Invalid administrator setup token.", 403);
    }
  }

  try {
    const passwordHash = await hashPassword(password);

    const result = await prisma.$transaction(async (tx) => {
      const existingAdmins = await tx.user.count({
        where: { role: "ADMIN" },
      });
      if (existingAdmins > 0) {
        return { error: "Administrator setup has already been completed.", status: 403 as const };
      }

      // Security fix: never silently overwrite an existing patient account during setup
      const existingEmail = await tx.user.findUnique({
        where: { email },
        select: { id: true },
      });
      if (existingEmail) {
        return {
          error: "That email is already registered to a patient account. Use a dedicated administrator email.",
          status: 409 as const,
        };
      }

      const admin = await tx.user.create({
        data: {
          fullname,
          email,
          phone,
          passwordHash,
          role: "ADMIN",
        },
        select: {
          id: true,
          fullname: true,
          email: true,
          phone: true,
          role: true,
          tokenVersion: true,
        },
      });

      return { admin };
    });

    if ("error" in result) {
      return jsonError(result.error ?? "Admin setup could not be completed.", result.status);
    }

    const { admin } = result;
    await setSessionCookie({
      id: admin.id,
      role: "ADMIN",
      tokenVersion: admin.tokenVersion,
    });

    await recordAuditLog({
      actorId: admin.id,
      actorRole: "ADMIN",
      actorEmail: admin.email,
      action: "ADMIN_INITIAL_SETUP",
      targetType: "User",
      targetId: admin.id,
      ipAddress: ip,
    });

    return jsonOk(
      {
        user: {
          id: admin.id,
          role: "ADMIN",
          fullname: admin.fullname,
          email: admin.email,
          phone: admin.phone,
        },
      },
      201
    );
  } catch (err) {
    console.error("[POST /api/auth/admin-setup]", err);
    return jsonError("Administrator account could not be created.", 500);
  }
}
