import type { MetadataRoute } from "next";
import { coins, meta } from "../lib/data";
import { SCORED_QUESTIONS } from "../lib/questions";
import { SITE_URL } from "../lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    ...SCORED_QUESTIONS.map((q) => `/q/${q.slug}`),
    "/about",
    ...coins.map((c) => `/coin/${encodeURIComponent(c.ticker)}`),
  ];
  return paths.map((path) => ({ url: `${SITE_URL}${path}`, lastModified: meta.updatedAt, changeFrequency: "weekly" }));
}
