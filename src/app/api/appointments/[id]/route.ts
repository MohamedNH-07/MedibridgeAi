import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const blocked = guardMutation(request, {
    namespace: "patient:cancel",
    limit: 20,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) return blocked;

  const session = await getSessionUser();
  if (!session || (session.role !== "PATIENT" && session.role !== "ADMIN")) {
    return jsonError("Authentication required.", 401);
  }

  const { id } = await context.params;

  try {
    const existing = await prisma.appointment.findFirst({
      where: { id, userId: session.id },
      select: { id: true, status: true, bookingCode: true },
    });

    if (!existing) {
      return jsonError("Appointment not found.", 404);
    }

    if (existing.status === "COMPLETED") {
      return jsonError("Completed appointments cannot be cancelled.", 400);
    }

    if (existing.status === "CANCELLED") {
      return jsonOk({ appointment: existing });
    }

    const updated = await prisma.appointment.update({
      where: { id: existing.id },
      data: {
        status: "CANCELLED",
        // Releasing slotLockKey immediately frees the time slot for other patients
        slotLockKey: null,
      },
      select: {
        id: true,
        bookingCode: true,
        status: true,
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorRole: session.role,
      actorEmail: session.email,
      action: "APPOINTMENT_CANCELLED_BY_PATIENT",
      targetType: "Appointment",
      targetId: updated.id,
      ipAddress: getClientIp(request),
      metadata: { bookingCode: updated.bookingCode },
    });

    return jsonOk({ appointment: updated });
  } catch (err) {
    console.error("[PATCH /api/appointments/[id]]", err);
    return jsonError("Could not cancel appointment.", 500);
  }
}
