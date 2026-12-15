import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { createAppointmentSchema, formatZodError } from "@/lib/validation";
import { generateBookingCode, getClientIp } from "@/lib/security";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const session = await getSessionUser();
  if (!session || (session.role !== "PATIENT" && session.role !== "ADMIN")) {
    return jsonError("Authentication required.", 401);
  }

  try {
    const appointments = await prisma.appointment.findMany({
      where: { userId: session.id },
      orderBy: [
        { appointmentDate: "desc" },
        { appointmentTime: "desc" },
        { createdAt: "desc" },
      ],
      include: {
        doctor: {
          select: {
            id: true,
            fullname: true,
            specialty: true,
            availableDays: true,
          },
        },
      },
    });

    return jsonOk({ appointments });
  } catch (err) {
    console.error("[GET /api/appointments]", err);
    return jsonError("Could not load appointments.", 500);
  }
}

export async function POST(request: Request) {
  const blocked = guardMutation(request, {
    namespace: "patient:book",
    limit: 15,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) return blocked;

  const session = await getSessionUser();
  if (!session || (session.role !== "PATIENT" && session.role !== "ADMIN")) {
    return jsonError("Please sign in as a patient to book an appointment.", 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request payload.", 400);
  }

  const parsed = createAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const data = parsed.data;
  const ip = getClientIp(request);

  try {
    const doctor = await prisma.doctor.findFirst({
      where: { id: data.doctorId, isActive: true },
      select: { id: true, fullname: true, specialty: true },
    });

    if (!doctor) {
      return jsonError("Selected doctor is not currently available.", 404);
    }

    const slotLockKey = `${doctor.id}:${data.appointmentDate}:${data.appointmentTime}`;

    // Atomic slot reservation enforced by unique constraint on slotLockKey
    const created = await prisma.appointment.create({
      data: {
        bookingCode: generateBookingCode(),
        userId: session.id,
        doctorId: doctor.id,
        patientName: data.patientName,
        email: data.email,
        phone: data.phone,
        nic: data.nic,
        appointmentDate: data.appointmentDate,
        appointmentTime: data.appointmentTime,
        visitType: data.visitType,
        reason: data.reason,
        status: "PENDING_CONFIRMATION",
        slotLockKey,
      },
      include: {
        doctor: {
          select: {
            id: true,
            fullname: true,
            specialty: true,
            availableDays: true,
          },
        },
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorRole: session.role,
      actorEmail: session.email,
      action: "APPOINTMENT_CREATED",
      targetType: "Appointment",
      targetId: created.id,
      ipAddress: ip,
      metadata: {
        bookingCode: created.bookingCode,
        doctorId: doctor.id,
        date: data.appointmentDate,
        time: data.appointmentTime,
      },
    });

    return jsonOk({ appointment: created }, 201);
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "P2002") {
      return jsonError(
        "That doctor already has an appointment reserved for this date and time slot. Please choose another time.",
        409
      );
    }
    console.error("[POST /api/appointments]", err);
    return jsonError("Appointment could not be saved. Please try again.", 500);
  }
}
