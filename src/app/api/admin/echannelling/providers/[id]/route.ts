import { z } from "zod";
import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { CHANNEL_SYNC_MODES, formatZodError } from "@/lib/validation";
import {
  encryptSecret,
  maskSecretHint,
  validateSafeExternalHttpsUrl,
} from "@/lib/crypto";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";

const patchProviderSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("toggle"),
    isEnabled: z.boolean(),
  }),
  z.object({
    action: z.literal("update"),
    hospitalName: z.string().trim().min(2).max(140).optional(),
    hospitalCode: z.string().trim().min(2).max(60).optional(),
    portalUrl: z.string().trim().min(8).max(300).optional(),
    apiEndpoint: z.string().trim().max(300).optional(),
    apiKey: z.string().trim().max(256).optional(),
    clearApiKey: z.boolean().optional(),
    syncMode: z.enum(CHANNEL_SYNC_MODES).optional(),
    channellingFeeLkr: z.coerce.number().int().min(0).max(100000).optional(),
  }),
  z.object({
    action: z.literal("sync"),
  }),
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const blocked = guardMutation(request, {
    namespace: "admin:echannelling:update",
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

  const parsed = patchProviderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const { id } = await context.params;
  const ip = getClientIp(request);

  try {
    const existing = await prisma.channelProvider.findUnique({
      where: { id },
      select: {
        id: true,
        providerCode: true,
        portalUrl: true,
        apiEndpoint: true,
        apiKeyHint: true,
      },
    });
    if (!existing) {
      return jsonError("eChannelling provider not found.", 404);
    }

    if (parsed.data.action === "toggle") {
      const updated = await prisma.channelProvider.update({
        where: { id },
        data: { isEnabled: parsed.data.isEnabled },
        select: { id: true, isEnabled: true },
      });

      await recordAuditLog({
        actorId: session.id,
        actorRole: "ADMIN",
        actorEmail: session.email,
        action: "ADMIN_TOGGLED_CHANNEL_PROVIDER",
        targetType: "ChannelProvider",
        targetId: id,
        ipAddress: ip,
        metadata: {
          providerCode: existing.providerCode,
          isEnabled: parsed.data.isEnabled,
        },
      });

      return jsonOk({ provider: updated });
    }

    if (parsed.data.action === "sync") {
      // Safe connectivity verification against SSRF-validated HTTPS target
      const targetUrl = existing.apiEndpoint || existing.portalUrl;
      const check = validateSafeExternalHttpsUrl(targetUrl);
      if (!check.valid || !check.url) {
        return jsonError(check.reason ?? "Invalid target HTTPS URL.", 400);
      }

      let syncStatus = "CONNECTED";
      let detail = `Verified HTTPS reachability to ${new URL(check.url).hostname}.`;

      try {
        const probe = await fetch(check.url, {
          method: "HEAD",
          redirect: "manual",
          signal: AbortSignal.timeout(5000),
        });
        if (probe.status >= 500) {
          syncStatus = "SYNC_ERROR";
          detail = `Remote server returned HTTP ${probe.status}.`;
        } else {
          detail = `Connected cleanly (HTTP ${probe.status}) to ${new URL(check.url).hostname}.`;
        }
      } catch {
        syncStatus = "READY";
        detail = `Portal link ready (${new URL(check.url).hostname}); direct HEAD probe timed out or blocked by WAF.`;
      }

      const synced = await prisma.channelProvider.update({
        where: { id },
        data: {
          lastSyncedAt: new Date(),
          lastSyncStatus: syncStatus,
        },
        select: { id: true, lastSyncedAt: true, lastSyncStatus: true },
      });

      await recordAuditLog({
        actorId: session.id,
        actorRole: "ADMIN",
        actorEmail: session.email,
        action: "ADMIN_SYNCED_CHANNEL_PROVIDER",
        targetType: "ChannelProvider",
        targetId: id,
        ipAddress: ip,
        metadata: { providerCode: existing.providerCode, syncStatus },
      });

      return jsonOk({ provider: synced, message: detail });
    }

    // Update configuration
    const updateData: Record<string, unknown> = {};
    if (parsed.data.hospitalName !== undefined) {
      updateData.hospitalName = parsed.data.hospitalName;
    }
    if (parsed.data.hospitalCode !== undefined) {
      updateData.hospitalCode = parsed.data.hospitalCode;
    }
    if (parsed.data.syncMode !== undefined) {
      updateData.syncMode = parsed.data.syncMode;
    }
    if (parsed.data.channellingFeeLkr !== undefined) {
      updateData.channellingFeeLkr = parsed.data.channellingFeeLkr;
    }
    if (parsed.data.portalUrl !== undefined) {
      const check = validateSafeExternalHttpsUrl(parsed.data.portalUrl);
      if (!check.valid || !check.url) {
        return jsonError(check.reason ?? "Invalid portal HTTPS URL.", 400);
      }
      updateData.portalUrl = check.url;
    }
    if (parsed.data.apiEndpoint !== undefined) {
      if (parsed.data.apiEndpoint === "") {
        updateData.apiEndpoint = null;
      } else {
        const check = validateSafeExternalHttpsUrl(parsed.data.apiEndpoint);
        if (!check.valid || !check.url) {
          return jsonError(
            `API Endpoint: ${check.reason ?? "Invalid HTTPS URL."}`,
            400
          );
        }
        updateData.apiEndpoint = check.url;
      }
    }
    if (parsed.data.clearApiKey) {
      updateData.apiKeyEncrypted = null;
      updateData.apiKeyHint = null;
    } else if (parsed.data.apiKey && parsed.data.apiKey.trim().length > 0) {
      updateData.apiKeyEncrypted = encryptSecret(parsed.data.apiKey.trim());
      updateData.apiKeyHint = maskSecretHint(parsed.data.apiKey.trim());
    }

    const updated = await prisma.channelProvider.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        hospitalName: true,
        hospitalCode: true,
        portalUrl: true,
        apiEndpoint: true,
        apiKeyHint: true,
        syncMode: true,
        channellingFeeLkr: true,
        isEnabled: true,
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorRole: "ADMIN",
      actorEmail: session.email,
      action: "ADMIN_UPDATED_CHANNEL_PROVIDER",
      targetType: "ChannelProvider",
      targetId: id,
      ipAddress: ip,
      metadata: {
        providerCode: existing.providerCode,
        rotatedApiKey: Boolean(parsed.data.apiKey),
      },
    });

    return jsonOk({ provider: updated });
  } catch (err) {
    console.error("[PATCH /api/admin/echannelling/providers/[id]]", err);
    return jsonError("Could not update eChannelling provider.", 500);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const blocked = guardMutation(request, {
    namespace: "admin:echannelling:delete",
    limit: 20,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) return blocked;

  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("Administrator authentication required.", 403);
  }

  const { id } = await context.params;
  try {
    const deleted = await prisma.channelProvider.delete({
      where: { id },
      select: { id: true, providerCode: true },
    });

    await recordAuditLog({
      actorId: session.id,
      actorRole: "ADMIN",
      actorEmail: session.email,
      action: "ADMIN_DELETED_CHANNEL_PROVIDER",
      targetType: "ChannelProvider",
      targetId: deleted.id,
      ipAddress: getClientIp(request),
      metadata: { providerCode: deleted.providerCode },
    });

    return jsonOk({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/admin/echannelling/providers/[id]]", err);
    return jsonError("Could not remove eChannelling provider.", 500);
  }
}
