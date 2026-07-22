import { hero } from "@/content/site";
import { ImageSlot } from "@/components/marketing/ImageSlot";
import { TrackedLink } from "@/components/analytics/TrackedLink";
import { AnalyticsEvent } from "@/lib/analytics/events";
import { serviceConfig } from "@/lib/config/site";

export function Hero() {
  const isOperating = serviceConfig.applicationsEnabled;
  const points = isOperating
    ? hero.trustPoints
    : ["Private process by design", "Planned mutual approval", "Planned human review"];
  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">{hero.eyebrow}</p>
          <h1>{hero.headline}</h1>
          <p className="lede">{hero.body}</p>
          <div className="hero-actions">
            <TrackedLink
              className="button primary"
              href="/apply"
              event={AnalyticsEvent.HeroPrimaryCtaClick}
              eventProps={{ operating: isOperating }}
            >
              {isOperating ? hero.primaryCta : "View application preview"}
            </TrackedLink>
            <TrackedLink
              className="button secondary"
              href="/how-it-works"
              event={AnalyticsEvent.HeroSecondaryCtaClick}
            >
              {hero.secondaryCta}
            </TrackedLink>
          </div>
          <ul className="hero-points">
            {points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
        <ImageSlot
          requirement="Hero editorial relationship image — two adults in warm, natural conversation; candid, unstaged, no direct camera gaze."
          ratio="portrait"
          priority
        />
      </div>
    </section>
  );
}
