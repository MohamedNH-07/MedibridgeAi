import { prisma } from "@/lib/db";
import { guardMutation, jsonError, jsonOk } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { hashPassword } from "@/lib/password";
import { createDoctorSchema, formatZodError } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return jsonError("Administrator authentication required.", 403);
  }

  try {
    const doctors = await prisma.doctor.findMany({
      orderBy: [{ createdAt: "desc" }, { fullname: "asc" }],
      select: {
        id: true,
        fullname: true,
        email: true,
        phone: true,
        specialty: true,
        availableDays: true,
        bio: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: { appointments: true },
        },
      },
    });

    return jsonOk({ doctors });
  } catch (err) {
    console.error("[GET /api/admin/doctors]", err);
    return jsonError("Could not load doctors.", 500);
  }
}

export async function POST(request: Request) {
  const blocked = guardMutation(request, {
    namespace: "admin:doctor:create",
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

  const parsed = createDoctorSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  try {
    const existing = await prisma.doctor.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });

    if (existing) {
      return jsonError("A doctor account with that email already exists.", 409);
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const doctor = await prisma.doctor.create({
      data: {
        fullname: parsed.data.fullname,
        email: parsed.data.email,
        phone: parsed.data.phone,
        specialty: parsed.data.specialty,
        availableDays: parsed.data.availableDays,
        passwordHash,
      },
      select: {
        id: true,
        fullname: true,
        email: true,
        phone: true,
        specialty: true,
        availableDays: true,
        isActive: true,
        createdAt: true,
      },
    });

    await recordAuditLog({
      actorId: session.id,
      actorRole: "ADMIN",
      actorEmail: session.email,
      action: "ADMIN_CREATED_DOCTOR",
      targetType: "Doctor",
      targetId: doctor.id,
      ipAddress: getClientIp(request),
      metadata: { doctorEmail: doctor.email, specialty: doctor.specialty },
    });

    return jsonOk({ doctor }, 201);
  } catch (err) {
    console.error("[POST /api/admin/doctors]", err);
    return jsonError("Doctor account could not be created.", 500);
  }
}
