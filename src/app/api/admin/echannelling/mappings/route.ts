import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import {
  createChannelMappingSchema,
  formatZodError,
} from "@/lib/validation";
import { validateSafeExternalHttpsUrl } from "@/lib/crypto";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";

export async function POST(request: Request) {
  const blocked = guardMutation(request, {
    namespace: "admin:echannelling:mapping:create",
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

  const parsed = createChannelMappingSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  let safeBookingUrl: string | null = null;
  if (parsed.data.externalBookingUrl) {
    const check = validateSafeExternalHttpsUrl(parsed.data.externalBookingUrl);
    if (!check.valid || !check.url) {
      return jsonError(
        `Booking URL: ${check.reason ?? "Invalid HTTPS URL."}`,
        400
      );
    }
    safeBookingUrl = check.url;
  }

  try {
    const [doctor, provider] = await Promise.all([
      prisma.doctor.findUnique({
        where: { id: parsed.data.doctorId },
        select: { id: true, fullname: true },
      }),
      prisma.channelProvider.findUnique({
        where: { id: parsed.data.providerId },
        select: { id: true, name: true, portalUrl: true },
      }),
    ]);

    if (!doctor) return jsonError("Doctor not found.", 404);
    if (!provider) return jsonError("eChannelling provider not found.", 404);

    const mapping = await prisma.doctorChannelMapping.create({
      data: {
        doctorId: doctor.id,
        providerId: provider.id,
        externalDoctorCode: parsed.data.externalDoctorCode,
        hospitalBranch: parsed.data.hospitalBranch,
        consultationFeeLkr: parsed.data.consultationFeeLkr,
        sessionSchedule: parsed.data.sessionSchedule,
        externalBookingUrl: safeBookingUrl ?? provider.portalUrl,
      },
      include: {
        doctor: { select: { fullname: true, specialty: true } },
        provider: { select: { name: true, providerCode: true } },
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorRole: "ADMIN",
      actorEmail: session.email,
      action: "ADMIN_MAPPED_DOCTOR_ECHANNELLING",
      targetType: "DoctorChannelMapping",
      targetId: mapping.id,
      ipAddress: getClientIp(request),
      metadata: {
        doctor: doctor.fullname,
        provider: provider.name,
        hospitalBranch: mapping.hospitalBranch,
      },
    });

    return jsonOk({ mapping }, 201);
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "P2002") {
      return jsonError(
        "This doctor is already linked to that provider and hospital branch.",
        409
      );
    }
    console.error("[POST /api/admin/echannelling/mappings]", err);
    return jsonError("Could not link doctor to eChannelling.", 500);
  }
}
