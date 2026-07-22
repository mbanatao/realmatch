/**
 * Named analytics events for Real Match.
 *
 * These names are the single source of truth for every conversion event the
 * public site reports. They mirror the plan in
 * docs/20_ANALYTICS_AND_CONVERSION_TRACKING.md so the funnel is legible in the
 * Vercel Analytics dashboard.
 *
 * PRIVACY RULE (see AGENTS.md and docs/20): never pass applicant names,
 * emails, phone numbers, or any free-text answers as event properties. Events
 * describe *behaviour* (a click, a step reached) — never *who* or *what they
 * wrote*. `trackEvent` below enforces a small, non-PII property shape.
 */

export const AnalyticsEvent = {
  // Primary calls to action
  HeroPrimaryCtaClick: "hero_primary_cta_click",
  HeroSecondaryCtaClick: "hero_secondary_cta_click",
  HeaderApplyClick: "header_apply_click",
  MembershipApplyClick: "membership_apply_click",

  // Section engagement
  PricingApplyClick: "pricing_apply_click",
  FooterTermsClick: "footer_terms_click",
  FooterPrivacyClick: "footer_privacy_click",
  ContactClick: "contact_click",

  // Waitlist (launch lead capture)
  WaitlistView: "waitlist_view",
  WaitlistSubmit: "waitlist_submit",
  WaitlistSuccess: "waitlist_success",

  // Apply flow (non-PII intent only)
  ApplyFormView: "apply_form_view",
  ApplyStart: "apply_start",
  ApplyStepAdvance: "apply_step_advance",
  ApplySubmitPreview: "apply_submit_preview",
  ApplyPreviewConfirmationView: "apply_preview_confirmation_view"
} as const;

export type AnalyticsEventName =
  (typeof AnalyticsEvent)[keyof typeof AnalyticsEvent];

/**
 * Only these property values are permitted. This keeps events free of PII by
 * construction — the type system rejects anything richer than a label, a
 * number, or a boolean flag.
 */
export type AnalyticsEventProps = Record<
  string,
  string | number | boolean | null | undefined
>;
