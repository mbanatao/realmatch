import "server-only";

type RequiredRuntimeSetting =
  | "supabase"
  | "applicationIntake"
  | "paypal"
  | "paypalWebhook";

function nonEmpty(value: string | undefined) {
  return Boolean(value && value.trim().length > 0);
}

/**
 * The browser-safe Supabase key. The official Supabase→Vercel integration
 * publishes this as NEXT_PUBLIC_SUPABASE_ANON_KEY, while newer setups and this
 * repo's .env.example use NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Both are the
 * same client-level key, so we accept either — preferring the publishable name.
 */
export function getSupabasePublishableKeyRaw(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function hasRuntimeSettings(setting: RequiredRuntimeSetting) {
  const supabase =
    nonEmpty(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    nonEmpty(getSupabasePublishableKeyRaw()) &&
    nonEmpty(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const applicationIntake =
    supabase &&
    nonEmpty(process.env.APPLICATION_HASH_SECRET) &&
    process.env.APPLICATION_HASH_SECRET!.trim().length >= 32;
  const paypal =
    nonEmpty(process.env.PAYPAL_CLIENT_ID) &&
    nonEmpty(process.env.PAYPAL_CLIENT_SECRET) &&
    (process.env.PAYPAL_ENVIRONMENT === "sandbox" || process.env.PAYPAL_ENVIRONMENT === "live");

  if (setting === "supabase") return supabase;
  if (setting === "applicationIntake") return applicationIntake;
  if (setting === "paypal") return paypal;
  return paypal && nonEmpty(process.env.PAYPAL_WEBHOOK_ID);
}

export function requireRuntimeSettings(setting: RequiredRuntimeSetting) {
  if (!hasRuntimeSettings(setting)) {
    throw new Error(`Required ${setting} environment settings are not configured.`);
  }
}

export function getSupabaseUrl() {
  if (!nonEmpty(process.env.NEXT_PUBLIC_SUPABASE_URL)) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not configured.");
  }
  return process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "");
}

export function getSupabasePublishableKey() {
  const key = getSupabasePublishableKeyRaw();
  if (!nonEmpty(key)) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) is not configured."
    );
  }
  return key!;
}

export function getSupabaseServiceRoleKey() {
  requireRuntimeSettings("supabase");
  return process.env.SUPABASE_SERVICE_ROLE_KEY!;
}

export function getApplicationHashSecret() {
  requireRuntimeSettings("applicationIntake");
  return process.env.APPLICATION_HASH_SECRET!;
}
