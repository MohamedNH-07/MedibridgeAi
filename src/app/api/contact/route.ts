import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { contactMessageSchema, formatZodError } from "@/lib/validation";
import { getSessionUser } from "@/lib/session";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";

export async function POST(request: Request) {
  const blocked = guardMutation(request, {
    namespace: "public:contact",
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) return blocked;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request payload.", 400);
  }

  const parsed = contactMessageSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const session = await getSessionUser();
  const userId =
    session && (session.role === "PATIENT" || session.role === "ADMIN")
      ? session.id
      : null;

  try {
    const saved = await prisma.contactMessage.create({
      data: {
        userId,
        fullname: parsed.data.fullname,
        email: parsed.data.email,
        message: parsed.data.message,
      },
      select: { id: true, createdAt: true },
    });

    await recordAuditLog({
      actorId: userId,
      actorRole: session?.role ?? "GUEST",
      actorEmail: parsed.data.email,
      action: "CONTACT_MESSAGE_SUBMITTED",
      targetType: "ContactMessage",
      targetId: saved.id,
      ipAddress: getClientIp(request),
    });

    return jsonOk(
      {
        id: saved.id,
        message: "Thank you. Your message has been received by our support team.",
      },
      201
    );
  } catch (err) {
    console.error("[POST /api/contact]", err);
    return jsonError("Could not send your message right now. Please try again.", 500);
  }
}
