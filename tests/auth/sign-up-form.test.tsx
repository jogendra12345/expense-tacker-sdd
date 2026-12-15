import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SignUpForm } from "@/app/sign-up/sign-up-form";

afterEach(cleanup);

function fill(name: string, email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: name } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
}

describe("AUTH-001: sign-up form", () => {
  it("AUTH-001: shows each field's message next to that field", async () => {
    const action = vi.fn(async () => ({
      errors: {
        name: "Enter your name.",
        email: "Enter a valid email address.",
        password: "Password must be at least 8 characters.",
      },
      values: { name: "", email: "x" },
    }));
    render(<SignUpForm action={action} />);
    fill("", "x", "short");
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));

    expect(await screen.findByText("Enter your name.")).toBeDefined();
    expect(screen.getByLabelText("Name").getAttribute("aria-describedby")).toBe("name-error");
    expect(document.getElementById("name-error")?.textContent).toBe("Enter your name.");
    expect(document.getElementById("email-error")?.textContent).toBe("Enter a valid email address.");
    expect(document.getElementById("password-error")?.textContent).toBe(
      "Password must be at least 8 characters.",
    );
    expect(screen.getByLabelText("Email").getAttribute("aria-invalid")).toBe("true");
  });

  it("AUTH-001: after a refusal keeps the typed name and email and empties the password", async () => {
    const action = vi.fn(async () => ({
      errors: { email: "An account with this email already exists." },
      values: { name: "Asha", email: "asha@example.com" },
    }));
    render(<SignUpForm action={action} />);
    fill("Asha", "asha@example.com", "correct horse");
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));

    expect(await screen.findByText("An account with this email already exists.")).toBeDefined();
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Asha");
    expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("asha@example.com");
    expect((screen.getByLabelText("Password") as HTMLInputElement).value).toBe("");
    expect(screen.getByLabelText("Password").getAttribute("type")).toBe("password");
  });

  it("AUTH-001: sends name, email and password to the action", async () => {
    const action = vi.fn(async (_s: unknown, _fd: FormData) => ({
      errors: { name: "Enter your name." },
      values: { name: "", email: "" },
    }));
    render(<SignUpForm action={action} />);
    fill("Asha", "asha@example.com", "correct horse");
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));
    await screen.findByText("Enter your name.");

    const fd = action.mock.calls[0][1];
    expect(fd.get("name")).toBe("Asha");
    expect(fd.get("email")).toBe("asha@example.com");
    expect(fd.get("password")).toBe("correct horse");
  });
});
