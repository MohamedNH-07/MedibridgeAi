import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";

export type SessionRole = "PATIENT" | "DOCTOR" | "ADMIN";

export interface SessionUser {
  id: string;
  role: SessionRole;
  email: string;
  fullname: string;
  phone: string;
  specialty?: string;
  availableDays?: string;
}

interface SessionJwtPayload {
  sub: string;
  role: SessionRole;
  tv: number;
}

export const SESSION_COOKIE_NAME = "medibridge_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 12; // 12 hours

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error(
      "SESSION_SECRET environment variable must be set to at least 32 characters."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: {
  id: string;
  role: SessionRole;
  tokenVersion: number;
}): Promise<string> {
  return new SignJWT({
    role: payload.role,
    tv: payload.tokenVersion,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(payload.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .setIssuer("medibridge-ai")
    .setAudience("medibridge-ai-web")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionJwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
      issuer: "medibridge-ai",
      audience: "medibridge-ai-web",
    });

    if (
      typeof payload.sub !== "string" ||
      (payload.role !== "PATIENT" &&
        payload.role !== "DOCTOR" &&
        payload.role !== "ADMIN") ||
      typeof payload.tv !== "number"
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      role: payload.role,
      tv: payload.tv,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: {
  id: string;
  role: SessionRole;
  tokenVersion: number;
}): Promise<void> {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Resolves the live authenticated user from the signed HTTP-only session cookie
 * AND verifies the tokenVersion against the database so password resets or
 * account deactivation immediately revoke existing sessions.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;

  const claims = await verifySessionToken(raw);
  if (!claims) return null;

  if (claims.role === "DOCTOR") {
    const doctor = await prisma.doctor.findUnique({
      where: { id: claims.sub },
      select: {
        id: true,
        fullname: true,
        email: true,
        phone: true,
        specialty: true,
        availableDays: true,
        isActive: true,
        tokenVersion: true,
      },
    });

    if (!doctor || !doctor.isActive || doctor.tokenVersion !== claims.tv) {
      return null;
    }

    return {
      id: doctor.id,
      role: "DOCTOR",
      fullname: doctor.fullname,
      email: doctor.email,
      phone: doctor.phone,
      specialty: doctor.specialty,
      availableDays: doctor.availableDays,
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: claims.sub },
    select: {
      id: true,
      fullname: true,
      email: true,
      phone: true,
      role: true,
      tokenVersion: true,
    },
  });

  if (!user || user.tokenVersion !== claims.tv) {
    return null;
  }

  const expectedRole: SessionRole = user.role === "ADMIN" ? "ADMIN" : "PATIENT";
  if (expectedRole !== claims.role) {
    return null;
  }

  return {
    id: user.id,
    role: expectedRole,
    fullname: user.fullname,
    email: user.email,
    phone: user.phone,
  };
}

export async function adminExists(): Promise<boolean> {
  const count = await prisma.user.count({ where: { role: "ADMIN" } });
  return count > 0;
}
