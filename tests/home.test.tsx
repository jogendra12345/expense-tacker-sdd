import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";

// [NEEDS CLARIFICATION] No PRD requirement covers the skeleton home page,
// so this test uses the task ID SK-001 (docs/estimates.csv) instead of a requirement ID.
describe("SK-001: skeleton app", () => {
  it("SK-001: home page shows the app name", () => {
    render(<HomePage />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Family Expense Tracker" }),
    ).toBeDefined();
  });
});
