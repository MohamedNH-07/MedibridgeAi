import "dotenv/config";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString =
  process.env.DATABASE_URL?.trim() ||
  process.env.POSTGRES_PRISMA_URL?.trim() ||
  process.env.POSTGRES_URL?.trim();

if (!connectionString) {
  console.error("[seed] Missing DATABASE_URL / POSTGRES_URL.");
  process.exit(1);
}

const isLocal =
  connectionString.includes("localhost") ||
  connectionString.includes("127.0.0.1");

const pool = new Pool({
  connectionString,
  ssl: isLocal ? undefined : { rejectUnauthorized: false },
});
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const SEED_DOCTORS = [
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

async function main() {
  const existingCount = await prisma.doctor.count();
  if (existingCount > 0) {
    console.log(
      `[seed] ${existingCount} doctor record(s) already present. Skipping doctor seed.`
    );
    return;
  }

  const configuredPassword = process.env.SEED_DOCTOR_PASSWORD?.trim();
  const generatedPassword =
    configuredPassword || `MB!${crypto.randomBytes(9).toString("base64url")}9`;
  const passwordHash = await bcrypt.hash(generatedPassword, 12);

  for (const doc of SEED_DOCTORS) {
    await prisma.doctor.upsert({
      where: { email: doc.email },
      update: {},
      create: {
        ...doc,
        passwordHash,
      },
    });
  }

  console.log(`[seed] Seeded ${SEED_DOCTORS.length} verified doctors.`);
  if (!configuredPassword) {
    console.log(
      `[seed] Generated unique one-time local doctor password: ${generatedPassword}`
    );
  }
}

main()
  .catch((err) => {
    console.error("[seed] Failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
