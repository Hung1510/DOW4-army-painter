import type { Metadata } from "next";
import { Suspense } from "react";
import { getAllSchemes } from "@/lib/community";
import { factionOf, toCard } from "@/lib/data";
import { CompareView, type CompareScheme } from "./CompareView";

export const metadata: Metadata = {
  title: "Compare Dawn of War 4 Schemes Side by Side",
  description: "Put up to three Dawn of War 4 Army Painter schemes side by side — screenshots, codes, colors and palette similarity.",
  alternates: { canonical: "/compare" },
  robots: { index: false, follow: true }, // query-string variants shouldn't be indexed
};

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const slugs = ((await searchParams).s ?? "").split(",").filter(Boolean).slice(0, 3);
  const all = await getAllSchemes();
  const bySlug = new Map(all.map((s) => [s.slug, s]));
  const selected: CompareScheme[] = slugs
    .map((sl) => bySlug.get(sl))
    .filter((s): s is NonNullable<typeof s> => !!s)
    .map((s) => ({
      ...toCard(s),
      factionName: factionOf(s.faction).name,
      accent: factionOf(s.faction).accent,
      images: s.images.slice(0, 6),
      description: s.description,
      sourceUrl: s.sourceUrl,
    }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-gold">Tactical comparison</p>
      <h1 className="mt-2 font-display text-4xl uppercase tracking-wide sm:text-5xl">Compare schemes</h1>
      <p className="mt-3 max-w-2xl text-ash">
        Up to three schemes side by side. Palette similarity uses the CIEDE2000 color difference, so 100% means the colors
        look identical.
      </p>
      <div className="mt-10">
        <Suspense fallback={null}>
          <CompareView selected={selected} all={all.map(toCard)} />
        </Suspense>
      </div>
    </div>
  );
}
