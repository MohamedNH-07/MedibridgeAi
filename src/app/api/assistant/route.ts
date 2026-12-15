import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { assistantPromptSchema, formatZodError } from "@/lib/validation";
import { getSessionUser } from "@/lib/session";
import { runMedicalTriage } from "@/lib/triage";
import { generateSessionToken } from "@/lib/security";

export async function POST(request: Request) {
  const blocked = guardMutation(request, {
    namespace: "public:assistant",
    limit: 25,
    windowMs: 10 * 60 * 1000,
  });
  if (blocked) return blocked;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request payload.", 400);
  }

  const parsed = assistantPromptSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const session = await getSessionUser();
  const userId =
    session && (session.role === "PATIENT" || session.role === "ADMIN")
      ? session.id
      : null;

  const sessionToken = parsed.data.sessionToken ?? generateSessionToken();

  try {
    // Security fix: the reply is ALWAYS computed server-side — never accepted from the client!
    const triage = await runMedicalTriage(parsed.data.message);

    await prisma.assistantLog.create({
      data: {
        userId,
        sessionToken,
        userMessage: parsed.data.message,
        botReply: triage.reply,
        urgency: triage.urgency,
        recommendedSpecialty: triage.recommendedSpecialty,
        engine: triage.engine,
      },
    });

    return jsonOk({
      ...triage,
      sessionToken,
    });
  } catch (err) {
    console.error("[POST /api/assistant]", err);
    return jsonError("Assistant could not process your request right now.", 500);
  }
}
