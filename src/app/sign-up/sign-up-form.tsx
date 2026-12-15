"use client";

import { useActionState } from "react";
import type { SignUpFormState } from "@/auth/sign-up";

const initialState: SignUpFormState = { errors: {}, values: { name: "", email: "" } };

type Props = { action: (prev: SignUpFormState, formData: FormData) => Promise<SignUpFormState> };

export function SignUpForm({ action }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const { errors, values } = state;

  return (
    // noValidate: the server's messages (AUTH-001) are shown instead of the browser's.
    <form action={formAction} noValidate className="form">
      <Field label="Name" name="name" autoComplete="name" defaultValue={values.name} error={errors.name} />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={values.email}
        error={errors.email}
      />
      <Field label="Password" name="password" type="password" autoComplete="new-password" error={errors.password} />
      <button type="submit" disabled={pending} className="button">
        Sign up
      </button>
    </form>
  );
}

type FieldProps = {
  label: string;
  name: string;
  type?: string;
  autoComplete: string;
  defaultValue?: string;
  error?: string;
};

function Field({ label, name, type = "text", autoComplete, defaultValue, error }: FieldProps) {
  const errorId = `${name}-error`;
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && (
        <span id={errorId} className="field-error">
          {error}
        </span>
      )}
    </div>
  );
}
