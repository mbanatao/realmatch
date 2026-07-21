import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

test("the production CSP permits the inline Next.js bootstrap needed for hydration", () => {
  const config = readFileSync(resolve(process.cwd(), "next.config.js"), "utf8");
  assert.match(config, /script-src 'self' 'unsafe-inline'/);
});

test("the privacy notice no longer claims analytics are absent", () => {
  const privacyPage = readFileSync(resolve(process.cwd(), "app/privacy/page.tsx"), "utf8");
  assert.equal(privacyPage.includes("sets no analytics or tracking scripts"), false);
  assert.match(privacyPage, /webAnalyticsProvider/);
});
