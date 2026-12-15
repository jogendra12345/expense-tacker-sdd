// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieSet = vi.fn();
vi.mock("next/headers", () => ({ cookies: async () => ({ set: cookieSet }) }));
const redirect = vi.fn(() => {
  throw new Error("NEXT_REDIRECT");
});
vi.mock("next/navigation", () => ({ redirect }));
const signUp = vi.fn();
vi.mock("@/auth/sign-up", async (orig) => ({
  ...(await orig<typeof import("@/auth/sign-up")>()),
  signUp,
}));

const { signUpAction } = await import("@/app/sign-up/actions");

function form(fields: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}
const initial = { errors: {}, values: { name: "", email: "" } };

beforeEach(() => {
  cookieSet.mockClear();
  redirect.mockClear();
  signUp.mockReset();
});

describe("AUTH-001: sign-up form action", () => {
  it("AUTH-001: on success sets the session cookie and goes to the home page", async () => {
    const expires = new Date("2027-01-14T10:00:00.000Z");
    signUp.mockResolvedValue({ ok: true, userId: "u1", sessionToken: "tok", sessionExpiresAt: expires });

    await expect(
      signUpAction(initial, form({ name: "Asha", email: "asha@example.com", password: "correct horse" })),
    ).rejects.toThrow("NEXT_REDIRECT");

    expect(signUp).toHaveBeenCalledWith({
      name: "Asha",
      email: "asha@example.com",
      password: "correct horse",
    });
    expect(cookieSet).toHaveBeenCalledWith("session", "tok", {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      expires,
    });
    expect(redirect).toHaveBeenCalledWith("/");
  });

  it("AUTH-001: on refusal returns the messages and typed values, sets no cookie and does not redirect", async () => {
    signUp.mockResolvedValue({
      ok: false,
      errors: { email: "An account with this email already exists." },
      values: { name: "Asha", email: "asha@example.com" },
    });

    const state = await signUpAction(
      initial,
      form({ name: "Asha", email: "asha@example.com", password: "correct horse" }),
    );

    expect(state).toEqual({
      errors: { email: "An account with this email already exists." },
      values: { name: "Asha", email: "asha@example.com" },
    });
    expect(JSON.stringify(state)).not.toContain("correct horse");
    expect(cookieSet).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("AUTH-001: treats missing form fields as empty", async () => {
    signUp.mockResolvedValue({ ok: false, errors: {}, values: { name: "", email: "" } });
    await signUpAction(initial, form({}));
    expect(signUp).toHaveBeenCalledWith({ name: "", email: "", password: "" });
  });
});
