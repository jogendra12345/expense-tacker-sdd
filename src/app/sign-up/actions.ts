"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/auth/session-token";
import { type SignUpFormState, signUp } from "@/auth/sign-up";

const field = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
};

// AUTH-001: sign up, then sign the person in and go to the home page.
export async function signUpAction(_prev: SignUpFormState, formData: FormData): Promise<SignUpFormState> {
  const result = await signUp({
    name: field(formData, "name"),
    email: field(formData, "email"),
    password: field(formData, "password"),
  });
  if (!result.ok) return { errors: result.errors, values: result.values };

  (await cookies()).set(SESSION_COOKIE, result.sessionToken, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    expires: result.sessionExpiresAt,
  });
  redirect("/");
}
