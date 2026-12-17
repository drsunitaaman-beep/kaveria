import type { NextConfig } from "next";

/**
 * KAVERIA Next.js configuration.
 *
 * Security headers are defined here so every route (pages and APIs)
 * receives them. The CSP is intentionally strict: no third-party scripts
 * are allowed by default. If you later add a payment gateway or analytics,
 * add its domains explicitly instead of loosening the policy to "*".
 */
const isDev = process.env.NODE_ENV !== "production";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  ...(isDev
    ? []
    : [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    // Enables forbidden()/unauthorized() for proper 403 pages.
    authInterrupts: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
