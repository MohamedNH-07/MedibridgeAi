import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import {
  createChannelProviderSchema,
  formatZodError,
} from "@/lib/validation";
import {
  encryptSecret,
  maskSecretHint,
  validateSafeExternalHttpsUrl,
} from "@/lib/crypto";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("Administrator authentication required.", 403);
  }

  try {
    const providers = await prisma.channelProvider.findMany({
      orderBy: [{ isEnabled: "desc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        providerCode: true,
        hospitalName: true,
        hospitalCode: true,
        portalUrl: true,
        apiEndpoint: true,
        apiKeyHint: true,
        syncMode: true,
        channellingFeeLkr: true,
        isEnabled: true,
        lastSyncedAt: true,
        lastSyncStatus: true,
        createdAt: true,
        _count: {
          select: { doctorMappings: true, appointments: true },
        },
      },
    });

    return jsonOk({
      providers: providers.map((p) => ({
        ...p,
        hasApiKey: Boolean(p.apiKeyHint),
      })),
    });
  } catch (err) {
    console.error("[GET /api/admin/echannelling/providers]", err);
    return jsonError("Could not load eChannelling providers.", 500);
  }
}

export async function POST(request: Request) {
  const blocked = guardMutation(request, {
    namespace: "admin:echannelling:create",
    limit: 30,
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

  const parsed = createChannelProviderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const portalCheck = validateSafeExternalHttpsUrl(parsed.data.portalUrl);
  if (!portalCheck.valid || !portalCheck.url) {
    return jsonError(portalCheck.reason ?? "Invalid portal HTTPS URL.", 400);
  }

  let safeApiEndpoint: string | null = null;
  if (parsed.data.apiEndpoint) {
    const endpointCheck = validateSafeExternalHttpsUrl(parsed.data.apiEndpoint);
    if (!endpointCheck.valid || !endpointCheck.url) {
      return jsonError(
        `API Endpoint: ${endpointCheck.reason ?? "Invalid HTTPS URL."}`,
        400
      );
    }
    safeApiEndpoint = endpointCheck.url;
  }

  const rawKey = parsed.data.apiKey?.trim() || "";
  const apiKeyEncrypted = rawKey ? encryptSecret(rawKey) : null;
  const apiKeyHint = rawKey ? maskSecretHint(rawKey) : null;

  try {
    const created = await prisma.channelProvider.create({
      data: {
        name: parsed.data.name,
        providerCode: parsed.data.providerCode,
        hospitalName: parsed.data.hospitalName,
        hospitalCode: parsed.data.hospitalCode,
        portalUrl: portalCheck.url,
        apiEndpoint: safeApiEndpoint,
        apiKeyEncrypted,
        apiKeyHint,
        syncMode: parsed.data.syncMode,
        channellingFeeLkr: parsed.data.channellingFeeLkr,
        lastSyncStatus: "READY",
      },
      select: {
        id: true,
        name: true,
        providerCode: true,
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
      action: "ADMIN_CREATED_CHANNEL_PROVIDER",
      targetType: "ChannelProvider",
      targetId: created.id,
      ipAddress: getClientIp(request),
      metadata: {
        providerCode: created.providerCode,
        hospitalCode: created.hospitalCode,
      },
    });

    return jsonOk({ provider: created }, 201);
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "P2002") {
      return jsonError(
        "A channel provider with that code already exists.",
        409
      );
    }
    console.error("[POST /api/admin/echannelling/providers]", err);
    return jsonError("Could not create eChannelling provider.", 500);
  }
}
