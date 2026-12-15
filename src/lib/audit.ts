import { prisma } from "@/lib/db";

interface AuditEvent {
  actorId?: string | null;
  actorRole: "PATIENT" | "DOCTOR" | "ADMIN" | "GUEST";
  actorEmail?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
}

export async function recordAuditLog(event: AuditEvent): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: event.actorId ?? null,
        actorRole: event.actorRole,
        actorEmail: event.actorEmail ?? null,
        action: event.action,
        targetType: event.targetType ?? null,
        targetId: event.targetId ?? null,
        ipAddress: event.ipAddress ?? null,
        metadata: event.metadata ? JSON.stringify(event.metadata) : null,
      },
    });
  } catch (err) {
    // Audit logging should never crash the user-facing request, but must be logged.
    console.error("[MediBridge AuditLog] Failed to persist event:", err);
  }
}
