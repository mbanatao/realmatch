const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "img-src 'self' data: https:",
      "font-src 'self' data: https:",
      "style-src 'self' 'unsafe-inline'",
      // Next.js emits inline bootstrap data for App Router hydration. Without
      // either a per-request nonce or this allowance, client controls render
      // but never become interactive. The site remains statically cacheable;
      // moving to a nonce-based policy would force dynamic rendering.
      "script-src 'self' 'unsafe-inline'",
      "connect-src 'self' https://*.supabase.co https://api-m.sandbox.paypal.com https://api-m.paypal.com",
      "object-src 'none'",
      "upgrade-insecure-requests"
    ].join("; ")
  },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" }
];

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  }
};

module.exports = nextConfig;
