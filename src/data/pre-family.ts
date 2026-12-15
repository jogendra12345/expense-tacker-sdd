import { db } from "./db";
import { families, sessions, users } from "./schema";

// Data functions for flows before a family is known (ADR-0005). They never return another family's data.

export type NewAccount = {
  name: string;
  email: string;
  passwordHash: string;
  sessionTokenHash: string;
  sessionExpiresAt: Date;
};

export type CreateAccountResult = { ok: true; userId: string } | { ok: false; reason: "email_taken" };

// AUTH-001 / FAM-001 / BUD-001: the family (with its default budget), the account and its
// first session are created together or not at all.
export async function createAccountWithNewFamily(a: NewAccount): Promise<CreateAccountResult> {
  try {
    const userId = await db.transaction(async (tx) => {
      const [family] = await tx.insert(families).values({}).returning({ id: families.id });
      const [user] = await tx
        .insert(users)
        .values({ familyId: family.id, name: a.name, email: a.email, passwordHash: a.passwordHash })
        .returning({ id: users.id });
      await tx
        .insert(sessions)
        .values({ tokenHash: a.sessionTokenHash, userId: user.id, expiresAt: a.sessionExpiresAt });
      return user.id;
    });
    return { ok: true, userId };
  } catch (e) {
    if (isUniqueEmailViolation(e)) return { ok: false, reason: "email_taken" };
    // Drizzle and pg errors include the query parameters (name, email, hashes). Never pass them
    // on, so they cannot reach the logs (NFR-S2, ADR-0011).
    throw new Error("Could not create the account: database error.");
  }
}

function isUniqueEmailViolation(e: unknown): boolean {
  for (let err: unknown = e; err && typeof err === "object"; err = (err as { cause?: unknown }).cause) {
    const { code, constraint } = err as { code?: string; constraint?: string };
    if (code === "23505" && constraint === "users_email_unique") return true;
  }
  return false;
}
