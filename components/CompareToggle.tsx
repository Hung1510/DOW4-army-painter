"use client";

import { useToast } from "./Toast";
import { MAX_COMPARE, useCompare, type CompareItem } from "./useCompare";

export function CompareToggle({ item, large = false }: { item: CompareItem; large?: boolean }) {
  const { has, toggle } = useCompare();
  const toast = useToast();
  const on = has(item.slug);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Remove ${item.name} from compare` : `Add ${item.name} to compare`}
      title={on ? "In compare" : "Compare"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const r = toggle(item);
        if (r === "full") toast(`Compare holds ${MAX_COMPARE} schemes — remove one first`, "error");
      }}
      className={`relative z-10 inline-flex items-center justify-center gap-2 border transition ${
        on ? "border-toxic bg-toxic/15 text-toxic" : "border-rivet text-ash hover:border-ash hover:text-parchment"
      } ${large ? "px-4 py-3 font-display uppercase tracking-widest" : "size-8 text-sm"}`}
    >
      <span aria-hidden>⇄</span>
      {large && (on ? "In compare" : "Compare")}
    </button>
  );
}
