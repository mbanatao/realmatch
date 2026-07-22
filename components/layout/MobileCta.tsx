"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/analytics/track";
import { AnalyticsEvent } from "@/lib/analytics/events";
import { serviceConfig } from "@/lib/config/site";

// Pages where a persistent apply bar would be redundant or intrusive.
const HIDDEN_PREFIXES = ["/apply", "/admin", "/staff"];

/**
 * A sticky bottom bar on small screens that keeps the primary action one tap
 * away as the visitor scrolls. Hidden on desktop and on the apply/admin/staff
 * routes. Purely additive — it never blocks content (the body reserves space
 * for it on mobile in globals.css).
 */
export function MobileCta() {
  const pathname = usePathname();
  if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }

  const label = serviceConfig.applicationsEnabled ? "Apply privately" : "View application preview";

  return (
    <div className="mobile-cta">
      <Link
        className="button primary"
        href="/apply"
        onClick={() => trackEvent(AnalyticsEvent.HeaderApplyClick, { location: "mobile_sticky" })}
      >
        {label}
      </Link>
    </div>
  );
}
