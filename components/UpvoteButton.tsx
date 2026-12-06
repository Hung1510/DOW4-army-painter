"use client";

import { useState } from "react";
import { useLive } from "./LiveCounts";
import { useToast } from "./Toast";

const fmt = new Intl.NumberFormat("en", { notation: "compact" });

// Server-backed upvote: one per visitor per scheme, counts shared by everyone.
export function UpvoteButton({ code, upvotes, compact = false }: { code: string; upvotes: number; compact?: boolean }) {
  const { live, patch } = useLive(code);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const voted = live?.voted ?? false;
  const total = upvotes + (live?.votes ?? 0);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    const on = !voted;
    setBusy(true);
    patch({ voted: on, votes: (live?.votes ?? 0) + (on ? 1 : -1) }); // optimistic
    try {
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, on }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Vote failed");
      patch({ voted: j.voted, votes: j.votes });
    } catch (err) {
      patch({ voted: !on, votes: live?.votes ?? 0 });
      toast(err instanceof Error ? err.message : "Vote failed", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      aria-pressed={voted}
      aria-label={`${voted ? "Remove upvote" : "Upvote"} (${total})`}
      onClick={toggle}
      className={`relative z-10 inline-flex items-center gap-1.5 transition ${
        compact ? "px-1 py-1 font-mono text-[1em]" : "rounded-sm border px-2.5 py-1 text-sm font-semibold"
      } ${voted ? "border-toxic bg-toxic/10 text-toxic" : compact ? "text-ash hover:text-parchment" : "border-rivet hover:border-ash"}`}
    >
      <span aria-hidden>▲</span>
      {fmt.format(Math.max(0, total))}
    </button>
  );
}
