"use client";

import { track } from "@vercel/analytics/react";
import type { AnalyticsEventName, AnalyticsEventProps } from "./events";

/**
 * Thin, safe wrapper over Vercel Analytics `track`. Centralising it means the
 * whole site reports events the same way, and swapping or adding an analytics
 * provider later (e.g. PostHog) is a one-file change.
 *
 * It never throws: analytics must never break a user action such as following
 * a link or submitting the application preview.
 */
export function trackEvent(
  name: AnalyticsEventName,
  props?: AnalyticsEventProps
): void {
  try {
    track(name, props);
  } catch {
    // Swallow: a failed measurement must not affect the user's journey.
  }
}
