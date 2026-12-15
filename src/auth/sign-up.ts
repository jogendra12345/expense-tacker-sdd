import { hash } from "@node-rs/argon2";
import { createAccountWithNewFamily } from "@/data/pre-family";
import { now } from "@/lib/clock";
import { SESSION_LIFETIME_MS, newSessionToken } from "./session-token";
import { type SignUpErrors, type SignUpFields, validateSignUp } from "./validate-sign-up";

// What the sign-up form shows after a refused sign-up. Never includes the password.
export type SignUpFormState = { errors: SignUpErrors; values: { name: string; email: string } };

export type SignUpResult =
  | { ok: true; userId: string; sessionToken: string; sessionExpiresAt: Date }
  | ({ ok: false } & SignUpFormState);

// AUTH-001 + FAM-001: create the account in a new family and sign the person in.
export async function signUp(input: SignUpFields): Promise<SignUpResult> {
  const typed = { name: input.name, email: input.email };
  const checked = validateSignUp(input);
  if (!checked.ok) return { ok: false, errors: checked.errors, values: typed };

  const { name, email, password } = checked.values;
  // NFR-S2: the library's default is Argon2id; a test checks the stored hash is "$argon2id$...".
  const passwordHash = await hash(password);
  const { token, tokenHash } = newSessionToken();
  const sessionExpiresAt = new Date(now().getTime() + SESSION_LIFETIME_MS);

  const created = await createAccountWithNewFamily({
    name,
    email,
    passwordHash,
    sessionTokenHash: tokenHash,
    sessionExpiresAt,
  });
  if (!created.ok) {
    return { ok: false, errors: { email: "An account with this email already exists." }, values: typed };
  }
  return { ok: true, userId: created.userId, sessionToken: token, sessionExpiresAt };
}
