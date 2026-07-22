import "server-only";

import { consentVersions } from "@/lib/config/site";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { SupabaseRequestError } from "@/lib/supabase/http";
import { WaitlistDraft, normalizedWaitlist } from "@/lib/validation/waitlist";

export type WaitlistResult = { added: boolean; duplicate: boolean };

/**
 * Stores a waitlist signup via the service role. A repeat email hits the
 * case-insensitive unique index and is reported as an idempotent success
 * (duplicate: true) — the visitor never sees an error for signing up twice.
 */
export async function addWaitlistSignup(draftInput: WaitlistDraft): Promise<WaitlistResult> {
  const draft = normalizedWaitlist(draftInput);
  const db = createSupabaseAdminClient();

  try {
    await db.insert("waitlist_signups", {
      full_name: draft.fullName,
      email: draft.email,
      looking_for: draft.lookingFor.length > 0 ? draft.lookingFor : null,
      marketing_consent: draft.marketingConsent,
      consent_version: consentVersions.waitlist,
      source: "site"
    });
    return { added: true, duplicate: false };
  } catch (error) {
    // PostgREST returns 409 for a unique-constraint violation (already listed).
    if (error instanceof SupabaseRequestError && error.status === 409) {
      return { added: false, duplicate: true };
    }
    throw error;
  }
}
