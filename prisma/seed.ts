import "dotenv/config";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const url = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
const adapter = new PrismaLibSql({
  url,
  authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
});
const prisma = new PrismaClient({ adapter });

const SEED_DOCTORS = [
  {
    fullname: "Dr. Aisha Perera",
    email: "aisha.perera@medibridgeai.local",
    phone: "+94771000001",
    specialty: "General Physician",
    availableDays: "Mon, Wed, Fri",
    bio: "Primary care, preventive health checks, acute fevers, and chronic care follow-ups.",
  },
  {
    fullname: "Dr. Rajan Kumar",
    email: "rajan.kumar@medibridgeai.local",
    phone: "+94771000002",
    specialty: "Cardiologist",
    availableDays: "Tue, Thu",
    bio: "Hypertension management, cardiac risk assessments, ECG review, and heart health consultations.",
  },
  {
    fullname: "Dr. Sameera Dias",
    email: "sameera.dias@medibridgeai.local",
    phone: "+94771000003",
    specialty: "Dermatologist",
    availableDays: "Mon, Sat",
    bio: "Clinical dermatology, eczema, skin allergies, acne management, and rashes.",
  },
  {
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
    console.log(
      "[seed] Change doctor passwords via the Admin Panel before production use."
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
  });
