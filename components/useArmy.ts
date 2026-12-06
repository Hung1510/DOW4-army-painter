"use client";

import { useCallback, useEffect, useState } from "react";

// "My Army" — schemes a player has saved. Stored in the browser (no account needed).
const KEY = "dow4codex:army";
const read = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
};

export function useArmy() {
  const [army, setArmy] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setArmy(read());
    sync();
    window.addEventListener("army-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("army-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggle = useCallback((slug: string) => {
    const cur = read();
    const next = cur.includes(slug) ? cur.filter((s) => s !== slug) : [slug, ...cur];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
    window.dispatchEvent(new Event("army-change"));
    return next.includes(slug);
  }, []);

  return { army, has: (slug: string) => army.includes(slug), toggle };
}
