import type { MetadataRoute } from "next";
import { loadProperties, loadSettings } from "@backend/server/data";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const settings = loadSettings();
  const base = (settings.siteUrl || "http://localhost:3000").replace(/\/$/, "");
  const now = new Date();

  const staticPages = ["/", "/properties", "/services", "/about", "/contact", "/compare"].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "/" ? 1 : 0.7,
  }));

  const properties = loadProperties()
    .filter((property) => property.status !== "hidden")
    .map((property) => ({
      url: `${base}/properties/${property.slug}`,
      lastModified: new Date(property.updatedAt || property.createdAt || now),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));

  return [...staticPages, ...properties];
}
