import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import {
  updateAppointmentStatusSchema,
  formatZodError,
} from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const blocked = guardMutation(request, {
    namespace: "admin:appointment:status",
    limit: 120,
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

  const parsed = updateAppointmentStatusSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const { id } = await context.params;
  const newStatus = parsed.data.status;

  try {
    const existing = await prisma.appointment.findUnique({
      where: { id },
      select: {
        id: true,
        bookingCode: true,
        doctorId: true,
        appointmentDate: true,
        appointmentTime: true,
        status: true,
      },
    });

    if (!existing) {
      return jsonError("Appointment not found.", 404);
    }

    const slotLockKey =
      newStatus === "CANCELLED"
        ? null
        : `${existing.doctorId}:${existing.appointmentDate}:${existing.appointmentTime}`;

    const updated = await prisma.appointment.update({
      where: { id: existing.id },
      data: {
        status: newStatus,
        slotLockKey,
      },
      select: { id: true, bookingCode: true, status: true },
    });

    await recordAuditLog({
      actorId: session.id,
      actorRole: "ADMIN",
      actorEmail: session.email,
      action: "ADMIN_UPDATED_APPOINTMENT_STATUS",
      targetType: "Appointment",
      targetId: updated.id,
      ipAddress: getClientIp(request),
      metadata: {
        bookingCode: updated.bookingCode,
        from: existing.status,
        to: newStatus,
      },
    });

    return jsonOk({ appointment: updated });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "P2002") {
      return jsonError(
        "Another active booking already occupies this time slot.",
        409
      );
    }
    console.error("[PATCH /api/admin/appointments/[id]]", err);
    return jsonError("Could not update appointment status.", 500);
  }
}
