"use client";

import { useCallback, useEffect, useState } from "react";

// Up to 3 schemes picked for side-by-side comparison, kept in the browser.
const KEY = "dow4codex:compare";
export const MAX_COMPARE = 3;
export type CompareItem = { slug: string; name: string; image: string | null };

const read = (): CompareItem[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
};
const write = (v: CompareItem[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {}
  window.dispatchEvent(new Event("compare-change"));
};

export function useCompare() {
  const [items, setItems] = useState<CompareItem[]>([]);
  useEffect(() => {
    const sync = () => setItems(read());
    sync();
    window.addEventListener("compare-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("compare-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  /** returns "added" | "removed" | "full" */
  const toggle = useCallback((it: CompareItem) => {
    const cur = read();
    if (cur.some((x) => x.slug === it.slug)) {
      write(cur.filter((x) => x.slug !== it.slug));
      return "removed" as const;
    }
    if (cur.length >= MAX_COMPARE) return "full" as const;
    write([...cur, it]);
    return "added" as const;
  }, []);

  return { items, has: (slug: string) => items.some((x) => x.slug === slug), toggle, clear: () => write([]), set: write };
}
