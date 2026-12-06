import type { Metadata } from "next";
import { Suspense } from "react";
import { SchemeBrowser } from "@/components/SchemeBrowser";
import { getAllSchemes } from "@/lib/community";
import { COLORS, SCHEMES, STYLES, factionList, toCard } from "@/lib/data";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "All Dawn of War 4 Army Painter Codes — Search & Filter",
  description: `Search ${SCHEMES.length}+ Dawn of War 4 Army Painter codes by faction, color, style and painter mode. Screenshots for every scheme — copy any code in one click.`,
  alternates: { canonical: "/schemes" },
};

export default async function BrowsePage() {
  const all = await getAllSchemes();
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <p className="font-display text-xs uppercase tracking-[0.3em] text-gold">Codex archive</p>
      <h1 className="mt-2 font-display text-4xl uppercase tracking-wide sm:text-5xl">Dawn of War 4 Army Painter codes</h1>
      <p className="mt-3 max-w-2xl text-ash">
        Search as you type, stack filters, and copy a code straight into the game. Hover a card and press{" "}
        <span className="kbd">C</span> to copy, <span className="kbd">1</span>–<span className="kbd">4</span> to filter
        factions.
      </p>
      <div className="mt-10">
        <Suspense fallback={<p className="text-ash">Loading schemes…</p>}>
          <SchemeBrowser
            schemes={all.map(toCard)}
            factions={factionList()}
            colorOptions={COLORS}
            styleOptions={STYLES}
            heading="Archive"
          />
        </Suspense>
      </div>
    </div>
  );
}
