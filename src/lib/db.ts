import crypto from "crypto";
import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const POSTGRES_INIT_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fullname" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'PATIENT',
    "tokenVersion" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email")`,
  `CREATE INDEX IF NOT EXISTS "User_role_idx" ON "User"("role")`,

  `CREATE TABLE IF NOT EXISTS "Doctor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fullname" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,
    "availableDays" TEXT NOT NULL,
    "bio" TEXT,
    "passwordHash" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "tokenVersion" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Doctor_email_key" ON "Doctor"("email")`,
  `CREATE INDEX IF NOT EXISTS "Doctor_isActive_specialty_idx" ON "Doctor"("isActive", "specialty")`,

  `CREATE TABLE IF NOT EXISTS "Appointment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingCode" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "patientName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "nic" TEXT NOT NULL,
    "appointmentDate" TEXT NOT NULL,
    "appointmentTime" TEXT NOT NULL,
    "visitType" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_CONFIRMATION',
    "slotLockKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Appointment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Appointment_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Appointment_bookingCode_key" ON "Appointment"("bookingCode")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Appointment_slotLockKey_key" ON "Appointment"("slotLockKey")`,
  `CREATE INDEX IF NOT EXISTS "Appointment_userId_appointmentDate_idx" ON "Appointment"("userId", "appointmentDate")`,
  `CREATE INDEX IF NOT EXISTS "Appointment_doctorId_appointmentDate_idx" ON "Appointment"("doctorId", "appointmentDate")`,
  `CREATE INDEX IF NOT EXISTS "Appointment_nic_idx" ON "Appointment"("nic")`,
  `CREATE INDEX IF NOT EXISTS "Appointment_status_idx" ON "Appointment"("status")`,

  `CREATE TABLE IF NOT EXISTS "ContactMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "fullname" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ContactMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS "ContactMessage_isRead_createdAt_idx" ON "ContactMessage"("isRead", "createdAt")`,
  `CREATE INDEX IF NOT EXISTS "ContactMessage_userId_idx" ON "ContactMessage"("userId")`,

  `CREATE TABLE IF NOT EXISTS "AssistantLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "sessionToken" TEXT NOT NULL,
    "userMessage" TEXT NOT NULL,
    "botReply" TEXT NOT NULL,
    "urgency" TEXT NOT NULL DEFAULT 'ROUTINE',
    "recommendedSpecialty" TEXT,
    "engine" TEXT NOT NULL DEFAULT 'clinical-rules',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AssistantLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS "AssistantLog_userId_idx" ON "AssistantLog"("userId")`,
  `CREATE INDEX IF NOT EXISTS "AssistantLog_urgency_createdAt_idx" ON "AssistantLog"("urgency", "createdAt")`,

  `CREATE TABLE IF NOT EXISTS "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorId" TEXT,
    "actorRole" TEXT NOT NULL,
    "actorEmail" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT,
    "targetId" TEXT,
    "ipAddress" TEXT,
    "metadata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt")`,
  `CREATE INDEX IF NOT EXISTS "AuditLog_actorId_idx" ON "AuditLog"("actorId")`,
];

const INITIAL_DOCTORS = [
  {
    id: "doc_aisha_perera",
    fullname: "Dr. Aisha Perera",
    email: "aisha.perera@medibridgeai.local",
    phone: "+94771000001",
    specialty: "General Physician",
    availableDays: "Mon, Wed, Fri",
    bio: "Primary care, preventive health checks, acute fevers, and chronic care follow-ups.",
  },
  {
    id: "doc_rajan_kumar",
    fullname: "Dr. Rajan Kumar",
    email: "rajan.kumar@medibridgeai.local",
    phone: "+94771000002",
    specialty: "Cardiologist",
    availableDays: "Tue, Thu",
    bio: "Hypertension management, cardiac risk assessments, ECG review, and heart health consultations.",
  },
  {
    id: "doc_sameera_dias",
    fullname: "Dr. Sameera Dias",
    email: "sameera.dias@medibridgeai.local",
    phone: "+94771000003",
    specialty: "Dermatologist",
    availableDays: "Mon, Sat",
    bio: "Clinical dermatology, eczema, skin allergies, acne management, and rashes.",
  },
  {
    id: "doc_nimal_fernando",
    fullname: "Dr. Nimal Fernando",
    email: "nimal.fernando@medibridgeai.local",
    phone: "+94771000004",
    specialty: "Pediatrician",
    availableDays: "Wed, Fri, Sun",
    bio: "Child wellness exams, pediatric fevers, growth tracking, and family care guidance.",
  },
];

export function resolvePostgresUrl(): string {
  const priorityKeys = [
    "DATABASE_URL",
    "POSTGRES_PRISMA_URL",
    "POSTGRES_URL",
    "POSTGRES_URL_NON_POOLING",
    "DATABASE_URL_UNPOOLED",
  ];

  for (const key of priorityKeys) {
    const val = process.env[key]?.trim();
    if (val && /^postgres(ql)?:\/\//i.test(val)) {
      return val;
    }
  }

  // Also support Vercel Marketplace integrations configured with a custom prefix
  // (e.g. STORAGE_DATABASE_URL, NEON_POSTGRES_URL, MEDIBRIDGE_DATABASE_URL)
  for (const [key, raw] of Object.entries(process.env)) {
    if (
      /(?:^|_)(?:DATABASE_URL|POSTGRES_URL|POSTGRES_PRISMA_URL|POSTGRES_URL_NON_POOLING|DATABASE_URL_UNPOOLED)$/i.test(
        key
      )
    ) {
      const val = raw?.trim();
      if (val && /^postgres(ql)?:\/\//i.test(val)) {
        return val;
      }
    }
  }

  return "";
}

const globalForPrisma = globalThis as unknown as {
  pgPool?: Pool;
  prisma?: ReturnType<typeof createExtendedPrismaClient>;
  dbInitPromise?: Promise<void>;
};

function getPool(): Pool {
  if (globalForPrisma.pgPool) {
    return globalForPrisma.pgPool;
  }

  const connectionString = resolvePostgresUrl();
  if (!connectionString) {
    throw new Error(
      "PostgreSQL connection URL is not configured. Connect Neon Postgres in Vercel Storage or set DATABASE_URL."
    );
  }

  const isLocal =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");

  const pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 15_000,
    connectionTimeoutMillis: 10_000,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });

  globalForPrisma.pgPool = pool;
  return pool;
}

async function initializePostgresSchema(pool: Pool): Promise<void> {
  for (const stmt of POSTGRES_INIT_STATEMENTS) {
    await pool.query(stmt);
  }

  const { rows } = await pool.query<{ total: string }>(
    `SELECT COUNT(*)::text AS total FROM "Doctor"`
  );
  const total = Number(rows[0]?.total ?? 0);

  if (total === 0) {
    const seedPassword =
      process.env.SEED_DOCTOR_PASSWORD?.trim() ||
      `MB!${crypto.randomBytes(12).toString("base64url")}9`;
    const passwordHash = await bcrypt.hash(seedPassword, 12);

    for (const doc of INITIAL_DOCTORS) {
      await pool.query(
        `INSERT INTO "Doctor" ("id","fullname","email","phone","specialty","availableDays","bio","passwordHash","isActive","tokenVersion","createdAt","updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true,0,NOW(),NOW())
         ON CONFLICT ("email") DO NOTHING`,
        [
          doc.id,
          doc.fullname,
          doc.email,
          doc.phone,
          doc.specialty,
          doc.availableDays,
          doc.bio,
          passwordHash,
        ]
      );
    }
  }
}

function ensureDatabaseReady(pool: Pool): Promise<void> {
  if (!globalForPrisma.dbInitPromise) {
    globalForPrisma.dbInitPromise = initializePostgresSchema(pool).catch(
      (err) => {
        globalForPrisma.dbInitPromise = undefined;
        throw err;
      }
    );
  }
  return globalForPrisma.dbInitPromise;
}

function createExtendedPrismaClient() {
  const pool = getPool();
  const adapter = new PrismaPg(pool);

  const base = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

  return base.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          await ensureDatabaseReady(pool);
          return query(args);
        },
      },
    },
  });
}

function getPrismaClient() {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createExtendedPrismaClient();
  }
  return globalForPrisma.prisma;
}

// Lazy proxy so importing `prisma` during Next.js build never opens a connection until a query runs
export const prisma = new Proxy(
  {} as ReturnType<typeof createExtendedPrismaClient>,
  {
    get(_target, prop, receiver) {
      const client = getPrismaClient();
      const value = Reflect.get(client, prop, receiver);
      return typeof value === "function" ? value.bind(client) : value;
    },
  }
);
