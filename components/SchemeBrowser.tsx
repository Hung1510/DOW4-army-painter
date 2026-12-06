"use client";

import Fuse from "fuse.js";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BADGES, COLOR_HEX, factionOf, type CardScheme } from "@/lib/constants";
import { SchemeCard } from "./SchemeCard";

type Sort = "popular" | "upvoted" | "newest";
const PAGE = 12;


const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export function SchemeBrowser({
  schemes,
  factions,
  colorOptions,
  styleOptions,
  lockedFaction,
  heading = "All schemes",
}: {
  schemes: CardScheme[];
  factions: string[];
  colorOptions: string[];
  styleOptions: string[];
  lockedFaction?: string;
  heading?: string;
}) {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [picked, setPicked] = useState<string[]>(
    params.get("faction")?.split(",").filter((f) => factions.includes(f)) ?? [],
  );
  const [badge, setBadge] = useState<"" | "creator" | "shared" | "bounty">("");
  const [colors, setColors] = useState<string[]>(params.get("color")?.split(",").filter(Boolean) ?? []);
  const [styles, setStyles] = useState<string[]>(params.get("style")?.split(",").filter(Boolean) ?? []);
  const [mode, setMode] = useState<"" | "basic" | "advanced">("");
  const [lore, setLore] = useState<"" | "canon" | "custom">("");
  const [sort, setSort] = useState<Sort>((params.get("sort") as Sort) || "popular");
  const [limit, setLimit] = useState(PAGE);
  const [panelOpen, setPanelOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // RTS hotkeys: 1-9 toggle a faction, 0 clears everything (global ones live in Hotkeys.tsx)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "0") return clearAll();
      const n = Number(e.key);
      if (!lockedFaction && n >= 1 && n <= factions.length) setPicked((x) => toggle(x, factions[n - 1]));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [factions, lockedFaction]);

  // Keep filters in the URL so results are shareable/bookmarkable
  useEffect(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (picked.length) p.set("faction", picked.join(","));
    if (colors.length) p.set("color", colors.join(","));
    if (styles.length) p.set("style", styles.join(","));
    if (sort !== "popular") p.set("sort", sort);
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
    setLimit(PAGE);
  }, [q, picked, colors, styles, sort, mode, lore, badge]);

  const fuse = useMemo(
    () =>
      new Fuse(
        schemes.map((s) => ({ ...s, factionName: factionOf(s.faction).name })),
        {
          keys: [
            { name: "name", weight: 3 },
            { name: "code", weight: 3 },
            { name: "subfaction", weight: 2 },
            { name: "byline", weight: 1.5 },
            { name: "factionName", weight: 1 },
            { name: "styles", weight: 1 },
            { name: "colors", weight: 1 },
            { name: "description", weight: 0.5 },
          ],
          threshold: 0.38,
          ignoreLocation: true,
        },
      ),
    [schemes],
  );

  const results = useMemo(() => {
    let list: CardScheme[] = q.trim() ? fuse.search(q.trim()).map((r) => r.item) : schemes;
    if (picked.length) list = list.filter((s) => picked.includes(s.faction));
    if (colors.length) list = list.filter((s) => colors.every((c) => s.colors.includes(c)));
    if (styles.length) list = list.filter((s) => styles.some((st) => s.styles.includes(st)));
    if (mode) list = list.filter((s) => s.mode === mode);
    if (lore) list = list.filter((s) => s.lore === lore);
    if (badge) list = list.filter((s) => s.badge === badge);
    if (!q.trim() || sort !== "popular") {
      list = [...list].sort((a, b) =>
        sort === "newest"
          ? b.createdAt.localeCompare(a.createdAt)
          : sort === "upvoted"
            ? b.upvotes - a.upvotes
            : b.copies - a.copies,
      );
    }
    return list;
  }, [q, fuse, schemes, picked, colors, styles, mode, lore, badge, sort]);
  const maxCopies = useMemo(() => Math.max(1, ...schemes.map((s) => s.copies)), [schemes]);

  const activeCount = picked.length + colors.length + styles.length + (mode ? 1 : 0) + (lore ? 1 : 0) + (badge ? 1 : 0);
  const clearAll = () => {
    setPicked([]); setColors([]); setStyles([]); setMode(""); setLore(""); setBadge(""); setQ("");
  };

  const Filters = (
    <div className="space-y-7">
      {!lockedFaction && (
        <fieldset>
          <legend className="mb-3 font-display text-xs uppercase tracking-[0.2em] text-gold">Faction</legend>
          <div className="space-y-1.5">
            {factions.map((f, i) => (
              <label key={f} className="flex cursor-pointer items-center gap-2.5 text-sm hover:text-gold-bright">
                <input
                  type="checkbox"
                  className="size-4 accent-[#d9a93a]"
                  checked={picked.includes(f)}
                  onChange={() => setPicked((x) => toggle(x, f))}
                />
                <span className="size-2.5" style={{ background: factionOf(f).accent }} aria-hidden />
                {factionOf(f).name}
                <span className="ml-auto flex items-center gap-2 text-xs text-ash">
                  {schemes.filter((s) => s.faction === f).length}
                  {i < 9 && <span className="kbd hidden md:inline-grid" aria-hidden>{i + 1}</span>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="mb-3 font-display text-xs uppercase tracking-[0.2em] text-gold">Color palette</legend>
        <div className="grid grid-cols-8 gap-1.5 md:grid-cols-6">
          {colorOptions.map((c) => {
            const on = colors.includes(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                aria-label={`${c} color`}
                title={c}
                onClick={() => setColors((x) => toggle(x, c))}
                className={`aspect-square border-2 transition ${on ? "scale-110 border-gold-bright" : "border-rivet hover:border-ash"}`}
                style={{ background: COLOR_HEX[c] ?? "#555" }}
              />
            );
          })}
        </div>
        {colors.length > 0 && <p className="mt-2 text-xs text-ash">Must include: {colors.join(", ")}</p>}
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-display text-xs uppercase tracking-[0.2em] text-gold">Style</legend>
        <div className="flex flex-wrap gap-1.5">
          {styleOptions.map((s) => {
            const on = styles.includes(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => setStyles((x) => toggle(x, s))}
                className={`border px-2.5 py-1 text-xs transition ${
                  on ? "border-gold bg-gold text-void" : "border-rivet text-ash hover:border-ash hover:text-parchment"
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-display text-xs uppercase tracking-[0.2em] text-gold">Credit</legend>
        <div className="flex flex-wrap gap-1.5">
          {([["", "Everyone"], ...Object.entries(BADGES).map(([k, b]) => [k, `${b.icon} ${b.label}`])] as [typeof badge, string][]).map(([k, label]) => (
            <button
              key={k || "all"}
              type="button"
              aria-pressed={badge === k}
              onClick={() => setBadge(k)}
              className={`border px-2.5 py-1 text-xs transition ${
                badge === k ? "border-gold bg-gold text-void" : "border-rivet text-ash hover:border-ash hover:text-parchment"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">
          <span className="mb-1.5 block font-display text-xs uppercase tracking-[0.2em] text-gold">Painter mode</span>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as typeof mode)}
            className="w-full border border-rivet bg-plate px-2 py-2 text-sm"
          >
            <option value="">Any</option>
            <option value="basic">Basic (whole army)</option>
            <option value="advanced">Advanced (per unit)</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1.5 block font-display text-xs uppercase tracking-[0.2em] text-gold">Lore</span>
          <select
            value={lore}
            onChange={(e) => setLore(e.target.value as typeof lore)}
            className="w-full border border-rivet bg-plate px-2 py-2 text-sm"
          >
            <option value="">Canon &amp; custom</option>
            <option value="canon">Canon only</option>
            <option value="custom">Homebrew only</option>
          </select>
        </label>
      </div>

      {activeCount > 0 && (
        <button type="button" onClick={clearAll} className="text-sm text-blood underline-offset-4 hover:underline">
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <section aria-labelledby="browse-heading" className="scroll-mt-24" id="browse">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <h2 id="browse-heading" className="font-display text-3xl uppercase tracking-wide">
          {heading}
        </h2>
        <div className="flex items-center gap-2">
          <label htmlFor="sort" className="text-sm text-ash">
            Sort
          </label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className="border border-rivet bg-plate px-3 py-2 text-sm"
          >
            <option value="popular">Most copied</option>
            <option value="upvoted">Most upvoted</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      <div className="relative mt-5">
        <svg className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ash" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={searchRef}
          data-search
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search schemes, chapters, painters or codes…"
          aria-label="Search schemes"
          className="w-full border border-rivet bg-hull py-3.5 pl-12 pr-14 text-base placeholder:text-ash/70 focus:border-gold focus:outline-none"
        />
        <kbd className="absolute right-4 top-1/2 hidden -translate-y-1/2 border border-rivet px-1.5 text-xs text-ash sm:block">/</kbd>
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-[260px_1fr]">
        {/* Mobile filter toggle */}
        <button
          type="button"
          className="flex items-center justify-between border border-rivet bg-hull px-4 py-3 font-display uppercase tracking-widest md:hidden"
          aria-expanded={panelOpen}
          aria-controls="filter-panel"
          onClick={() => setPanelOpen((o) => !o)}
        >
          Filters {activeCount > 0 && <span className="bg-gold px-2 text-void">{activeCount}</span>}
          <span aria-hidden>{panelOpen ? "−" : "+"}</span>
        </button>
        <aside
          id="filter-panel"
          aria-label="Filters"
          className={`${panelOpen ? "block" : "hidden"} border border-rivet bg-hull p-5 md:sticky md:top-24 md:block md:self-start`}
        >
          {Filters}
        </aside>

        <div>
          <p className="mb-4 text-sm text-ash" aria-live="polite">
            {results.length} {results.length === 1 ? "scheme" : "schemes"}
            {q && (
              <>
                {" "}matching <span className="text-parchment">“{q}”</span>
              </>
            )}
          </p>
          {results.length === 0 ? (
            <div className="border border-dashed border-rivet p-10 text-center">
              <p className="font-display text-xl uppercase">No schemes found</p>
              <p className="mt-2 text-sm text-ash">Try fewer filters — or ask the community to paint it.</p>
              <div className="mt-5 flex justify-center gap-3">
                <button type="button" onClick={clearAll} className="border border-rivet px-4 py-2 text-sm hover:border-ash">
                  Clear filters
                </button>
                <a href="/requests" className="bg-gold px-4 py-2 text-sm font-semibold text-void hover:bg-gold-bright">
                  Post a request
                </a>
              </div>
            </div>
          ) : (
            <>
              <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {results.slice(0, limit).map((s, i) => (
                  <li key={s.code}>
                    <SchemeCard scheme={s} maxCopies={maxCopies} priority={i < 3} />
                  </li>
                ))}
              </ul>
              {limit < results.length && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    onClick={() => setLimit((l) => l + PAGE)}
                    className="border border-gold/60 px-6 py-3 font-display uppercase tracking-widest text-gold-bright hover:bg-gold hover:text-void"
                  >
                    Load more ({results.length - limit} left)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
