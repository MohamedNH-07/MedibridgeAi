import { z } from "zod";
import { prisma, resolvePostgresUrl } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { normalizeNic } from "@/lib/validation";

const trackSchema = z.object({
  bookingCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^MB-\d{6}-\d{4}$/, "Enter a valid booking code (e.g. MB-261215-4821)."),
  nic: z
    .string()
    .trim()
    .transform(normalizeNic)
    .refine((v) => /^([0-9]{9}[VX]|[0-9]{12})$/.test(v), {
      message: "Enter the NIC number used during booking.",
    }),
});

/**
 * Privacy-safe public booking tracker: requires BOTH exact Booking Code AND matching NIC
 * to prevent enumeration of patient records. Rate limited per IP.
 */
export async function POST(request: Request) {
  const blocked = guardMutation(request, {
    namespace: "public:track",
    limit: 15,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) return blocked;

  if (!resolvePostgresUrl()) {
    return jsonError("Database is not configured.", 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request payload.", 400);
  }

  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? "Check your booking code and NIC.",
      400
    );
  }

  try {
    const appointment = await prisma.appointment.findFirst({
      where: {
        bookingCode: parsed.data.bookingCode,
        nic: parsed.data.nic,
      },
      select: {
        bookingCode: true,
        patientName: true,
        appointmentDate: true,
        appointmentTime: true,
        visitType: true,
        status: true,
        channelSource: true,
        hospitalBranch: true,
        externalChannelRef: true,
        channelSyncStatus: true,
        createdAt: true,
        doctor: {
          select: {
            fullname: true,
            specialty: true,
            availableDays: true,
          },
        },
        channelProvider: {
          select: {
            name: true,
            portalUrl: true,
          },
        },
      },
    });

    if (!appointment) {
      return jsonError(
        "No matching appointment found. Check your booking code and NIC number.",
        404
      );
    }

    return jsonOk({ appointment });
  } catch (err) {
    console.error("[POST /api/appointments/track]", err);
    return jsonError("Could not look up booking right now.", 500);
  }
}
