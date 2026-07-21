import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("@/lib/config/site", () => ({
  serviceConfig: { applicationsEnabled: true }
}));

import { ApplicationForm } from "@/components/forms/ApplicationForm";

async function completeApplication(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole("textbox", { name: "Full name" }), "Jamie Example");
  await user.type(screen.getByRole("textbox", { name: "Email" }), "jamie@example.test");
  await user.type(screen.getByRole("textbox", { name: "Phone" }), "020 0000 0000");
  await user.type(screen.getByRole("spinbutton", { name: "Age" }), "35");
  await user.type(screen.getByRole("textbox", { name: "Country of residence" }), "United Kingdom");
  await user.type(screen.getByRole("textbox", { name: "City or region" }), "Manchester");
  await user.click(screen.getByRole("button", { name: "Continue" }));

  await user.selectOptions(screen.getByRole("combobox", { name: "What are you looking for?" }), "long-term");
  await user.selectOptions(screen.getByRole("combobox", { name: "How ready are you?" }), "ready-now");
  await user.type(screen.getByRole("textbox", { name: "Why does a serious relationship matter to you now?" }), "I am ready to build a committed partnership.");
  await user.click(screen.getByRole("button", { name: "Continue" }));

  await user.type(screen.getByRole("textbox", { name: "What values guide your life?" }), "Kindness, honesty, and responsibility.");
  await user.type(screen.getByRole("textbox", { name: "Describe your day-to-day life" }), "A balanced week with work, friends, and family.");
  await user.type(screen.getByRole("textbox", { name: "What interests and activities matter to you?" }), "Cooking, books, and walking.");
  await user.click(screen.getByRole("button", { name: "Continue" }));

  await user.type(screen.getByRole("textbox", { name: "Who do you hope to meet?" }), "Someone thoughtful who wants a serious partnership.");
  await user.type(screen.getByRole("textbox", { name: "What are your non-negotiables?" }), "Honesty and mutual respect.");
  await user.click(screen.getByRole("button", { name: "Continue" }));

  await user.click(screen.getByRole("checkbox", { name: /at least 18/i }));
  await user.click(screen.getByRole("checkbox", { name: /information I provided is truthful/i }));
  await user.click(screen.getByRole("checkbox", { name: /Terms of Service/i }));
  await user.click(screen.getByRole("checkbox", { name: /Privacy Notice/i }));
  await user.click(screen.getByRole("checkbox", { name: /member conduct standards/i }));
  await user.click(screen.getByRole("button", { name: "Continue" }));
}

describe("live application behavior behind the disabled capability gate", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  test("announces validation errors and moves focus to the summary", async () => {
    const user = userEvent.setup();
    render(<ApplicationForm />);

    await user.click(screen.getByRole("button", { name: "Continue" }));
    const summary = await screen.findByRole("alert");
    expect(summary).toHaveTextContent("Please enter your full name");
    await waitFor(() => expect(summary).toHaveFocus());
  });

  test("submits a complete application and shows its server reference", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ reference: "RM-TEST-1234" })
    }));
    render(<ApplicationForm />);

    await completeApplication(user);
    expect(await screen.findByRole("heading", { level: 2, name: "Review and submit" })).toBeInTheDocument();
    expect(screen.getByText("Not selected")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Submit application" }));

    expect(await screen.findByText("RM-TEST-1234")).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test("returns server field errors to the step that contains the field", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        error: "Please review the highlighted details.",
        fieldErrors: { email: "Please use a different email address." }
      })
    }));
    render(<ApplicationForm />);

    await completeApplication(user);
    await user.click(screen.getByRole("button", { name: "Submit application" }));

    expect(await screen.findByRole("heading", { level: 2, name: "Basic details" })).toBeInTheDocument();
    const summary = await screen.findByRole("alert");
    expect(summary).toHaveTextContent("Please use a different email address");
    await waitFor(() => expect(summary).toHaveFocus());
  });
});
