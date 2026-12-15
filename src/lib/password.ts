import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;

// Precomputed valid bcrypt hash used to equalize response timing when a user is not found.
const DUMMY_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKxGhu6p6L7M6B4zC7T4j/q8G2kR9b7fF2m3a";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string | null | undefined
): Promise<boolean> {
  if (!hash) {
    // Perform dummy verification to reduce timing side-channel differences.
    await bcrypt.compare(password, DUMMY_HASH);
    return false;
  }
  return bcrypt.compare(password, hash);
}
