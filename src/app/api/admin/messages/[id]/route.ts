import { z } from "zod";
import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";

const bodySchema = z.object({
  isRead: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const blocked = guardMutation(request, {
    namespace: "admin:message:update",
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

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid message status.", 400);
  }

  const { id } = await context.params;

  try {
    const updated = await prisma.contactMessage.update({
      where: { id },
      data: { isRead: parsed.data.isRead },
      select: { id: true, isRead: true },
    });

    await recordAuditLog({
      actorId: session.id,
      actorRole: "ADMIN",
      actorEmail: session.email,
      action: "ADMIN_UPDATED_MESSAGE_READ",
      targetType: "ContactMessage",
      targetId: id,
      ipAddress: getClientIp(request),
      metadata: { isRead: parsed.data.isRead },
    });

    return jsonOk({ message: updated });
  } catch (err) {
    console.error("[PATCH /api/admin/messages/[id]]", err);
    return jsonError("Message status could not be updated.", 500);
  }
}
