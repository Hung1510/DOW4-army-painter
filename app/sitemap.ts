import type { MetadataRoute } from "next";
import { PAINTERS, SCHEMES, factionList, schemeHref, subfactionsOf } from "@/lib/data";
import { absoluteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/schemes"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/match"), changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/guide"), changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/requests"), lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: absoluteUrl("/painters"), changeFrequency: "weekly", priority: 0.5 },
    { url: absoluteUrl("/submit"), changeFrequency: "yearly", priority: 0.4 },
    { url: absoluteUrl("/stats"), changeFrequency: "daily", priority: 0.2 },
    ...factionList().map((f) => ({
      url: absoluteUrl(`/factions/${f}`),
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.85,
    })),
    ...factionList().flatMap((f) =>
      subfactionsOf(f).map((x) => ({
        url: absoluteUrl(`/factions/${f}/${x.slug}`),
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.75,
      })),
    ),
    ...SCHEMES.map((s) => ({
      url: absoluteUrl(schemeHref(s)),
      lastModified: new Date(s.createdAt),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...PAINTERS.map((p) => ({ url: absoluteUrl(`/painters/${p.slug}`), changeFrequency: "weekly" as const, priority: 0.4 })),
  ];
}
