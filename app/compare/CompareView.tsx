"use client";

import Fuse from "fuse.js";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { CopyCount } from "@/components/LiveCounts";
import { Avatar, FactionGlyph } from "@/components/SchemeCard";
import { UpvoteButton } from "@/components/UpvoteButton";
import { MAX_COMPARE, useCompare } from "@/components/useCompare";
import { hexToLab, matchScore } from "@/lib/color";
import { BADGES, type CardScheme } from "@/lib/constants";

export type CompareScheme = CardScheme & {
  factionName: string;
  accent: string;
  images: string[];
  description: string;
  sourceUrl: string | null;
};

// symmetric palette similarity: average of A→B and B→A coverage
const similarity = (a: string[], b: string[]) => {
  const A = a.filter(Boolean).map(hexToLab);
  const B = b.filter(Boolean).map(hexToLab);
  return Math.round((matchScore(A, B) + matchScore(B, A)) / 2);
};

export function CompareView({ selected, all }: { selected: CompareScheme[]; all: CardScheme[] }) {
  const router = useRouter();
  const { set } = useCompare();
  const [q, setQ] = useState("");

  // keep the tray in sync with what's on screen
  useEffect(() => {
    set(selected.map((s) => ({ slug: s.slug, name: s.name, image: s.image })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected.map((s) => s.slug).join()]);

  const go = (slugs: string[]) => router.replace(slugs.length ? `/compare?s=${slugs.map(encodeURIComponent).join(",")}` : "/compare", { scroll: false });
  const slugs = selected.map((s) => s.slug);

  const fuse = useMemo(() => new Fuse(all, { keys: ["name", "code", "subfaction", "byName"], threshold: 0.35, ignoreLocation: true }), [all]);
  const hits = q.trim() ? fuse.search(q.trim()).map((r) => r.item).filter((s) => !slugs.includes(s.slug)).slice(0, 6) : [];

  const pairs = useMemo(() => {
    const out: { a: CompareScheme; b: CompareScheme; score: number }[] = [];
    for (let i = 0; i < selected.length; i++)
      for (let j = i + 1; j < selected.length; j++) out.push({ a: selected[i], b: selected[j], score: similarity(selected[i].palette, selected[j].palette) });
    return out;
  }, [selected]);

  const rows: { label: string; value: (s: CompareScheme) => React.ReactNode; key?: (s: CompareScheme) => string }[] = [
    { label: "Faction", value: (s) => <span className="inline-flex items-center gap-1.5"><span style={{ color: s.accent }}><FactionGlyph slug={s.faction} className="size-3.5" /></span>{s.factionName}</span>, key: (s) => s.faction },
    { label: "Chapter / clan", value: (s) => s.subfaction ?? "—", key: (s) => s.subfaction ?? "" },
    { label: "Painter mode", value: (s) => (s.mode === "advanced" ? "Per unit (Advanced)" : "Whole army (Basic)"), key: (s) => s.mode },
    { label: "Lore", value: (s) => (s.lore === "canon" ? "Canon" : "Homebrew"), key: (s) => s.lore },
    {
      label: "Colors",
      value: (s) => (
        <div>
          <div className="flex h-3 gap-px">{s.palette.map((c, i) => <span key={i} className="flex-1" style={{ background: c, boxShadow: "inset 0 0 0 1px rgb(255 255 255 / .14)" }} />)}</div>
          <p className="mt-1.5 text-xs text-ash">{s.colors.join(", ") || "—"}</p>
        </div>
      ),
    },
    { label: "Style", value: (s) => s.styles.join(", ") || "—", key: (s) => s.styles.join() },
    { label: "Credit", value: (s) => <span className="inline-flex items-center gap-1.5">{s.badge && <span style={{ color: BADGES[s.badge].tone }}>{BADGES[s.badge].icon}</span>}<Avatar name={s.byName} src={s.avatar} className="size-4 text-[9px]" />{s.byName}</span> },
    { label: "Upvotes", value: (s) => <UpvoteButton code={s.code} upvotes={s.upvotes} compact /> },
    { label: "Copies", value: (s) => <CopyCount code={s.code} base={s.copies} compact={false} /> },
    { label: "Screenshots", value: (s) => s.shots },
    { label: "Added", value: (s) => new Date(s.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) },
  ];

  const cols = `minmax(110px,160px) repeat(${Math.max(selected.length, 1)}, minmax(220px, 1fr))`;

  return (
    <div>
      {/* add schemes */}
      {selected.length < MAX_COMPARE && (
        <div className="relative mb-8 max-w-xl">
          <label htmlFor="cmp-q" className="mb-1.5 block font-mono text-[11px] uppercase tracking-widest text-ash">
            Add a scheme ({selected.length}/{MAX_COMPARE})
          </label>
          <input
            id="cmp-q"
            data-search
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, chapter, painter or code…"
            className="w-full border border-rivet bg-hull px-4 py-3 focus:border-gold focus:outline-none"
            autoComplete="off"
          />
          {hits.length > 0 && (
            <ul className="absolute inset-x-0 top-full z-30 mt-1 divide-y divide-rivet border border-rivet bg-hull shadow-2xl" role="listbox">
              {hits.map((h) => (
                <li key={h.slug}>
                  <button
                    type="button"
                    onClick={() => {
                      setQ("");
                      go([...slugs, h.slug]);
                    }}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-plate"
                  >
                    {h.image ? (
                      <Image src={h.image} alt="" width={40} height={40} className="size-10 object-cover" />
                    ) : (
                      <span className="size-10 bg-plate" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display uppercase">{h.name}</span>
                      <span className="block truncate text-xs text-ash">{h.byline}</span>
                    </span>
                    <span className="font-mono text-xs text-gold">{h.code}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {selected.length === 0 ? (
        <div className="hud p-10 text-center">
          <p className="font-display text-2xl uppercase">Nothing to compare yet</p>
          <p className="mt-2 text-ash">Search above, or press ⇄ on any scheme card in the archive.</p>
          <Link href="/schemes" className="mt-5 inline-block bg-gold px-5 py-2.5 font-display uppercase tracking-widest text-void hover:bg-gold-bright">
            Browse schemes
          </Link>
        </div>
      ) : (
        <>
          {pairs.length > 0 && (
            <section aria-label="Palette similarity" className="mb-6 flex flex-wrap gap-3">
              {pairs.map(({ a, b, score }) => (
                <p key={a.slug + b.slug} className="hud flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="max-w-36 truncate">{a.name}</span>
                  <span aria-hidden className="text-ash">⇄</span>
                  <span className="max-w-36 truncate">{b.name}</span>
                  <span
                    className="font-mono font-bold"
                    style={{ color: score >= 80 ? "var(--color-toxic)" : score >= 55 ? "var(--color-gold-bright)" : "var(--color-ash)" }}
                  >
                    {score}% similar
                  </span>
                </p>
              ))}
            </section>
          )}

          <div className="overflow-x-auto pb-2">
            <div className="grid min-w-max gap-px bg-rivet ring-1 ring-rivet" style={{ gridTemplateColumns: cols }} role="table" aria-label="Scheme comparison">
              {/* header row: screenshots + names + codes */}
              <div className="bg-void" role="columnheader" />
              {selected.map((s) => (
                <div key={s.slug} className="relative bg-hull" role="columnheader">
                  <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: s.accent }} />
                  <div className="relative aspect-[4/3] bg-void">
                    {s.image ? (
                      <Image src={s.image} alt={`${s.name} screenshot`} fill sizes="360px" className="object-cover" />
                    ) : (
                      <div className="grid h-full place-items-center text-xs text-ash">No screenshot</div>
                    )}
                    <button
                      type="button"
                      onClick={() => go(slugs.filter((x) => x !== s.slug))}
                      aria-label={`Remove ${s.name} from compare`}
                      className="absolute right-2 top-2 grid size-8 place-items-center bg-void/80 hover:bg-blood"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="space-y-2 p-3 pl-4">
                    <Link href={`/schemes/${s.slug}`} className="block font-display text-xl uppercase leading-tight hover:text-gold-bright">
                      {s.name}
                    </Link>
                    <CopyButton code={s.code} name={s.name} variant="command" />
                  </div>
                </div>
              ))}

              {rows.map((r) => {
                const differs = r.key ? new Set(selected.map(r.key)).size > 1 : false;
                return (
                  <div key={r.label} className="contents" role="row">
                    <div className="flex items-start gap-1.5 bg-void px-3 py-3 font-mono text-[11px] uppercase tracking-widest text-ash" role="rowheader">
                      {r.label}
                      {differs && <span className="text-gold" title="Differs between schemes">●</span>}
                    </div>
                    {selected.map((s) => (
                      <div key={s.slug} className="bg-hull px-4 py-3 text-sm" role="cell">
                        {r.value(s)}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-ash">
            <span className="text-gold">●</span> marks rows where the schemes differ
          </p>
        </>
      )}
    </div>
  );
}
