"use client";

import { useToast } from "./Toast";
import { useSchemeCounters } from "./useLocalCounters";

const fmt = new Intl.NumberFormat("en");

export function Stats({ code, upvotes, copies }: { code: string; upvotes: number; copies: number }) {
  const { extraCopies, upvoted, toggleUpvote } = useSchemeCounters(code);
  const toast = useToast();
  return (
    <div className="grid grid-cols-2 gap-3">
      <button
        type="button"
        aria-pressed={upvoted}
        onClick={() => toast(toggleUpvote() ? "Upvoted — the Emperor approves" : "Upvote removed")}
        className={`border px-4 py-3 text-left transition ${
          upvoted ? "border-toxic bg-toxic/10" : "border-rivet hover:border-ash"
        }`}
      >
        <span className="block text-xs uppercase tracking-widest text-ash">{upvoted ? "Upvoted" : "Upvote"}</span>
        <span className="font-display text-2xl">▲ {fmt.format(upvotes + (upvoted ? 1 : 0))}</span>
      </button>
      <div className="border border-rivet px-4 py-3">
        <span className="block text-xs uppercase tracking-widest text-ash">Copies</span>
        <span className="font-display text-2xl">{fmt.format(copies + extraCopies)}</span>
      </div>
    </div>
  );
}

export function ShareRow({ url, title }: { url: string; title: string }) {
  const toast = useToast();
  const text = `${title} — Dawn of War 4 Army Painter code`;
  const links = [
    { label: "X", href: `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` },
    { label: "Reddit", href: `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(text)}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
  ];
  const native = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: text, url }); } catch {}
    } else {
      await navigator.clipboard.writeText(url).catch(() => {});
      toast("Link copied");
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs uppercase tracking-widest text-ash">Share</span>
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          className="border border-rivet px-3 py-1.5 text-sm hover:border-gold hover:text-gold-bright"
          aria-label={`Share on ${l.label} (opens in new tab)`}
        >
          {l.label}
        </a>
      ))}
      <button type="button" onClick={native} className="border border-rivet px-3 py-1.5 text-sm hover:border-gold hover:text-gold-bright">
        Copy link
      </button>
    </div>
  );
}
