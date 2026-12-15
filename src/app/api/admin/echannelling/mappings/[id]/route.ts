import { z } from "zod";
import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";

const patchMappingSchema = z.object({
  isActive: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const blocked = guardMutation(request, {
    namespace: "admin:echannelling:mapping:update",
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

  const parsed = patchMappingSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid mapping status.", 400);
  }

  const { id } = await context.params;
  try {
    const updated = await prisma.doctorChannelMapping.update({
      where: { id },
      data: { isActive: parsed.data.isActive },
      select: { id: true, isActive: true },
    });

    await recordAuditLog({
      actorId: session.id,
      actorRole: "ADMIN",
      actorEmail: session.email,
      action: "ADMIN_TOGGLED_DOCTOR_CHANNEL_MAPPING",
      targetType: "DoctorChannelMapping",
      targetId: id,
      ipAddress: getClientIp(request),
      metadata: { isActive: parsed.data.isActive },
    });

    return jsonOk({ mapping: updated });
  } catch (err) {
    console.error("[PATCH /api/admin/echannelling/mappings/[id]]", err);
    return jsonError("Could not update doctor channel mapping.", 500);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const blocked = guardMutation(request, {
    namespace: "admin:echannelling:mapping:delete",
    limit: 30,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) return blocked;

  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("Administrator authentication required.", 403);
  }

  const { id } = await context.params;
  try {
    await prisma.doctorChannelMapping.delete({ where: { id } });

    await recordAuditLog({
      actorId: session.id,
      actorRole: "ADMIN",
      actorEmail: session.email,
      action: "ADMIN_REMOVED_DOCTOR_CHANNEL_MAPPING",
      targetType: "DoctorChannelMapping",
      targetId: id,
      ipAddress: getClientIp(request),
    });

    return jsonOk({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/admin/echannelling/mappings/[id]]", err);
    return jsonError("Could not remove doctor channel mapping.", 500);
  }
}
