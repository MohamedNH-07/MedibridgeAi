import { prisma } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { APPOINTMENT_STATUSES } from "@/lib/validation";

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("Administrator authentication required.", 403);
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const validStatus =
    status && (APPOINTMENT_STATUSES as readonly string[]).includes(status)
      ? status
      : undefined;

  try {
    const appointments = await prisma.appointment.findMany({
      where: validStatus ? { status: validStatus } : undefined,
      orderBy: [{ appointmentDate: "desc" }, { appointmentTime: "desc" }],
      include: {
        doctor: {
          select: { id: true, fullname: true, specialty: true },
        },
      },
    });

    return jsonOk({ appointments });
  } catch (err) {
    console.error("[GET /api/admin/appointments]", err);
    return jsonError("Could not load appointments.", 500);
  }
}
