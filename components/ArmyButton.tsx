"use client";

import { useToast } from "./Toast";
import { useArmy } from "./useArmy";

export function ArmyButton({ slug, name, large = false }: { slug: string; name: string; large?: boolean }) {
  const { has, toggle } = useArmy();
  const toast = useToast();
  const on = has(slug);
  return (
    <button
      type="button"
      data-army
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from My Army` : `Add ${name} to My Army`}
      title={on ? "In My Army" : "Add to My Army"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toast(toggle(slug) ? `${name} added to My Army` : `${name} removed from My Army`);
      }}
      className={`relative z-10 inline-flex items-center justify-center gap-2 border transition ${
        on ? "border-gold bg-gold/15 text-gold-bright" : "border-rivet text-ash hover:border-ash hover:text-parchment"
      } ${large ? "px-4 py-3 font-display uppercase tracking-widest" : "size-8"}`}
    >
      <span aria-hidden>{on ? "★" : "☆"}</span>
      {large && (on ? "In My Army" : "Add to My Army")}
    </button>
  );
}
