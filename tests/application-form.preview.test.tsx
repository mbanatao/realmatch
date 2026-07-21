import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { ApplicationForm, firstStepForErrors } from "@/components/forms/ApplicationForm";

async function advance(user: ReturnType<typeof userEvent.setup>, heading: string) {
  await user.click(screen.getByRole("button", { name: "Continue" }));
  expect(await screen.findByRole("heading", { level: 2, name: heading })).toBeInTheDocument();
}

describe("private-preview application flow", () => {
  beforeEach(() => window.sessionStorage.clear());

  test("keeps fictional answers locked while every step remains navigable", async () => {
    const user = userEvent.setup();
    render(<ApplicationForm />);

    expect(screen.getByRole("note")).toHaveTextContent("Fictional demonstration");
    expect(screen.getByRole("textbox", { name: "Full name" })).toHaveAttribute("readonly");

    await advance(user, "Relationship goals");
    expect(screen.getByRole("combobox", { name: "What are you looking for?" })).toBeDisabled();

    await advance(user, "Lifestyle and values");
    expect(screen.getByRole("textbox", { name: "What values guide your life?" })).toHaveAttribute("readonly");

    await advance(user, "Preferences and non-negotiables");
    await advance(user, "Privacy, terms, and consent");
    expect(screen.getByRole("checkbox", { name: /at least 18/i })).toBeDisabled();

    await advance(user, "Review and submit");
    expect(screen.getByText("Not selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit Life and values" })).toBeInTheDocument();
  });

  test("restores the current step after leaving and returning", async () => {
    const user = userEvent.setup();
    const view = render(<ApplicationForm />);

    await advance(user, "Relationship goals");
    await advance(user, "Lifestyle and values");
    await waitFor(() => {
      const stored = JSON.parse(window.sessionStorage.getItem("real-match-application-state-v2") || "{}");
      expect(stored.step).toBe(3);
      expect(stored.draft).toBeUndefined();
    });

    view.unmount();
    render(<ApplicationForm />);
    expect(await screen.findByRole("heading", { level: 2, name: "Lifestyle and values" })).toBeInTheDocument();
  });

  test("supports section-level review edits and a truthful preview confirmation", async () => {
    const user = userEvent.setup();
    render(<ApplicationForm />);

    await advance(user, "Relationship goals");
    await advance(user, "Lifestyle and values");
    await advance(user, "Preferences and non-negotiables");
    await advance(user, "Privacy, terms, and consent");
    await advance(user, "Review and submit");

    await user.click(screen.getByRole("button", { name: "Edit Basic details" }));
    expect(await screen.findByRole("heading", { level: 2, name: "Basic details" })).toBeInTheDocument();

    await advance(user, "Relationship goals");
    await advance(user, "Lifestyle and values");
    await advance(user, "Preferences and non-negotiables");
    await advance(user, "Privacy, terms, and consent");
    await advance(user, "Review and submit");
    await user.click(screen.getByRole("button", { name: "Complete preview" }));

    expect(await screen.findByRole("heading", { name: "Thank you for walking through the application" })).toBeInTheDocument();
    expect(screen.getByText(/nothing was saved or sent/i)).toBeInTheDocument();
  });

  test("maps server field errors back to the earliest visible step", () => {
    expect(firstStepForErrors({ values: "Required", email: "Invalid" })).toBe(1);
    expect(firstStepForErrors({ conductAgreed: "Required", preferences: "Required" })).toBe(4);
  });
});
