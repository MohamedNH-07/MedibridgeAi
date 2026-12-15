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

  `CREATE TABLE IF NOT EXISTS "ChannelProvider" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "providerCode" TEXT NOT NULL,
    "hospitalName" TEXT NOT NULL,
    "hospitalCode" TEXT NOT NULL,
    "portalUrl" TEXT NOT NULL,
    "apiEndpoint" TEXT,
    "apiKeyEncrypted" TEXT,
    "apiKeyHint" TEXT,
    "syncMode" TEXT NOT NULL DEFAULT 'HYBRID',
    "channellingFeeLkr" INTEGER NOT NULL DEFAULT 450,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "lastSyncedAt" TIMESTAMP(3),
    "lastSyncStatus" TEXT DEFAULT 'READY',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ChannelProvider_providerCode_key" ON "ChannelProvider"("providerCode")`,
  `CREATE INDEX IF NOT EXISTS "ChannelProvider_isEnabled_idx" ON "ChannelProvider"("isEnabled")`,

  `CREATE TABLE IF NOT EXISTS "DoctorChannelMapping" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "doctorId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "externalDoctorCode" TEXT NOT NULL,
    "hospitalBranch" TEXT NOT NULL,
    "consultationFeeLkr" INTEGER NOT NULL DEFAULT 3500,
    "sessionSchedule" TEXT NOT NULL,
    "externalBookingUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DoctorChannelMapping_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DoctorChannelMapping_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ChannelProvider" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "DoctorChannelMapping_doctorId_providerId_hospitalBranch_key" ON "DoctorChannelMapping"("doctorId", "providerId", "hospitalBranch")`,
  `CREATE INDEX IF NOT EXISTS "DoctorChannelMapping_doctorId_isActive_idx" ON "DoctorChannelMapping"("doctorId", "isActive")`,
  `CREATE INDEX IF NOT EXISTS "DoctorChannelMapping_providerId_isActive_idx" ON "DoctorChannelMapping"("providerId", "isActive")`,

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
    "channelSource" TEXT NOT NULL DEFAULT 'DIRECT',
    "channelProviderId" TEXT,
    "hospitalBranch" TEXT,
    "externalChannelRef" TEXT,
    "channelSyncStatus" TEXT NOT NULL DEFAULT 'LOCAL_ONLY',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Appointment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Appointment_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Appointment_channelProviderId_fkey" FOREIGN KEY ("channelProviderId") REFERENCES "ChannelProvider" ("id") ON DELETE SET NULL ON UPDATE CASCADE
  )`,
  // Non-destructive column upgrades for existing production databases
  `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "channelSource" TEXT NOT NULL DEFAULT 'DIRECT'`,
  `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "channelProviderId" TEXT`,
  `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "hospitalBranch" TEXT`,
  `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "externalChannelRef" TEXT`,
  `ALTER TABLE "Appointment" ADD COLUMN IF NOT EXISTS "channelSyncStatus" TEXT NOT NULL DEFAULT 'LOCAL_ONLY'`,

  `CREATE UNIQUE INDEX IF NOT EXISTS "Appointment_bookingCode_key" ON "Appointment"("bookingCode")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Appointment_slotLockKey_key" ON "Appointment"("slotLockKey")`,
  `CREATE INDEX IF NOT EXISTS "Appointment_userId_appointmentDate_idx" ON "Appointment"("userId", "appointmentDate")`,
  `CREATE INDEX IF NOT EXISTS "Appointment_doctorId_appointmentDate_idx" ON "Appointment"("doctorId", "appointmentDate")`,
  `CREATE INDEX IF NOT EXISTS "Appointment_nic_idx" ON "Appointment"("nic")`,
  `CREATE INDEX IF NOT EXISTS "Appointment_status_idx" ON "Appointment"("status")`,
  `CREATE INDEX IF NOT EXISTS "Appointment_channelProviderId_idx" ON "Appointment"("channelProviderId")`,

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

const INITIAL_CHANNEL_PROVIDERS = [
  {
    id: "prov_echannelling_sl",
    name: "eChannelling PLC (Sri Lanka)",
    providerCode: "echannelling",
    hospitalName: "Asiri Central & Partner Hospitals",
    hospitalCode: "ECH-LK-COL01",
    portalUrl: "https://www.echannelling.com",
    syncMode: "HYBRID",
    channellingFeeLkr: 450,
  },
  {
    id: "prov_doc990_sl",
    name: "Doc990 (Dialog Health)",
    providerCode: "doc990",
    hospitalName: "Nawaloka & Lanka Hospitals Network",
    hospitalCode: "DOC990-COL02",
    portalUrl: "https://www.doc990.lk",
    syncMode: "HYBRID",
    channellingFeeLkr: 400,
  },
];

const INITIAL_CHANNEL_MAPPINGS = [
  {
    id: "map_aisha_ech",
    doctorId: "doc_aisha_perera",
    providerId: "prov_echannelling_sl",
    externalDoctorCode: "ECH-SLMC-2841",
    hospitalBranch: "Asiri Central Hospital, Colombo 10",
    consultationFeeLkr: 3000,
    sessionSchedule: "Mon, Wed, Fri • 04:00 PM",
    externalBookingUrl: "https://www.echannelling.com",
  },
  {
    id: "map_rajan_ech",
    doctorId: "doc_rajan_kumar",
    providerId: "prov_echannelling_sl",
    externalDoctorCode: "ECH-SLMC-4190",
    hospitalBranch: "Lanka Hospitals, Colombo 05",
    consultationFeeLkr: 4500,
    sessionSchedule: "Tue, Thu • 05:00 PM",
    externalBookingUrl: "https://www.echannelling.com",
  },
  {
    id: "map_sameera_doc990",
    doctorId: "doc_sameera_dias",
    providerId: "prov_doc990_sl",
    externalDoctorCode: "D990-SLMC-3318",
    hospitalBranch: "Nawaloka Hospital, Colombo 02",
    consultationFeeLkr: 3800,
    sessionSchedule: "Mon, Sat • 03:30 PM",
    externalBookingUrl: "https://www.doc990.lk",
  },
  {
    id: "map_nimal_ech",
    doctorId: "doc_nimal_fernando",
    providerId: "prov_echannelling_sl",
    externalDoctorCode: "ECH-SLMC-5024",
    hospitalBranch: "Ninewells Hospital, Colombo 05",
    consultationFeeLkr: 3500,
    sessionSchedule: "Wed, Fri, Sun • 09:30 AM",
    externalBookingUrl: "https://www.echannelling.com",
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

  const { rows: doctorCountRows } = await pool.query<{ total: string }>(
    `SELECT COUNT(*)::text AS total FROM "Doctor"`
  );
  if (Number(doctorCountRows[0]?.total ?? 0) === 0) {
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

  // Seed default Sri Lankan eChannelling networks if none exist yet
  const { rows: providerCountRows } = await pool.query<{ total: string }>(
    `SELECT COUNT(*)::text AS total FROM "ChannelProvider"`
  );
  if (Number(providerCountRows[0]?.total ?? 0) === 0) {
    for (const prov of INITIAL_CHANNEL_PROVIDERS) {
      await pool.query(
        `INSERT INTO "ChannelProvider" ("id","name","providerCode","hospitalName","hospitalCode","portalUrl","syncMode","channellingFeeLkr","isEnabled","lastSyncStatus","createdAt","updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true,'READY',NOW(),NOW())
         ON CONFLICT ("providerCode") DO NOTHING`,
        [
          prov.id,
          prov.name,
          prov.providerCode,
          prov.hospitalName,
          prov.hospitalCode,
          prov.portalUrl,
          prov.syncMode,
          prov.channellingFeeLkr,
        ]
      );
    }

    // Seed initial doctor-to-hospital eChannelling mappings for seeded doctors that exist
    for (const map of INITIAL_CHANNEL_MAPPINGS) {
      await pool.query(
        `INSERT INTO "DoctorChannelMapping" ("id","doctorId","providerId","externalDoctorCode","hospitalBranch","consultationFeeLkr","sessionSchedule","externalBookingUrl","isActive","createdAt","updatedAt")
         SELECT $1,$2,$3,$4,$5,$6,$7,$8,true,NOW(),NOW()
         WHERE EXISTS (SELECT 1 FROM "Doctor" WHERE "id" = $2)
           AND EXISTS (SELECT 1 FROM "ChannelProvider" WHERE "id" = $3)
         ON CONFLICT ("doctorId","providerId","hospitalBranch") DO NOTHING`,
        [
          map.id,
          map.doctorId,
          map.providerId,
          map.externalDoctorCode,
          map.hospitalBranch,
          map.consultationFeeLkr,
          map.sessionSchedule,
          map.externalBookingUrl,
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
