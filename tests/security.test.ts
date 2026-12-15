import { describe, it, expect, beforeEach } from "vitest";
import {
  nicSchema,
  phoneSchema,
  strongPasswordSchema,
  createAppointmentSchema,
} from "@/lib/validation";
import { verifyOrigin, generateBookingCode } from "@/lib/security";
import { checkRateLimit, resetRateLimitStore } from "@/lib/rate-limit";
import { evaluateClinicalRules } from "@/lib/triage";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  decryptSecret,
  encryptSecret,
  maskSecretHint,
  validateSafeExternalHttpsUrl,
} from "@/lib/crypto";

describe("Input & Identity Validation", () => {
  it("accepts valid 9-digit V/X and 12-digit Sri Lankan NIC formats", () => {
    expect(nicSchema.parse("981234567v")).toBe("981234567V");
    expect(nicSchema.parse("98123-4567 X")).toBe("981234567X");
    expect(nicSchema.parse("2001 1234 5678")).toBe("200112345678");
  });

  it("rejects malformed NIC values", () => {
    expect(nicSchema.safeParse("12345").success).toBe(false);
    expect(nicSchema.safeParse("981234567Z").success).toBe(false);
    expect(nicSchema.safeParse("1234567890123").success).toBe(false);
  });

  it("sanitizes and validates phone numbers", () => {
    expect(phoneSchema.parse("+94 77-123 4567")).toBe("+94771234567");
    expect(phoneSchema.safeParse("123").success).toBe(false);
  });

  it("enforces strong passwords and caps length at 72 chars", () => {
    expect(strongPasswordSchema.safeParse("weakpass").success).toBe(false);
    expect(strongPasswordSchema.safeParse("NoSymbol123").success).toBe(false);
    expect(strongPasswordSchema.safeParse("Str0ng!Pass").success).toBe(true);
    expect(
      strongPasswordSchema.safeParse("A1!a" + "x".repeat(75)).success
    ).toBe(false);
  });

  it("rejects past appointment dates", () => {
    const res = createAppointmentSchema.safeParse({
      doctorId: "doc_1",
      patientName: "Kasun Perera",
      email: "kasun@example.com",
      phone: "+94771234567",
      nic: "200112345678",
      appointmentDate: "2020-01-01",
      appointmentTime: "10:00",
      visitType: "CLINIC_VISIT",
      reason: "Routine health checkup",
    });
    expect(res.success).toBe(false);
  });
});

describe("CSRF Origin Verification", () => {
  it("allows safe GET requests without origin header", () => {
    const req = new Request("http://localhost:3000/api/doctors", {
      method: "GET",
    });
    expect(verifyOrigin(req).valid).toBe(true);
  });

  it("allows same-origin POST requests", () => {
    const req = new Request("http://localhost:3000/api/contact", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "sec-fetch-site": "same-origin",
      },
    });
    expect(verifyOrigin(req).valid).toBe(true);
  });

  it("blocks cross-origin POST requests", () => {
    const req = new Request("http://localhost:3000/api/contact", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://evil.example.com",
        "sec-fetch-site": "cross-site",
      },
    });
    expect(verifyOrigin(req).valid).toBe(false);
  });
});

describe("Rate Limiter", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("allows requests within quota and blocks once exceeded", () => {
    const key = "test:login:1.2.3.4";
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });
});

describe("Server-Side Clinical Triage Engine", () => {
  it("immediately flags chest pain and breathing issues as EMERGENCY", () => {
    const res = evaluateClinicalRules(
      "I am having severe chest pain and difficulty breathing"
    );
    expect(res.urgency).toBe("EMERGENCY");
    expect(res.reply).toContain("1990");
  });

  it("routes dermatology symptoms to Dermatologist", () => {
    const res = evaluateClinicalRules("I have a spreading skin rash and itching");
    expect(res.urgency).toBe("ROUTINE");
    expect(res.recommendedSpecialty).toBe("Dermatologist");
  });

  it("routes pediatric concerns to Pediatrician", () => {
    const res = evaluateClinicalRules("My child has a fever since last night");
    expect(res.urgency).toBe("URGENT");
    expect(res.recommendedSpecialty).toBe("Pediatrician");
  });
});

describe("Cryptography & Booking Codes", () => {
  it("hashes and verifies passwords safely including null-hash timing path", async () => {
    const hash = await hashPassword("MedBridge!2026");
    expect(await verifyPassword("MedBridge!2026", hash)).toBe(true);
    expect(await verifyPassword("Wrong!2026", hash)).toBe(false);
    expect(await verifyPassword("MedBridge!2026", null)).toBe(false);
  });

  it("generates properly formatted booking codes", () => {
    const code = generateBookingCode();
    expect(code).toMatch(/^MB-\d{6}-\d{4}$/);
  });

  it("encrypts and decrypts eChannelling partner API keys with AES-256-GCM", () => {
    process.env.SESSION_SECRET =
      "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    const encrypted = encryptSecret("ech_live_partner_secret_9842");
    expect(encrypted.startsWith("v1:")).toBe(true);
    expect(encrypted).not.toContain("ech_live_partner_secret_9842");
    expect(decryptSecret(encrypted)).toBe("ech_live_partner_secret_9842");
    expect(maskSecretHint("ech_live_partner_secret_9842")).toBe("••••9842");
  });

  it("enforces HTTPS and blocks SSRF private/loopback URLs for eChannelling", () => {
    expect(
      validateSafeExternalHttpsUrl("https://www.echannelling.com").valid
    ).toBe(true);
    expect(
      validateSafeExternalHttpsUrl("https://www.doc990.lk").valid
    ).toBe(true);
    expect(
      validateSafeExternalHttpsUrl("http://www.echannelling.com").valid
    ).toBe(false);
    expect(
      validateSafeExternalHttpsUrl("https://localhost:3000/hook").valid
    ).toBe(false);
    expect(
      validateSafeExternalHttpsUrl("https://169.254.169.254/latest/meta-data")
        .valid
    ).toBe(false);
    expect(
      validateSafeExternalHttpsUrl("https://192.168.1.10/api").valid
    ).toBe(false);
  });
});
