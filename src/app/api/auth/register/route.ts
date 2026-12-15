import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { registerSchema, formatZodError } from "@/lib/validation";
import { setSessionCookie } from "@/lib/session";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";

export async function POST(request: Request) {
  const blocked = guardMutation(request, {
    namespace: "auth:register",
    limit: 8,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) return blocked;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request payload.", 400);
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const { fullname, email, phone, password } = parsed.data;
  const ip = getClientIp(request);

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return jsonError(
        "Unable to create account with that email. Try signing in instead.",
        409
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        fullname,
        email,
        phone,
        passwordHash,
        role: "PATIENT",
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

    await setSessionCookie({
      id: user.id,
      role: "PATIENT",
      tokenVersion: user.tokenVersion,
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: "PATIENT",
      actorEmail: user.email,
      action: "USER_REGISTERED",
      targetType: "User",
      targetId: user.id,
      ipAddress: ip,
    });

    return jsonOk(
      {
        user: {
          id: user.id,
          fullname: user.fullname,
          email: user.email,
          phone: user.phone,
          role: "PATIENT",
        },
      },
      201
    );
  } catch (err) {
    console.error("[POST /api/auth/register]", err);
    return jsonError("Registration could not be completed. Please try again.", 500);
  }
}
