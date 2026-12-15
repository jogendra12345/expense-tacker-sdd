import { describe, expect, it } from "vitest";
import { validateSignUp } from "@/auth/validate-sign-up";

const good = { name: "Asha", email: "asha@example.com", password: "correct horse" };

describe("AUTH-001: sign-up field rules", () => {
  it("AUTH-001: accepts a valid name, email and password", () => {
    expect(validateSignUp(good)).toEqual({
      ok: true,
      values: { name: "Asha", email: "asha@example.com", password: "correct horse" },
    });
  });

  it("AUTH-001: trims the name and trims and lower-cases the email", () => {
    const r = validateSignUp({ ...good, name: "  Asha  ", email: "  Asha@Example.COM " });
    expect(r).toMatchObject({ ok: true, values: { name: "Asha", email: "asha@example.com" } });
  });

  it.each(["", "   "])("AUTH-001: refuses a missing name %j", (name) => {
    expect(validateSignUp({ ...good, name })).toEqual({
      ok: false,
      errors: { name: "Enter your name." },
    });
  });

  it("AUTH-001: accepts a 100-character name and refuses 101", () => {
    expect(validateSignUp({ ...good, name: "a".repeat(100) }).ok).toBe(true);
    expect(validateSignUp({ ...good, name: "a".repeat(101) })).toEqual({
      ok: false,
      errors: { name: "Name must be at most 100 characters." },
    });
  });

  it.each(["a@b.co", "first.last+tag@mail.example.in"])(
    "AUTH-001: accepts valid email %s",
    (email) => {
      expect(validateSignUp({ ...good, email }).ok).toBe(true);
    },
  );

  it.each([
    "",
    "asha@example",
    "a@b",
    "a@.co",
    "a@b.",
    "a@b..co",
    "@b.co",
    "a@@b.co",
    "a@b@c.co",
    "as ha@example.com",
    "ashaexample.com",
  ])("AUTH-001: refuses email not in a valid format %j", (email) => {
    expect(validateSignUp({ ...good, email })).toEqual({
      ok: false,
      errors: { email: "Enter a valid email address." },
    });
  });

  it("AUTH-001: refuses an email longer than 254 characters", () => {
    const at254 = `${"a".repeat(64)}@${"b".repeat(185)}.com`; // 64 + 1 + 189 = 254
    expect(at254.length).toBe(254);
    expect(validateSignUp({ ...good, email: at254 }).ok).toBe(true);
    expect(validateSignUp({ ...good, email: `a${at254}` })).toEqual({
      ok: false,
      errors: { email: "Enter a valid email address." },
    });
  });

  it("AUTH-001: counts the email length in characters, so a 254-character email with an emoji is accepted", () => {
    const email = `${"😀".repeat(10)}${"a".repeat(54)}@${"b".repeat(185)}.com`; // 254 characters
    expect([...email].length).toBe(254);
    expect(validateSignUp({ ...good, email }).ok).toBe(true);
  });

  it("AUTH-001: refuses a 7-character password and accepts exactly 8", () => {
    expect(validateSignUp({ ...good, password: "1234567" })).toEqual({
      ok: false,
      errors: { password: "Password must be at least 8 characters." },
    });
    expect(validateSignUp({ ...good, password: "12345678" }).ok).toBe(true);
  });

  it("AUTH-001: counts spaces in the password and does not trim it", () => {
    const r = validateSignUp({ ...good, password: "  1234  " });
    expect(r).toMatchObject({ ok: true, values: { password: "  1234  " } });
  });

  it("AUTH-001: accepts a 128-character password and refuses 129", () => {
    expect(validateSignUp({ ...good, password: "p".repeat(128) }).ok).toBe(true);
    expect(validateSignUp({ ...good, password: "p".repeat(129) })).toEqual({
      ok: false,
      errors: { password: "Password must be at most 128 characters." },
    });
  });

  it("AUTH-001: reports every wrong field at the same time", () => {
    expect(validateSignUp({ name: "", email: "x", password: "12345" })).toEqual({
      ok: false,
      errors: {
        name: "Enter your name.",
        email: "Enter a valid email address.",
        password: "Password must be at least 8 characters.",
      },
    });
  });
});
