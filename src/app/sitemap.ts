import type { MetadataRoute } from "next";
import { PRIVACY_READY, SITE_URL } from "@/lib/site-config";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "monthly", priority: 1 },
    ...(PRIVACY_READY ? [{ url: `${SITE_URL}/privacy`, changeFrequency: "yearly" as const, priority: 0.2 }] : []),
  ];
}
