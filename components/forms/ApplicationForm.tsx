"use client";

import Link from "next/link";
import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import {
  ApplicationDraft,
  FieldErrors,
  emptyDraft,
  parseApplicationDraft,
  previewDraft,
  relationshipGoalLabels,
  timelineLabels,
  validateAll,
  validateStep
} from "@/lib/validation/application";
import { serviceConfig } from "@/lib/config/site";

const STORAGE_KEY = "real-match-application-state-v2";

const STEP_TITLES = [
  "Basic details",
  "Relationship goals",
  "Lifestyle and values",
  "Preferences and non-negotiables",
  "Privacy, terms, and consent",
  "Review and submit"
] as const;

const FIELD_LABELS: Partial<Record<keyof ApplicationDraft, string>> = {
  fullName: "Full name",
  email: "Email",
  phone: "Phone",
  country: "Country of residence",
  city: "City or region",
  age: "Age",
  relationshipGoal: "What you are looking for",
  timeline: "Your readiness",
  whyNow: "Why now",
  values: "Values",
  lifestyle: "Day-to-day life",
  interests: "Interests",
  preferences: "The person you hope to meet",
  nonNegotiables: "Non-negotiables",
  ageConfirmed: "Age confirmation",
  truthfulInfo: "Truthful information",
  termsAgreed: "Terms of Service",
  privacyAcknowledged: "Privacy Notice",
  conductAgreed: "Conduct standards"
};

const FIELD_STEPS: Partial<Record<keyof ApplicationDraft, number>> = {
  fullName: 1,
  email: 1,
  phone: 1,
  country: 1,
  city: 1,
  age: 1,
  relationshipGoal: 2,
  timeline: 2,
  whyNow: 2,
  values: 3,
  lifestyle: 3,
  interests: 3,
  preferences: 4,
  nonNegotiables: 4,
  ageConfirmed: 5,
  truthfulInfo: 5,
  termsAgreed: 5,
  privacyAcknowledged: 5,
  conductAgreed: 5,
  marketingOptIn: 5
};

type StoredFormState = {
  version: 2;
  step: number;
  draft?: ApplicationDraft;
};

function safeStep(value: unknown) {
  return typeof value === "number" && Number.isInteger(value)
    ? Math.min(Math.max(value, 1), STEP_TITLES.length)
    : 1;
}

export function firstStepForErrors(errors: FieldErrors) {
  return Object.keys(errors).reduce<number>((earliest, field) => {
    const fieldStep = FIELD_STEPS[field as keyof ApplicationDraft] ?? STEP_TITLES.length;
    return Math.min(earliest, fieldStep);
  }, STEP_TITLES.length);
}

export function ApplicationForm() {
  const acceptsApplications = serviceConfig.applicationsEnabled;
  const locked = !acceptsApplications;
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<ApplicationDraft>(() =>
    acceptsApplications ? emptyDraft : previewDraft
  );
  const [restored, setRestored] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const pendingErrorFocus = useRef(false);
  const pendingFieldFocus = useRef<string | null>(null);
  const idempotencyKeyRef = useRef<string | null>(null);

  const totalSteps = STEP_TITLES.length;

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (!pendingErrorFocus.current || Object.keys(errors).length === 0) return;
    pendingErrorFocus.current = false;
    const frame = window.requestAnimationFrame(() => summaryRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [errors, step]);

  useEffect(() => {
    const field = pendingFieldFocus.current;
    if (!field) return;
    pendingFieldFocus.current = null;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(`field-${field}`)?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [step]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const stored = window.sessionStorage.getItem(STORAGE_KEY);
      if (!stored) {
        setRestored(true);
        return;
      }

      try {
        const parsed = JSON.parse(stored) as unknown;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const state = parsed as Partial<StoredFormState>;
          setStep(safeStep(state.step));
          if (acceptsApplications && state.draft) {
            const restoredDraft = parseApplicationDraft(state.draft);
            if (restoredDraft) setDraft(restoredDraft);
          }
        }
      } catch {
        window.sessionStorage.removeItem(STORAGE_KEY);
      } finally {
        setRestored(true);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [acceptsApplications]);

  useEffect(() => {
    if (!restored || submitted) return;
    const state: StoredFormState = {
      version: 2,
      step,
      ...(acceptsApplications ? { draft } : {})
    };
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [acceptsApplications, draft, restored, step, submitted]);

  function set<K extends keyof ApplicationDraft>(key: K, value: ApplicationDraft[K]) {
    if (locked) return;
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function showErrors(nextErrors: FieldErrors, targetStep = step) {
    pendingErrorFocus.current = true;
    setErrors({ ...nextErrors });
    if (targetStep !== step) setStep(targetStep);
  }

  function focusField(name: string) {
    const targetStep = FIELD_STEPS[name as keyof ApplicationDraft] ?? step;
    if (targetStep !== step) {
      pendingFieldFocus.current = name;
      setStep(targetStep);
      return;
    }
    document.getElementById(`field-${name}`)?.focus();
  }

  function goNext() {
    const stepErrors = validateStep(step, draft);
    if (Object.keys(stepErrors).length > 0) {
      showErrors(stepErrors);
      return;
    }
    setErrors({});
    setSubmissionError(null);
    setStep((current) => Math.min(current + 1, totalSteps));
  }

  function goBack() {
    setErrors({});
    setSubmissionError(null);
    setStep((current) => Math.max(current - 1, 1));
  }

  function editStep(nextStep: number) {
    setErrors({});
    setSubmissionError(null);
    setStep(safeStep(nextStep));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < totalSteps) {
      goNext();
      return;
    }

    const allErrors = validateAll(draft);
    if (Object.keys(allErrors).length > 0) {
      showErrors(allErrors, firstStepForErrors(allErrors));
      return;
    }

    if (!acceptsApplications) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      setSubmitted(true);
      return;
    }

    setIsSubmitting(true);
    setSubmissionError(null);
    try {
      const idempotencyKey = idempotencyKeyRef.current ?? crypto.randomUUID();
      idempotencyKeyRef.current = idempotencyKey;
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft, idempotencyKey })
      });
      const payload = (await response.json()) as {
        error?: string;
        reference?: string;
        fieldErrors?: FieldErrors;
      };
      if (!response.ok) {
        if (payload.fieldErrors && Object.keys(payload.fieldErrors).length > 0) {
          showErrors(payload.fieldErrors, firstStepForErrors(payload.fieldErrors));
        }
        setSubmissionError(
          payload.error || "We could not submit your application. Please try again."
        );
        return;
      }
      setReference(payload.reference || null);
      window.sessionStorage.removeItem(STORAGE_KEY);
      setSubmitted(true);
    } catch {
      setSubmissionError(
        "We could not submit your application. Please check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <section className="confirmation-panel" aria-live="polite">
        <p className="eyebrow">{acceptsApplications ? "Application received" : "Preview complete"}</p>
        <h2>Thank you for walking through the application</h2>
        {acceptsApplications ? (
          <>
            <p>
              Your application has been received. Your reference is <strong>{reference}</strong>.
            </p>
            <p>
              Keep this reference for your records. We will only make contact through the
              details you provided.
            </p>
          </>
        ) : (
          <>
            <p>
              Real Match is in private preview, so <strong>nothing was saved or sent</strong>.
              The answers you saw were fixed, fictional examples.
            </p>
            <p>
              When applications open, this page will say so clearly before asking for personal
              information.
            </p>
          </>
        )}
        <Link className="text-link" href="/">
          Return home
        </Link>
      </section>
    );
  }

  return (
    <form
      className="application-form"
      data-mode={acceptsApplications ? "application" : "preview"}
      onSubmit={handleSubmit}
      noValidate
    >
      {!acceptsApplications ? (
        <div className="preview-form-notice" role="note">
          <strong>Fictional demonstration.</strong> The example answers are fixed and cannot be
          edited. Use Continue to see each stage; nothing is collected or sent.
        </div>
      ) : null}

      <div className="form-progress" aria-label={`Step ${step} of ${totalSteps}`}>
        <span>Step {step} of {totalSteps}</span>
        <div className="progress-track" aria-hidden="true">
          <span style={{ width: `${(step / totalSteps) * 100}%` }} />
        </div>
      </div>

      <h2 ref={headingRef} className="form-step-title" tabIndex={-1}>
        {STEP_TITLES[step - 1]}
      </h2>

      <ErrorSummary errors={errors} summaryRef={summaryRef} onSelect={focusField} />
      {submissionError ? (
        <p
          className="submission-error"
          role={Object.keys(errors).length > 0 ? "status" : "alert"}
        >
          {submissionError}
        </p>
      ) : null}

      {step === 1 ? (
        <div className="form-grid two-column">
          <TextField label="Full name" name="fullName" value={draft.fullName} error={errors.fullName} autoComplete="name" hint="Use the name you would want us to use when contacting you." locked={locked} onChange={(value) => set("fullName", value)} />
          <TextField label="Email" name="email" type="email" value={draft.email} error={errors.email} autoComplete="email" hint="We use this for application updates, not marketing unless you opt in." locked={locked} onChange={(value) => set("email", value)} />
          <TextField label="Phone" name="phone" type="tel" value={draft.phone} error={errors.phone} autoComplete="tel" hint="Used only when a call or consultation needs to be arranged." locked={locked} onChange={(value) => set("phone", value)} />
          <TextField label="Age" name="age" type="number" value={draft.age} error={errors.age} autoComplete="off" locked={locked} onChange={(value) => set("age", value)} />
          <TextField label="Country of residence" name="country" value={draft.country} error={errors.country} autoComplete="country-name" locked={locked} onChange={(value) => set("country", value)} />
          <TextField label="City or region" name="city" value={draft.city} error={errors.city} autoComplete="address-level2" hint="A broad area is enough at application stage." locked={locked} onChange={(value) => set("city", value)} />
        </div>
      ) : null}

      {step === 2 ? (
        <div className="form-grid">
          <SelectField label="What are you looking for?" name="relationshipGoal" value={draft.relationshipGoal} error={errors.relationshipGoal} options={relationshipGoalLabels} locked={locked} onChange={(value) => set("relationshipGoal", value)} />
          <SelectField label="How ready are you?" name="timeline" value={draft.timeline} error={errors.timeline} options={timelineLabels} locked={locked} onChange={(value) => set("timeline", value)} />
          <TextAreaField label="Why does a serious relationship matter to you now?" name="whyNow" value={draft.whyNow} error={errors.whyNow} hint="Two or three honest sentences are enough." locked={locked} onChange={(value) => set("whyNow", value)} />
        </div>
      ) : null}

      {step === 3 ? (
        <div className="form-grid">
          <TextAreaField label="What values guide your life?" name="values" value={draft.values} error={errors.values} hint="Think about the principles that shape your choices and relationships." locked={locked} onChange={(value) => set("values", value)} />
          <TextAreaField label="Describe your day-to-day life" name="lifestyle" value={draft.lifestyle} error={errors.lifestyle} hint="Work, home life, routines, and the pace you enjoy." locked={locked} onChange={(value) => set("lifestyle", value)} />
          <TextAreaField label="What interests and activities matter to you?" name="interests" value={draft.interests} error={errors.interests} locked={locked} onChange={(value) => set("interests", value)} />
        </div>
      ) : null}

      {step === 4 ? (
        <div className="form-grid">
          <TextAreaField label="Who do you hope to meet?" name="preferences" value={draft.preferences} error={errors.preferences} hint="Focus on character, shared direction, and the kind of partnership you want." locked={locked} onChange={(value) => set("preferences", value)} />
          <TextAreaField label="What are your non-negotiables?" name="nonNegotiables" value={draft.nonNegotiables} error={errors.nonNegotiables} hint="Be clear about essentials; writing “none” is fine." locked={locked} onChange={(value) => set("nonNegotiables", value)} />
        </div>
      ) : null}

      {step === 5 ? (
        <div className="consent-list">
          <CheckboxField name="ageConfirmed" checked={draft.ageConfirmed} error={errors.ageConfirmed} locked={locked} onChange={(checked) => set("ageConfirmed", checked)}>I confirm that I am at least 18 years old.</CheckboxField>
          <CheckboxField name="truthfulInfo" checked={draft.truthfulInfo} error={errors.truthfulInfo} locked={locked} onChange={(checked) => set("truthfulInfo", checked)}>I confirm that the information I provided is truthful.</CheckboxField>
          <CheckboxField name="termsAgreed" checked={draft.termsAgreed} error={errors.termsAgreed} locked={locked} onChange={(checked) => set("termsAgreed", checked)}>I agree to the <Link href="/terms">Terms of Service</Link>.</CheckboxField>
          <CheckboxField name="privacyAcknowledged" checked={draft.privacyAcknowledged} error={errors.privacyAcknowledged} locked={locked} onChange={(checked) => set("privacyAcknowledged", checked)}>I acknowledge the <Link href="/privacy">Privacy Notice</Link>.</CheckboxField>
          <CheckboxField name="conductAgreed" checked={draft.conductAgreed} error={errors.conductAgreed} locked={locked} onChange={(checked) => set("conductAgreed", checked)}>I agree to the <Link href="/safety">member conduct standards</Link>.</CheckboxField>
          <CheckboxField name="marketingOptIn" checked={draft.marketingOptIn} locked={locked} onChange={(checked) => set("marketingOptIn", checked)}>I would like occasional launch and service updates. This is optional.</CheckboxField>
        </div>
      ) : null}

      {step === 6 ? <Review draft={draft} onEdit={editStep} /> : null}

      <div className="form-actions">
        {step > 1 ? (
          <button className="button secondary" type="button" onClick={goBack} disabled={isSubmitting}>
            Back
          </button>
        ) : (
          <span />
        )}
        <button className="button primary" type="submit" disabled={isSubmitting}>
          {step < totalSteps
            ? "Continue"
            : isSubmitting
              ? "Submitting…"
              : acceptsApplications
                ? "Submit application"
                : "Complete preview"}
        </button>
      </div>
    </form>
  );
}

function ErrorSummary({ errors, summaryRef, onSelect }: { errors: FieldErrors; summaryRef: React.RefObject<HTMLDivElement | null>; onSelect: (name: string) => void }) {
  const entries = Object.entries(errors);
  if (entries.length === 0) return null;
  return (
    <div className="error-summary" role="alert" aria-live="assertive" tabIndex={-1} ref={summaryRef}>
      <strong>Please correct the following:</strong>
      <ul>
        {entries.map(([name, message]) => (
          <li key={name}>
            <button type="button" onClick={() => onSelect(name)}>
              {FIELD_LABELS[name as keyof ApplicationDraft] || name}: {message}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

type FieldBaseProps = {
  label: string;
  name: keyof ApplicationDraft;
  value: string;
  error?: string;
  hint?: string;
  locked: boolean;
  onChange: (value: string) => void;
};

function TextField({ label, name, value, error, hint, locked, onChange, type = "text", autoComplete }: FieldBaseProps & { type?: string; autoComplete: string }) {
  const id = `field-${name}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint ? <small id={hintId} className="field-hint">{hint}</small> : null}
      <input id={id} name={String(name)} type={type} value={value} autoComplete={autoComplete} readOnly={locked} aria-readonly={locked || undefined} aria-invalid={Boolean(error)} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)} />
      {error ? <small id={errorId} className="field-error">{error}</small> : null}
    </div>
  );
}

function TextAreaField({ label, name, value, error, hint, locked, onChange }: FieldBaseProps) {
  const id = `field-${name}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint ? <small id={hintId} className="field-hint">{hint}</small> : null}
      <textarea id={id} name={String(name)} value={value} readOnly={locked} aria-readonly={locked || undefined} aria-invalid={Boolean(error)} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)} />
      {error ? <small id={errorId} className="field-error">{error}</small> : null}
    </div>
  );
}

function SelectField({ label, name, value, error, options, locked, onChange }: Omit<FieldBaseProps, "hint"> & { options: Record<string, string> }) {
  const id = `field-${name}`;
  const errorId = `${id}-error`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} name={String(name)} value={value} disabled={locked} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose one</option>
        {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
      {error ? <small id={errorId} className="field-error">{error}</small> : null}
    </div>
  );
}

function CheckboxField({ name, checked, error, locked, onChange, children }: { name: keyof ApplicationDraft; checked: boolean; error?: string; locked: boolean; onChange: (checked: boolean) => void; children: ReactNode }) {
  const id = `field-${name}`;
  const errorId = `${id}-error`;
  return (
    <div className="checkbox-field">
      <label htmlFor={id}>
        <input id={id} name={String(name)} type="checkbox" checked={checked} disabled={locked} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} onChange={(event) => onChange(event.target.checked)} />
        <span>{children}</span>
      </label>
      {error ? <small id={errorId} className="field-error">{error}</small> : null}
    </div>
  );
}

function Review({ draft, onEdit }: { draft: ApplicationDraft; onEdit: (step: number) => void }) {
  const sections = [
    {
      step: 1,
      title: "Basic details",
      rows: [
        ["Name", draft.fullName],
        ["Email", draft.email],
        ["Phone", draft.phone],
        ["Location", `${draft.city}, ${draft.country}`],
        ["Age", draft.age]
      ]
    },
    {
      step: 2,
      title: "Relationship goals",
      rows: [
        ["Relationship goal", relationshipGoalLabels[draft.relationshipGoal] || draft.relationshipGoal],
        ["Readiness", timelineLabels[draft.timeline] || draft.timeline],
        ["Why now", draft.whyNow]
      ]
    },
    {
      step: 3,
      title: "Life and values",
      rows: [
        ["Values", draft.values],
        ["Day-to-day life", draft.lifestyle],
        ["Interests", draft.interests]
      ]
    },
    {
      step: 4,
      title: "Preferences and boundaries",
      rows: [
        ["The person you hope to meet", draft.preferences],
        ["Non-negotiables", draft.nonNegotiables]
      ]
    },
    {
      step: 5,
      title: "Consent",
      rows: [
        ["Required confirmations", "Age, truthfulness, terms, privacy, and conduct confirmed"],
        ["Optional marketing", draft.marketingOptIn ? "Selected" : "Not selected"]
      ]
    }
  ];

  return (
    <div className="review-list">
      <p className="review-intro">
        Check each section before completing the preview. In the live application, you can
        return to any section and make changes before submitting.
      </p>
      {sections.map((section) => (
        <section className="review-section" key={section.title} aria-labelledby={`review-section-${section.step}`}>
          <div className="review-section-head">
            <h3 id={`review-section-${section.step}`}>{section.title}</h3>
            <button type="button" className="review-edit" onClick={() => onEdit(section.step)}>
              Edit <span className="visually-hidden">{section.title}</span>
            </button>
          </div>
          <dl>
            {section.rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <p className="notice">
        Nothing is submitted in private preview. When applications open, submission will send
        the information securely for human review.
      </p>
    </div>
  );
}
