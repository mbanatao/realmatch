"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics/track";
import type { AnalyticsEventName, AnalyticsEventProps } from "@/lib/analytics/events";

type TrackViewProps = {
  /** Named event fired once when this component mounts. */
  event: AnalyticsEventName;
  eventProps?: AnalyticsEventProps;
};

/**
 * Fires a single event when it mounts — use it to measure that a specific view
 * (e.g. the application preview, a confirmation screen) was actually reached.
 * Renders nothing.
 */
export function TrackView({ event, eventProps }: TrackViewProps) {
  useEffect(() => {
    trackEvent(event, eventProps);
    // Fire exactly once per mount; event identity is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
