"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCompare } from "./useCompare";

// Floating tray once at least one scheme is picked for comparison.
export function CompareTray() {
  const { items, toggle, clear } = useCompare();
  const path = usePathname();
  if (!items.length || path.startsWith("/compare")) return null;
  const href = `/compare?s=${items.map((i) => encodeURIComponent(i.slug)).join(",")}`;

  return (
    <aside aria-label="Compare tray" className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/40 bg-void/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <span className="hidden font-mono text-[11px] uppercase tracking-[0.25em] text-gold sm:block">Compare</span>
        <ul className="flex min-w-0 flex-1 gap-2 overflow-x-auto">
          {items.map((it) => (
            <li key={it.slug} className="flex shrink-0 items-center gap-2 border border-rivet bg-hull py-1 pl-1 pr-2 text-sm">
              {it.image ? (
                <Image src={it.image} alt="" width={32} height={32} className="size-8 object-cover" />
              ) : (
                <span className="size-8 bg-plate" aria-hidden />
              )}
              <span className="max-w-32 truncate">{it.name}</span>
              <button type="button" onClick={() => toggle(it)} aria-label={`Remove ${it.name}`} className="text-ash hover:text-blood">✕</button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={clear} className="hidden text-sm text-ash hover:text-parchment sm:block">Clear</button>
        <Link
          href={href}
          aria-disabled={items.length < 2}
          className={`plate-cut shrink-0 px-4 py-2 font-display text-sm uppercase tracking-widest ${
            items.length < 2 ? "pointer-events-none bg-plate text-ash" : "bg-gold text-void hover:bg-gold-bright"
          }`}
        >
          {items.length < 2 ? "Pick 1 more" : `Compare ${items.length} →`}
        </Link>
      </div>
    </aside>
  );
}
