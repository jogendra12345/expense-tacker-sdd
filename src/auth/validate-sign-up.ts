// AUTH-001 field rules (specs/auth/spec.md).

export type SignUpFields = { name: string; email: string; password: string };
export type SignUpErrors = Partial<Record<keyof SignUpFields, string>>;
export type SignUpValidation =
  | { ok: true; values: SignUpFields }
  | { ok: false; errors: SignUpErrors };

const NAME_MAX = 100;
const EMAIL_MAX = 254;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

// Characters, not UTF-16 units, so an emoji counts as one.
const length = (s: string) => [...s].length;

export function validateSignUp(input: SignUpFields): SignUpValidation {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const { password } = input;
  const errors: SignUpErrors = {};

  if (name === "") errors.name = "Enter your name.";
  else if (length(name) > NAME_MAX) errors.name = "Name must be at most 100 characters.";

  if (!isValidEmail(email)) errors.email = "Enter a valid email address.";

  if (length(password) < PASSWORD_MIN) errors.password = "Password must be at least 8 characters.";
  else if (length(password) > PASSWORD_MAX) errors.password = "Password must be at most 128 characters.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, values: { name, email, password } };
}

// [ASSUMPTION] in the spec: ≤ 254 characters, no spaces, exactly one "@", something before it,
// and a domain with a dot and no empty parts.
function isValidEmail(email: string): boolean {
  if (length(email) > EMAIL_MAX || /\s/.test(email)) return false;
  const parts = email.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  const labels = domain.split(".");
  return local.length > 0 && labels.length >= 2 && labels.every((l) => l.length > 0);
}
