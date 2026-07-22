"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { trackEvent } from "@/lib/analytics/track";
import type { AnalyticsEventName, AnalyticsEventProps } from "@/lib/analytics/events";

type TrackedLinkProps = ComponentProps<typeof Link> & {
  /** Named event fired when this link is clicked. */
  event: AnalyticsEventName;
  /** Optional non-PII properties (e.g. { location: "hero" }). */
  eventProps?: AnalyticsEventProps;
};

/**
 * A drop-in replacement for next/link that reports a named conversion event
 * when clicked. Navigation is never blocked by measurement.
 */
export function TrackedLink({
  event,
  eventProps,
  onClick,
  ...linkProps
}: TrackedLinkProps) {
  return (
    <Link
      {...linkProps}
      onClick={(e) => {
        trackEvent(event, eventProps);
        onClick?.(e);
      }}
    />
  );
}
