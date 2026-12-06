import type { Metadata } from "next";
import { Suspense } from "react";
import { getAllSchemes } from "@/lib/community";
import { factionList, toCard } from "@/lib/data";
import { ColorMatch } from "./ColorMatch";

export const metadata: Metadata = {
  title: "Color Match — Find Dawn of War 4 Schemes by Color or Screenshot",
  description:
    "Pick colors or paste any screenshot and find the Dawn of War 4 Army Painter schemes that match it, ranked by perceptual color distance (CIEDE2000).",
  alternates: { canonical: "/match" },
};

export const revalidate = 300;

export default async function MatchPage() {
  const all = await getAllSchemes();
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <p className="font-display text-xs uppercase tracking-[0.3em] text-gold">Auspex scan</p>
      <h1 className="mt-2 font-display text-4xl uppercase tracking-wide sm:text-5xl">Color Match</h1>
      <p className="mt-3 max-w-2xl text-ash">
        Pick colors or paste a screenshot of any army and get every scheme ranked by how close it looks. Matching uses the
        CIEDE2000 color difference in CIELAB space, the same standard the print and paint industries use.
      </p>
      <div className="mt-10">
        <Suspense fallback={<p className="text-ash">Loading…</p>}>
          <ColorMatch schemes={all.map(toCard)} factions={factionList()} />
        </Suspense>
      </div>
    </div>
  );
}
