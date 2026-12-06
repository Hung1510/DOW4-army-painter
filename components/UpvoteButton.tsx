"use client";

import { useSchemeCounters } from "./useLocalCounters";

const fmt = new Intl.NumberFormat("en", { notation: "compact" });

export function UpvoteButton({ code, upvotes }: { code: string; upvotes: number }) {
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
      className={`relative z-10 inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-sm font-semibold transition ${
        upvoted ? "border-toxic bg-toxic/10 text-toxic" : "border-rivet hover:border-ash"
      }`}
    >
      <span aria-hidden>▲</span>
      {fmt.format(upvotes + (upvoted ? 1 : 0))}
    </button>
  );
}
