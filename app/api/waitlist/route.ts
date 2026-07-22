import { NextResponse } from "next/server";
import { serviceConfig } from "@/lib/config/site";
import { hasRuntimeSettings } from "@/lib/env";
import { addWaitlistSignup } from "@/lib/waitlist/server";
import { requestClientKey, takeRateLimit } from "@/lib/security/rate-limit";
import { readJsonWithinLimit, RequestBodyTooLargeError } from "@/lib/security/request";
import { parseWaitlistInput, validateWaitlist } from "@/lib/validation/waitlist";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!serviceConfig.waitlistEnabled || !hasRuntimeSettings("supabase")) {
    return NextResponse.json({ error: "The waitlist is not open yet." }, { status: 503 });
  }

  const limit = takeRateLimit(`${requestClientKey(request.headers)}:waitlist`, 5);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Please wait a moment before trying again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  let payload: unknown;
  try {
    payload = await readJsonWithinLimit(request, 8_000);
  } catch (error) {
    const tooLarge = error instanceof RequestBodyTooLargeError;
    return NextResponse.json(
      { error: tooLarge ? "This submission is too large." : "We could not read this submission." },
      { status: tooLarge ? 413 : 400 }
    );
  }

  const draft = parseWaitlistInput(payload);
  if (!draft) {
    return NextResponse.json({ error: "We could not read this submission." }, { status: 400 });
  }

  const errors = validateWaitlist(draft);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { error: "Please correct the highlighted fields.", fieldErrors: errors },
      { status: 422 }
    );
  }

  try {
    const result = await addWaitlistSignup(draft);
    return NextResponse.json({ ok: true, duplicate: result.duplicate }, { status: 201 });
  } catch {
    // Never expose database/provider errors that could contain personal data.
    return NextResponse.json(
      { error: "We could not add you just now. Please try again shortly." },
      { status: 503 }
    );
  }
}
