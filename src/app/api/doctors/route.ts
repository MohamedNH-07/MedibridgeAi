import { prisma } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/http";

export async function GET() {
  try {
    const doctors = await prisma.doctor.findMany({
      where: { isActive: true },
      orderBy: { fullname: "asc" },
      select: {
        id: true,
        fullname: true,
        specialty: true,
        availableDays: true,
        bio: true,
      },
    });
    return jsonOk({ doctors });
  } catch (err) {
    console.error("[GET /api/doctors]", err);
    return jsonError("Could not load doctors directory.", 500);
  }
}
