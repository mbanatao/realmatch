/**
 * Dependency-free, typed validation for the launch waitlist. Pure functions so
 * the same rules run client-side (instant feedback) and server-side (trust).
 * Kept intentionally tiny: the whole point of the waitlist is low friction, so
 * only a name and a valid email are required.
 */

export type WaitlistDraft = {
  fullName: string;
  email: string;
  lookingFor: string;
  marketingConsent: boolean;
};

export type WaitlistErrors = Partial<Record<keyof WaitlistDraft, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LOOKING_FOR_MAX = 500;

export function validateWaitlist(draft: WaitlistDraft): WaitlistErrors {
  const errors: WaitlistErrors = {};

  if (draft.fullName.trim().length === 0) {
    errors.fullName = "Please enter your name.";
  } else if (draft.fullName.trim().length > 200) {
    errors.fullName = "Please keep this under 200 characters.";
  }

  if (draft.email.trim().length === 0) {
    errors.email = "Please enter your email address.";
  } else if (!EMAIL_PATTERN.test(draft.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }

  if (draft.lookingFor.trim().length > LOOKING_FOR_MAX) {
    errors.lookingFor = `Please keep this under ${LOOKING_FOR_MAX} characters.`;
  }

  return errors;
}

/** Converts untrusted JSON into the exact validation contract, or null. */
export function parseWaitlistInput(input: unknown): WaitlistDraft | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const source = input as Record<string, unknown>;

  if (typeof source.fullName !== "string") return null;
  if (typeof source.email !== "string") return null;
  const lookingFor = typeof source.lookingFor === "string" ? source.lookingFor : "";
  const marketingConsent = source.marketingConsent === true;

  return {
    fullName: source.fullName,
    email: source.email,
    lookingFor,
    marketingConsent
  };
}

export function normalizedWaitlist(draft: WaitlistDraft): WaitlistDraft {
  return {
    fullName: draft.fullName.trim(),
    email: draft.email.trim().toLowerCase(),
    lookingFor: draft.lookingFor.trim(),
    marketingConsent: draft.marketingConsent
  };
}
