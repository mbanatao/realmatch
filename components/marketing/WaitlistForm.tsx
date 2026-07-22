"use client";

import { FormEvent, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics/track";
import { AnalyticsEvent } from "@/lib/analytics/events";
import {
  WaitlistDraft,
  WaitlistErrors,
  validateWaitlist
} from "@/lib/validation/waitlist";

const EMPTY: WaitlistDraft = {
  fullName: "",
  email: "",
  lookingFor: "",
  marketingConsent: false
};

export function WaitlistForm() {
  const [draft, setDraft] = useState<WaitlistDraft>(EMPTY);
  const [errors, setErrors] = useState<WaitlistErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "done">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const doneRef = useRef<HTMLParagraphElement>(null);

  function set<K extends keyof WaitlistDraft>(key: K, value: WaitlistDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateWaitlist(draft);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    setStatus("submitting");
    setMessage(null);
    trackEvent(AnalyticsEvent.WaitlistSubmit);

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft)
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: WaitlistErrors;
      };

      if (!response.ok) {
        if (payload.fieldErrors) setErrors(payload.fieldErrors);
        setMessage(payload.error || "We could not add you just now. Please try again shortly.");
        setStatus("idle");
        return;
      }

      trackEvent(AnalyticsEvent.WaitlistSuccess);
      setStatus("done");
      window.requestAnimationFrame(() => doneRef.current?.focus());
    } catch {
      setMessage("We could not add you just now. Please check your connection and try again.");
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <div className="waitlist-done" aria-live="polite">
        <p ref={doneRef} tabIndex={-1} className="waitlist-done-title">
          You are on the list.
        </p>
        <p>
          Thank you. We will email you at <strong>{draft.email.trim()}</strong> when
          applications open — and nothing else. You can ask us to remove you at any time.
        </p>
      </div>
    );
  }

  return (
    <form className="waitlist-form" onSubmit={handleSubmit} noValidate>
      {message ? (
        <p className="field-error" role="alert">
          {message}
        </p>
      ) : null}

      <div className="waitlist-row">
        <label className="field" htmlFor="waitlist-name">
          <span>Your name</span>
          <input
            id="waitlist-name"
            type="text"
            autoComplete="name"
            value={draft.fullName}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? "waitlist-name-error" : undefined}
            onChange={(e) => set("fullName", e.target.value)}
          />
          {errors.fullName ? (
            <small id="waitlist-name-error" className="field-error">
              {errors.fullName}
            </small>
          ) : null}
        </label>

        <label className="field" htmlFor="waitlist-email">
          <span>Email</span>
          <input
            id="waitlist-email"
            type="email"
            autoComplete="email"
            value={draft.email}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "waitlist-email-error" : undefined}
            onChange={(e) => set("email", e.target.value)}
          />
          {errors.email ? (
            <small id="waitlist-email-error" className="field-error">
              {errors.email}
            </small>
          ) : null}
        </label>
      </div>

      <label className="field" htmlFor="waitlist-looking">
        <span>
          What are you looking for? <span className="field-optional">(optional)</span>
        </span>
        <input
          id="waitlist-looking"
          type="text"
          value={draft.lookingFor}
          aria-invalid={Boolean(errors.lookingFor)}
          aria-describedby={errors.lookingFor ? "waitlist-looking-error" : undefined}
          onChange={(e) => set("lookingFor", e.target.value)}
        />
        {errors.lookingFor ? (
          <small id="waitlist-looking-error" className="field-error">
            {errors.lookingFor}
          </small>
        ) : null}
      </label>

      <div className="checkbox-field">
        <label htmlFor="waitlist-marketing">
          <input
            id="waitlist-marketing"
            type="checkbox"
            checked={draft.marketingConsent}
            onChange={(e) => set("marketingConsent", e.target.checked)}
          />
          <span>Email me occasional updates before launch. Optional, and you can stop any time.</span>
        </label>
      </div>

      <button className="button primary" type="submit" disabled={status === "submitting"}>
        {status === "submitting" ? "Adding you…" : "Get early access"}
      </button>
      <p className="waitlist-note">
        No cost and no obligation. We use your email only to tell you when applications open.
      </p>
    </form>
  );
}
