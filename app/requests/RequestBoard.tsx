"use client";

import Link from "next/link";
import { useState } from "react";
import { useToast } from "@/components/Toast";
import { CODE_RE, FACTIONS, factionOf } from "@/lib/constants";
import type { Request } from "@/lib/seed";

type FactionSlug = string;

const ago = (iso: string) => {
  const d = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 86_400_000));
  return d === 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
};

export function RequestBoard({ initial }: { initial: Request[] }) {
  const toast = useToast();
  const [items, setItems] = useState(initial);
  const [tab, setTab] = useState<"open" | "done">("open");
  const [faction, setFaction] = useState<string>("");
  const [fulfilling, setFulfilling] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const list = items
    .filter((r) => (tab === "open" ? !r.fulfilledBy : !!r.fulfilledBy))
    .filter((r) => !faction || r.faction === faction)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const post = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") || "").trim();
    if (title.length < 6) return toast("Give your request a clearer title (6+ characters)", "error");
    setItems((x) => [
      {
        id: crypto.randomUUID(),
        title,
        faction: fd.get("faction") as FactionSlug,
        details: String(fd.get("details") || "").trim(),
        author: String(fd.get("author") || "").trim() || "Anonymous",
        createdAt: new Date().toISOString(),
      },
      ...x,
    ]);
    e.currentTarget.reset();
    setShowForm(false);
    setTab("open");
    toast("Request posted to the board");
  };

  const fulfil = (id: string, e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") || "").trim();
    if (!CODE_RE.test(code)) return toast("Codes are exactly 6 characters (letters, numbers, - or _)", "error");
    setItems((x) => x.map((r) => (r.id === id ? { ...r, fulfilledBy: { code, painter: "you" } } : r)));
    setFulfilling(null);
    toast("Marked as fulfilled — thanks, painter!");
  };

  const openCount = items.filter((r) => !r.fulfilledBy).length;

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Request status" className="flex border border-rivet">
          {(["open", "done"] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 font-display text-sm uppercase tracking-widest ${
                tab === t ? "bg-gold text-void" : "text-ash hover:text-parchment"
              }`}
            >
              {t === "open" ? `Open (${openCount})` : `Fulfilled (${items.length - openCount})`}
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <select
            aria-label="Filter by faction"
            value={faction}
            onChange={(e) => setFaction(e.target.value as typeof faction)}
            className="border border-rivet bg-plate px-3 py-2 text-sm"
          >
            <option value="">All factions</option>
            {Object.entries(FACTIONS).map(([k, f]) => (
              <option key={k} value={k}>{f.name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            aria-expanded={showForm}
            className="bg-gold px-4 py-2 font-display text-sm uppercase tracking-widest text-void hover:bg-gold-bright"
          >
            + New request
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={post} className="plate-cut mt-6 grid gap-4 border border-gold/40 bg-hull p-6 md:grid-cols-2">
          <label className="md:col-span-2">
            <span className="mb-1 block text-sm">What are you looking for? *</span>
            <input name="title" required minLength={6} maxLength={90} placeholder="e.g. Imperial Fists with black trim"
              className="w-full border border-rivet bg-plate px-3 py-2.5 focus:border-gold focus:outline-none" />
          </label>
          <label>
            <span className="mb-1 block text-sm">Faction *</span>
            <select name="faction" required className="w-full border border-rivet bg-plate px-3 py-2.5">
              {Object.entries(FACTIONS).map(([k, f]) => <option key={k} value={k}>{f.name}</option>)}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-sm">Your name</span>
            <input name="author" maxLength={40} placeholder="Anonymous"
              className="w-full border border-rivet bg-plate px-3 py-2.5 focus:border-gold focus:outline-none" />
          </label>
          <label className="md:col-span-2">
            <span className="mb-1 block text-sm">Details</span>
            <textarea name="details" rows={3} maxLength={400} placeholder="Colors, references, weathering…"
              className="w-full border border-rivet bg-plate px-3 py-2.5 focus:border-gold focus:outline-none" />
          </label>
          <div className="flex gap-3 md:col-span-2">
            <button className="bg-gold px-5 py-2.5 font-display uppercase tracking-widest text-void hover:bg-gold-bright">Post request</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 text-ash hover:text-parchment">Cancel</button>
          </div>
        </form>
      )}

      <ul className="mt-6 space-y-3">
        {list.length === 0 && (
          <li className="border border-dashed border-rivet p-8 text-center text-ash">Nothing here yet.</li>
        )}
        {list.map((r) => (
          <li key={r.id} className="border border-rivet bg-hull p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <span
                  className="inline-block px-2 py-0.5 font-display text-[11px] uppercase tracking-widest text-void"
                  style={{ background: factionOf(r.faction).accent }}
                >
                  {factionOf(r.faction).name}
                </span>
                <h3 className="mt-2 font-display text-xl uppercase tracking-wide">{r.title}</h3>
                {r.details && <p className="mt-1 text-sm text-ash">{r.details}</p>}
                <p className="mt-2 text-xs text-ash">Requested by {r.author} · {ago(r.createdAt)}</p>
              </div>
              {r.fulfilledBy ? (
                <div className="shrink-0 border border-toxic/50 bg-toxic/10 px-3 py-2 text-sm">
                  <span className="text-toxic">✔ Fulfilled</span>{" "}
                  <Link href={`/schemes?q=${encodeURIComponent(r.fulfilledBy.code)}`} className="font-mono underline">
                    {r.fulfilledBy.code}
                  </Link>
                </div>
              ) : fulfilling === r.id ? (
                <form onSubmit={(e) => fulfil(r.id, e)} className="flex shrink-0 gap-2">
                  <label className="sr-only" htmlFor={`code-${r.id}`}>Scheme code</label>
                  <input id={`code-${r.id}`} name="code" autoFocus maxLength={6} placeholder="Code"
                    className="w-28 border border-rivet bg-plate px-3 py-2 font-mono focus:border-gold focus:outline-none" />
                  <button className="bg-toxic px-3 py-2 text-sm font-semibold text-void">Submit</button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setFulfilling(r.id)}
                  className="shrink-0 border border-gold/60 px-4 py-2 font-display text-sm uppercase tracking-widest text-gold-bright hover:bg-gold hover:text-void"
                >
                  I&apos;ll paint this
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
