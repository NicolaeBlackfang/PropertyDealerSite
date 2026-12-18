import type { MetadataRoute } from "next";
import { loadSettings } from "@backend/server/data";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const settings = loadSettings();
  const base = (settings.siteUrl || "http://localhost:3000").replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/", "/account", "/signin", "/signup", "/forgot-password", "/reset-password"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
