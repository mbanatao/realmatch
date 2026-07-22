import { hasRuntimeSettings } from "@/lib/env";
import { serviceConfig } from "@/lib/config/site";
import { WaitlistForm } from "@/components/marketing/WaitlistForm";
import { TrackView } from "@/components/analytics/TrackView";
import { AnalyticsEvent } from "@/lib/analytics/events";

/**
 * Launch waitlist band. During preview the site cannot take applications, so
 * this is the primary way to capture interested visitors instead of losing
 * them. It is deliberately only rendered when the waitlist flag is on AND
 * Supabase is configured — so it never shows a form that cannot store a signup.
 */
export function WaitlistSection() {
  if (!serviceConfig.waitlistEnabled || !hasRuntimeSettings("supabase")) {
    return null;
  }

  const preview = serviceConfig.status === "preview";

  return (
    <section className="section section-deep" id="waitlist">
      <TrackView event={AnalyticsEvent.WaitlistView} />
      <div className="wrap waitlist-grid">
        <div>
          <p className="eyebrow">Be first</p>
          <h2>{preview ? "Get early access when we open." : "Join the waitlist."}</h2>
          <p className="lede" style={{ marginTop: 18 }}>
            {preview
              ? "Applications are not open yet. Leave your name and we will email you the moment they are — before we open to everyone else."
              : "Places are limited. Leave your details and we will be in touch as spaces become available."}
          </p>
          <ul className="hero-points" style={{ marginTop: 24 }}>
            <li>Free to join</li>
            <li>No obligation</li>
            <li>Email used only to notify you</li>
          </ul>
        </div>
        <div className="waitlist-card">
          <WaitlistForm />
        </div>
      </div>
    </section>
  );
}
