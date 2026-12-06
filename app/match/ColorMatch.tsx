"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SchemeCard } from "@/components/SchemeCard";
import { COLOR_HEX, factionOf, type CardScheme } from "@/lib/constants";
import { extractPalette, hexToLab, imagePixels, matchScore, paintColors } from "@/lib/color";

const MAX = 4;
const NAMED = Object.entries(COLOR_HEX).filter(([n]) => n !== "Gray");

export function ColorMatch({ schemes, factions }: { schemes: CardScheme[]; factions: string[] }) {
  const params = useSearchParams();
  const [query, setQuery] = useState<string[]>(
    (params.get("c") ?? "").split(",").filter((h) => /^[0-9a-f]{6}$/i.test(h)).map((h) => `#${h.toLowerCase()}`).slice(0, MAX),
  );
  const [faction, setFaction] = useState(params.get("faction") ?? "");
  const [shot, setShot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [limit, setLimit] = useState(24);

  // Precompute every scheme's palette in CIELAB once
  const labs = useMemo(() => schemes.map((s) => s.palette.filter(Boolean).map(hexToLab)), [schemes]);

  const results = useMemo(() => {
    if (!query.length) return [];
    const q = query.map(hexToLab);
    return schemes
      .map((s, i) => ({ s, score: matchScore(q, labs[i]) }))
      .filter((r) => !faction || r.s.faction === faction)
      .sort((a, b) => b.score - a.score || b.s.copies - a.s.copies);
  }, [query, schemes, labs, faction]);

  // shareable URL: /match?c=a51d1d,c9a227
  useEffect(() => {
    const p = new URLSearchParams();
    if (query.length) p.set("c", query.map((h) => h.slice(1)).join(","));
    if (faction) p.set("faction", faction);
    window.history.replaceState(null, "", p.toString() ? `?${p}` : location.pathname);
    setLimit(24);
  }, [query, faction]);

  const fromImage = async (file: Blob) => {
    setBusy(true);
    try {
      setShot(URL.createObjectURL(file));
      const pal = extractPalette(await imagePixels(file), 5);
      setQuery(paintColors(pal, 3).map((c) => c.hex));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"))?.getAsFile();
      if (f) {
        e.preventDefault();
        fromImage(f);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  const add = (hex: string) => setQuery((q) => (q.includes(hex) || q.length >= MAX ? q : [...q, hex]));

  return (
    <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
      <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <section className="hud p-5" aria-labelledby="q-h">
          <h2 id="q-h" className="font-display text-xs uppercase tracking-[0.25em] text-gold">Your colors</h2>
          <ul className="mt-3 flex min-h-12 flex-wrap gap-2" aria-live="polite">
            {query.length === 0 && <li className="text-sm text-ash">Pick up to {MAX} colors below, or paste a screenshot.</li>}
            {query.map((h, i) => (
              <li key={h} className="flex items-center gap-1.5 border border-rivet bg-void py-1 pl-1 pr-2">
                <label className="relative size-8 cursor-pointer" title="Fine-tune">
                  <span className="block size-8 border border-white/20" style={{ background: h }} />
                  <input
                    type="color"
                    value={h}
                    onChange={(e) => setQuery((q) => q.map((x, j) => (j === i ? e.target.value : x)))}
                    className="absolute inset-0 cursor-pointer opacity-0"
                    aria-label={`Adjust color ${i + 1}`}
                  />
                </label>
                <span className="font-mono text-xs uppercase">{h}</span>
                <button type="button" onClick={() => setQuery((q) => q.filter((x) => x !== h))} aria-label={`Remove ${h}`} className="text-ash hover:text-blood">
                  ✕
                </button>
              </li>
            ))}
          </ul>
          {query.length > 0 && (
            <button type="button" onClick={() => { setQuery([]); setShot(null); }} className="mt-3 text-sm text-blood hover:underline">
              Clear
            </button>
          )}
        </section>

        <section className="hud p-5" aria-labelledby="pick-h">
          <h2 id="pick-h" className="font-display text-xs uppercase tracking-[0.25em] text-gold">Add a color</h2>
          <div className="mt-3 grid grid-cols-8 gap-1.5">
            {NAMED.map(([n, h]) => (
              <button
                key={n}
                type="button"
                title={n}
                aria-label={`Add ${n}`}
                onClick={() => add(h)}
                className="aspect-square border-2 border-rivet hover:scale-110 hover:border-gold-bright"
                style={{ background: h }}
              />
            ))}
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-ash hover:text-parchment">
            <input type="color" className="size-8 cursor-pointer border-0 bg-transparent" onChange={(e) => add(e.target.value)} aria-label="Custom color" />
            Any custom color
          </label>
        </section>

        <section className="hud p-5" aria-labelledby="img-h">
          <h2 id="img-h" className="font-display text-xs uppercase tracking-[0.25em] text-gold">Match a screenshot</h2>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f?.type.startsWith("image/")) fromImage(f);
            }}
            className="mt-3 flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1 border-2 border-dashed border-rivet p-3 text-center text-sm text-ash hover:border-gold"
          >
            {shot ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shot} alt="Your screenshot" className="max-h-32 object-contain" />
            ) : (
              <>
                <span className="font-display uppercase tracking-widest text-parchment">Paste or drop an image</span>
                <span>
                  <span className="kbd">Ctrl</span>+<span className="kbd">V</span> · any army, artwork or miniature photo
                </span>
              </>
            )}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && fromImage(e.target.files[0])} />
          </label>
          {busy && <p className="mt-2 text-xs text-ash">Analyzing colors…</p>}
          <p className="mt-2 text-xs text-ash">Runs in your browser — the image is never uploaded.</p>
        </section>
      </aside>

      <div>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setFaction("")} aria-pressed={!faction}
            className={`border px-3 py-1.5 text-sm ${!faction ? "border-gold bg-gold text-void" : "border-rivet text-ash hover:text-parchment"}`}>
            All factions
          </button>
          {factions.map((f) => (
            <button key={f} type="button" onClick={() => setFaction(f)} aria-pressed={faction === f}
              className={`border px-3 py-1.5 text-sm ${faction === f ? "border-gold bg-gold text-void" : "border-rivet text-ash hover:text-parchment"}`}>
              {factionOf(f).name}
            </button>
          ))}
        </div>

        {!query.length ? (
          <div className="hud grid min-h-80 place-items-center p-10 text-center">
            <div>
              <p className="font-display text-2xl uppercase">Pick colors to find matching schemes</p>
              <p className="mt-2 text-ash">Try red + gold, or paste a screenshot of an army you like.</p>
              <div className="mt-5 flex justify-center gap-2">
                {[["#a51d1d", "#c9a227"], ["#1f4fa8", "#f1f1ec"], ["#2e7d32", "#141414"]].map((pair) => (
                  <button key={pair.join()} type="button" onClick={() => setQuery(pair)} className="flex border border-rivet p-1 hover:border-gold" aria-label={`Try ${pair.join(" and ")}`}>
                    {pair.map((h) => <span key={h} className="size-7" style={{ background: h }} />)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-ash" aria-live="polite">Best matches out of {results.length} schemes</p>
            <ol className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {results.slice(0, limit).map(({ s, score }, i) => (
                <li key={s.slug} className="relative pt-3">
                  <span
                    className="absolute right-3 top-0 z-30 border px-2 py-0.5 font-mono text-xs font-bold"
                    style={{
                      background: score >= 80 ? "var(--color-toxic)" : score >= 60 ? "var(--color-gold)" : "var(--color-plate)",
                      color: score >= 60 ? "var(--color-void)" : "var(--color-parchment)",
                      borderColor: "transparent",
                    }}
                  >
                    {score}% match
                  </span>
                  <SchemeCard scheme={s} priority={i < 3} />
                </li>
              ))}
            </ol>
            {limit < results.length && (
              <div className="mt-8 text-center">
                <button type="button" onClick={() => setLimit((l) => l + 24)} className="border border-gold/60 px-6 py-3 font-display uppercase tracking-widest text-gold-bright hover:bg-gold hover:text-void">
                  Show more
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
