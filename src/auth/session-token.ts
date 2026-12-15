import { createHash, randomBytes } from "node:crypto";

export const SESSION_COOKIE = "session";
export const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000; // NFR-S3, ADR-0006

// 32 random bytes from a secure source; only the SHA-256 hash is stored (ADR-0006).
export function newSessionToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashSessionToken(token) };
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
