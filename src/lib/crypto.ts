import crypto from "crypto";

function deriveEncryptionKey(): Buffer {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to encrypt integration secrets.");
  }
  return crypto
    .createHash("sha256")
    .update(`medibridge-echannelling-aes256:${secret}`)
    .digest();
}

/**
 * Encrypts sensitive partner API keys at rest using AES-256-GCM.
 * Format: v1:<iv_b64>:<authTag_b64>:<ciphertext_b64>
 */
export function encryptSecret(plaintext: string): string {
  const key = deriveEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptSecret(payload: string): string | null {
  try {
    const parts = payload.split(":");
    if (parts.length !== 4 || parts[0] !== "v1") return null;
    const iv = Buffer.from(parts[1], "base64");
    const tag = Buffer.from(parts[2], "base64");
    const ciphertext = Buffer.from(parts[3], "base64");
    const key = deriveEncryptionKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
}

export function maskSecretHint(plaintext: string): string {
  const clean = plaintext.trim();
  if (clean.length <= 4) return "••••";
  return `••••${clean.slice(-4)}`;
}

const PRIVATE_HOST_PATTERNS: RegExp[] = [
  /^localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /^127\./,
  /^10\./,
  /^0\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^\[?::1\]?$/i,
  /^\[?fe80:/i,
  /^\[?fc/i,
  /^\[?fd/i,
];

/**
 * Validates external partner / eChannelling URLs against open-protocol and SSRF attacks.
 * Only permits public HTTPS URLs (blocks http, javascript:, file:, localhost, private IPs, metadata IPs).
 */
export function validateSafeExternalHttpsUrl(raw: string): {
  valid: boolean;
  url?: string;
  reason?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, reason: "URL is required." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: "Enter a valid HTTPS URL." };
  }

  if (parsed.protocol !== "https:") {
    return { valid: false, reason: "External integration URLs must use HTTPS." };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: "URLs must not embed credentials." };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname.includes(".") || PRIVATE_HOST_PATTERNS.some((re) => re.test(hostname))) {
    return {
      valid: false,
      reason: "Private, loopback, or internal hostnames are not allowed.",
    };
  }

  return { valid: true, url: parsed.toString() };
}
