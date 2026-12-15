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
    namespace: "doctor:status",
    limit: 60,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) return blocked;

  const session = await getSessionUser();
  if (!session || session.role !== "DOCTOR") {
    return jsonError("Doctor authentication required.", 401);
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
  if (!newStatus) {
    return jsonError("Choose a valid appointment status.", 400);
  }

  try {
    // Strictly enforce doctor ownership via doctorId
    const existing = await prisma.appointment.findFirst({
      where: { id, doctorId: session.id },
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
      return jsonError("Appointment was not assigned to this doctor.", 404);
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
      select: {
        id: true,
        bookingCode: true,
        status: true,
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorRole: "DOCTOR",
      actorEmail: session.email,
      action: "DOCTOR_UPDATED_APPOINTMENT_STATUS",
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
    console.error("[PATCH /api/doctor/appointments/[id]]", err);
    return jsonError("Could not update appointment status.", 500);
  }
}
