import { guardMutation, jsonOk } from "@/lib/http";
import { clearSessionCookie, getSessionUser } from "@/lib/session";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";

export async function POST(request: Request) {
  const blocked = guardMutation(request);
  if (blocked) return blocked;

  const current = await getSessionUser();
  await clearSessionCookie();

  if (current) {
    await recordAuditLog({
      actorId: current.id,
      actorRole: current.role,
      actorEmail: current.email,
      action: "LOGOUT",
      ipAddress: getClientIp(request),
    });
  }

  return jsonOk({ ok: true });
}
