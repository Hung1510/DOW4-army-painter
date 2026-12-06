"use client";

import { useSchemeCounters } from "./useLocalCounters";

const fmt = new Intl.NumberFormat("en", { notation: "compact" });

export function UpvoteButton({ code, upvotes, compact = false }: { code: string; upvotes: number; compact?: boolean }) {
  const { upvoted, toggleUpvote } = useSchemeCounters(code);
  return (
    <button
      type="button"
      aria-pressed={upvoted}
      aria-label={`${upvoted ? "Remove upvote" : "Upvote"} (${upvotes + (upvoted ? 1 : 0)})`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleUpvote();
      }}
      className={`relative z-10 inline-flex items-center gap-1.5 transition ${
        compact ? "px-1 py-1 font-mono text-[1em]" : "rounded-sm border px-2.5 py-1 text-sm font-semibold"
      } ${upvoted ? "border-toxic bg-toxic/10 text-toxic" : compact ? "text-ash hover:text-parchment" : "border-rivet hover:border-ash"}`}
    >
      <span aria-hidden>▲</span>
      {fmt.format(upvotes + (upvoted ? 1 : 0))}
    </button>
  );
}
