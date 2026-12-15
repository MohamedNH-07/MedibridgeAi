import { prisma } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/session";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "DOCTOR") {
    return jsonError("Doctor authentication required.", 401);
  }

  try {
    const appointments = await prisma.appointment.findMany({
      where: { doctorId: session.id },
      orderBy: [{ appointmentDate: "desc" }, { appointmentTime: "desc" }],
      select: {
        id: true,
        bookingCode: true,
        patientName: true,
        email: true,
        phone: true,
        nic: true,
        appointmentDate: true,
        appointmentTime: true,
        visitType: true,
        reason: true,
        status: true,
        createdAt: true,
      },
    });

    return jsonOk({ appointments });
  } catch (err) {
    console.error("[GET /api/doctor/appointments]", err);
    return jsonError("Could not load assigned appointments.", 500);
  }
}
