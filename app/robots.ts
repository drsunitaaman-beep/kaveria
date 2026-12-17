import type { MetadataRoute } from "next";

const PRIVATE_PATHS = [
  "/dashboard",
  "/billing",
  "/sales",
  "/inventory",
  "/customers",
  "/orders",
  "/suppliers",
  "/expenses",
  "/payments",
  "/reports",
  "/staff",
  "/tasks",
  "/assistant",
  "/notifications",
  "/subscription",
  "/settings",
  "/onboarding",
  "/accept-invite",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/api/",
];

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: PRIVATE_PATHS,
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
