import type { MetadataRoute } from "next";
import { DOCS } from "@/lib/docs";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/launches", "/launches/demo", "/create", "/how-it-works", "/security", "/verify", "/portfolio", "/developers", "/docs", "/docs/roadmap", ...DOCS.map((d) => `/docs/${d.slug}`)];
  return paths.map((p) => ({ url: `${SITE}${p}` }));
}
