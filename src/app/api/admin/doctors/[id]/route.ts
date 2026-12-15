import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { hashPassword } from "@/lib/password";
import { updateDoctorSchema, formatZodError } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const blocked = guardMutation(request, {
    namespace: "admin:doctor:update",
    limit: 60,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) return blocked;

  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("Administrator authentication required.", 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request payload.", 400);
  }

  const parsed = updateDoctorSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const { id } = await context.params;
  const ip = getClientIp(request);

  try {
    const existing = await prisma.doctor.findUnique({
      where: { id },
      select: { id: true, email: true },
    });

    if (!existing) {
      return jsonError("Doctor account not found.", 404);
    }

    if (parsed.data.action === "status") {
      const updated = await prisma.doctor.update({
        where: { id },
        data: {
          isActive: parsed.data.isActive,
          // Revoke active doctor sessions immediately when deactivated
          ...(parsed.data.isActive ? {} : { tokenVersion: { increment: 1 } }),
        },
        select: { id: true, isActive: true },
      });

      await recordAuditLog({
        actorId: session.id,
        actorRole: "ADMIN",
        actorEmail: session.email,
        action: "ADMIN_UPDATED_DOCTOR_STATUS",
        targetType: "Doctor",
        targetId: id,
        ipAddress: ip,
        metadata: { isActive: parsed.data.isActive },
      });

      return jsonOk({ doctor: updated });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.doctor.update({
      where: { id },
      data: {
        passwordHash,
        // Increment tokenVersion to immediately revoke all existing doctor sessions
        tokenVersion: { increment: 1 },
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorRole: "ADMIN",
      actorEmail: session.email,
      action: "ADMIN_RESET_DOCTOR_PASSWORD",
      targetType: "Doctor",
      targetId: id,
      ipAddress: ip,
      metadata: { doctorEmail: existing.email },
    });

    return jsonOk({ ok: true, message: "Doctor password updated and old sessions revoked." });
  } catch (err) {
    console.error("[PATCH /api/admin/doctors/[id]]", err);
    return jsonError("Could not update doctor account.", 500);
  }
}
