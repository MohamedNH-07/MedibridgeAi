import { prisma, resolvePostgresUrl } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/http";

export const CLINIC_TIME_SLOTS = [
  { time: "08:30", period: "Morning" },
  { time: "09:00", period: "Morning" },
  { time: "09:30", period: "Morning" },
  { time: "10:00", period: "Morning" },
  { time: "10:30", period: "Morning" },
  { time: "11:00", period: "Morning" },
  { time: "11:30", period: "Morning" },
  { time: "13:30", period: "Afternoon" },
  { time: "14:00", period: "Afternoon" },
  { time: "14:30", period: "Afternoon" },
  { time: "15:00", period: "Afternoon" },
  { time: "15:30", period: "Afternoon" },
  { time: "16:00", period: "Afternoon" },
  { time: "16:30", period: "Afternoon" },
  { time: "17:00", period: "Evening" },
  { time: "18:00", period: "Evening" },
  { time: "19:00", period: "Evening" },
] as const;

export async function GET(request: Request) {
  if (!resolvePostgresUrl()) {
    return jsonError("Database is not configured.", 503);
  }

  const { searchParams } = new URL(request.url);
  const doctorId = searchParams.get("doctorId")?.trim() ?? "";
  const date = searchParams.get("date")?.trim() ?? "";

  if (!doctorId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return jsonError("Provide valid doctorId and YYYY-MM-DD date.", 400);
  }

  try {
    const booked = await prisma.appointment.findMany({
      where: {
        doctorId,
        appointmentDate: date,
        status: { not: "CANCELLED" },
      },
      select: { appointmentTime: true },
    });

    const bookedSet = new Set(booked.map((b) => b.appointmentTime));
    const slots = CLINIC_TIME_SLOTS.map((s) => ({
      time: s.time,
      period: s.period,
      available: !bookedSet.has(s.time),
    }));

    return jsonOk({ doctorId, date, slots });
  } catch (err) {
    console.error("[GET /api/appointments/slots]", err);
    return jsonError("Could not load available time slots.", 500);
  }
}
