import type { Metadata } from "next";
import Link from "next/link";
import { PAINTERS, painterStats } from "@/lib/data";

export const metadata: Metadata = {
  title: "Community Painters & Leaderboard",
  description: "Leaderboard of Dawn of War 4 Army Painter creators, ranked by how often their scheme codes get copied.",
  alternates: { canonical: "/painters" },
};

const fmt = new Intl.NumberFormat("en");

export default function PaintersPage() {
  const ranked = PAINTERS.map((p) => ({ ...p, ...painterStats(p.slug) })).sort((a, b) => b.copies - a.copies)
    .slice(0, 100);
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <p className="font-display text-xs uppercase tracking-[0.3em] text-gold">Leaderboard</p>
      <h1 className="mt-2 font-display text-5xl uppercase tracking-wide">Painters</h1>
      <p className="mt-3 text-ash">The painters behind the library, ranked by how often their codes get copied.</p>

      <ol className="mt-10 divide-y divide-rivet border border-rivet bg-hull">
        {ranked.map((p, i) => (
          <li key={p.slug}>
            <Link
              href={`/painters/${p.slug}`}
              className="grid grid-cols-[3rem_1fr_auto] items-center gap-4 px-5 py-4 transition hover:bg-plate"
            >
              <span className={`font-display text-2xl ${i < 3 ? "text-gold-bright" : "text-ash"}`}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>
                <span className="block font-display text-lg uppercase tracking-wide">{p.name}</span>
                <span className="text-sm text-ash">{p.bio || `Painting since ${new Date(p.joined).toLocaleDateString("en-US", { month: "short", year: "numeric" })}`}</span>
              </span>
              <span className="text-right">
                <span className="block font-display text-xl">{fmt.format(p.copies)}</span>
                <span className="text-xs uppercase tracking-widest text-ash">{p.schemes} schemes</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
