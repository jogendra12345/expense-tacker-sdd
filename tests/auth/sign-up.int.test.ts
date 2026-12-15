// @vitest-environment node
import { createHash } from "node:crypto";
import { verify } from "@node-rs/argon2";
import { eq, sql } from "drizzle-orm";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signUp } from "@/auth/sign-up";
import { db, pool } from "@/data/db";
import { families, sessions, users } from "@/data/schema";

const good = { name: "Asha", email: "asha@example.com", password: "correct horse" };

beforeEach(async () => {
  await db.execute(sql`TRUNCATE families, users, sessions CASCADE`);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
afterAll(async () => {
  await pool.end();
});

async function counts() {
  const [f] = await db.select({ n: sql<number>`count(*)::int` }).from(families);
  const [u] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
  const [s] = await db.select({ n: sql<number>`count(*)::int` }).from(sessions);
  return { families: f.n, users: u.n, sessions: s.n };
}

describe("AUTH-001: sign up", () => {
  it("AUTH-001: creates an account with the name and email", async () => {
    const r = await signUp(good);
    expect(r.ok).toBe(true);
    const rows = await db.select().from(users);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: "Asha", email: "asha@example.com" });
  });

  it("AUTH-001 / NFR-S2: stores the password only as an Argon2id hash", async () => {
    await signUp(good);
    const [u] = await db.select().from(users);
    expect(u.passwordHash).not.toContain(good.password);
    expect(u.passwordHash.startsWith("$argon2id$")).toBe(true);
    expect(await verify(u.passwordHash, good.password)).toBe(true);
  });

  it("AUTH-001: stores the email trimmed and lower-cased", async () => {
    await signUp({ ...good, email: "  Asha@Example.COM " });
    const [u] = await db.select().from(users);
    expect(u.email).toBe("asha@example.com");
  });

  it("AUTH-001: refuses wrong fields, creates nothing and returns what was typed", async () => {
    const r = await signUp({ name: " ", email: "Asha@example", password: "short" });
    expect(r).toEqual({
      ok: false,
      errors: {
        name: "Enter your name.",
        email: "Enter a valid email address.",
        password: "Password must be at least 8 characters.",
      },
      values: { name: " ", email: "Asha@example" },
    });
    expect(await counts()).toEqual({ families: 0, users: 0, sessions: 0 });
  });

  it("AUTH-001: refuses an email already used, in any case, and leaves the account unchanged", async () => {
    await signUp(good);
    const [before] = await db.select().from(users);

    const r = await signUp({ name: "Other", email: "ASHA@example.com", password: "another pass" });
    expect(r).toEqual({
      ok: false,
      errors: { email: "An account with this email already exists." },
      values: { name: "Other", email: "ASHA@example.com" },
    });
    const after = await db.select().from(users);
    expect(after).toEqual([before]);
    expect(await counts()).toEqual({ families: 1, users: 1, sessions: 1 });
  });

  it("AUTH-001: two sign-ups with the same email at the same moment create only one account", async () => {
    const results = await Promise.all([
      signUp(good),
      signUp({ ...good, name: "Twin", email: "ASHA@example.com" }),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    const refused = results.find((r) => !r.ok);
    expect(refused).toMatchObject({
      errors: { email: "An account with this email already exists." },
    });
    expect(await counts()).toEqual({ families: 1, users: 1, sessions: 1 });
  });

  it("AUTH-001: signs the person in with a session whose token is stored only as a SHA-256 hash, expiring in 30 days", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const created = new Date("2026-12-15T10:00:00.000Z");
    vi.setSystemTime(created);

    const r = await signUp(good);
    if (!r.ok) throw new Error("sign-up failed");

    expect(Buffer.from(r.sessionToken, "base64url")).toHaveLength(32);
    const expected = new Date(created.getTime() + 30 * 24 * 60 * 60 * 1000);
    expect(r.sessionExpiresAt).toEqual(expected);

    const rows = await db.select().from(sessions);
    expect(rows).toHaveLength(1);
    expect(rows[0].tokenHash).toBe(createHash("sha256").update(r.sessionToken).digest("hex"));
    expect(rows[0].tokenHash).not.toContain(r.sessionToken);
    expect(rows[0].userId).toBe(r.userId);
    expect(rows[0].expiresAt).toEqual(expected);
  });

  it("AUTH-001: gives each sign-up a different session token", async () => {
    const a = await signUp(good);
    const b = await signUp({ ...good, email: "ravi@example.com" });
    if (!a.ok || !b.ok) throw new Error("sign-up failed");
    expect(a.sessionToken).not.toBe(b.sessionToken);
  });

  it("AUTH-001 / NFR-S2: never writes the password or email to log output", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    await signUp(good); // success
    await signUp(good); // email already used
    await signUp({ ...good, email: "bad" }); // wrong field
    const logged = spies.flatMap((s) => s.mock.calls).map((c) => JSON.stringify(c));
    for (const line of logged) {
      expect(line).not.toContain(good.password);
      expect(line).not.toContain(good.email);
    }
  });

  it("AUTH-001 / NFR-S2: a database failure throws an error that carries no name, email or hash", async () => {
    // Drizzle puts the query parameters into its error message; that must not reach the logs.
    vi.spyOn(db, "transaction").mockRejectedValue(
      Object.assign(new Error(`Failed query: insert into "users" params: Asha,${good.email},$argon2id$x`), {
        cause: new Error(`Key (email)=(${good.email})`),
      }),
    );
    const err = await signUp(good).then(
      () => undefined,
      (e: unknown) => e as Error,
    );
    expect(err).toBeInstanceOf(Error);
    const everything = `${err?.message} ${err?.stack} ${String(err?.cause)}`;
    expect(everything).not.toContain(good.email);
    expect(everything).not.toContain("Asha");
    expect(everything).not.toContain("argon2");
  });
});

describe("FAM-001: new family on sign-up without an invite", () => {
  it("FAM-001: creates a new family with the person as its only member", async () => {
    const r = await signUp(good);
    if (!r.ok) throw new Error("sign-up failed");
    const fams = await db.select().from(families);
    expect(fams).toHaveLength(1);
    const members = await db.select().from(users).where(eq(users.familyId, fams[0].id));
    expect(members.map((m) => m.id)).toEqual([r.userId]);
  });

  it("FAM-001: two separate sign-ups get two separate families", async () => {
    await signUp(good);
    await signUp({ ...good, email: "ravi@example.com" });
    const rows = await db.select({ familyId: users.familyId }).from(users);
    expect(rows).toHaveLength(2);
    expect(rows[0].familyId).not.toBe(rows[1].familyId);
    expect(await counts()).toMatchObject({ families: 2 });
  });

  it("FAM-001: a refused sign-up creates no family", async () => {
    await signUp({ ...good, password: "short" });
    await signUp(good);
    await signUp({ ...good, name: "Dup" }); // email already used
    expect(await counts()).toMatchObject({ families: 1, users: 1 });
  });
});

describe("BUD-001: default monthly budget", () => {
  it("BUD-001: a family created by sign-up has a budget of ₹1,00,000", async () => {
    await signUp(good);
    const [f] = await db.select().from(families);
    expect(f.budgetPaise).toBe(10_000_000);
  });

  it.each([0, -100, 10_000_050])(
    "BUD-001: the database refuses a budget of %i paise (not whole rupees above ₹0)",
    async (budgetPaise) => {
      await expect(db.insert(families).values({ budgetPaise })).rejects.toThrow();
    },
  );
});
