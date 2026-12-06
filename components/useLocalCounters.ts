"use client";

import { useCallback, useEffect, useState } from "react";

// Lightweight per-browser state for copies/upvotes until a real backend exists.
// Swap these for API calls (POST /api/schemes/[code]/copy) when you add a DB.
const KEY = "pl:v1";
type Store = { copied: Record<string, number>; upvoted: Record<string, boolean> };

function read(): Store {
  try {
    return { copied: {}, upvoted: {}, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { copied: {}, upvoted: {} };
  }
}
function write(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event("pl-store"));
  } catch {}
}

export function useSchemeCounters(code: string) {
  const [store, setStore] = useState<Store>({ copied: {}, upvoted: {} });

  useEffect(() => {
    const sync = () => setStore(read());
    sync();
    window.addEventListener("pl-store", sync);
    return () => window.removeEventListener("pl-store", sync);
  }, []);

  const markCopied = useCallback(() => {
    const s = read();
    s.copied[code] = (s.copied[code] || 0) + 1;
    write(s);
  }, [code]);

  const toggleUpvote = useCallback(() => {
    const s = read();
    s.upvoted[code] = !s.upvoted[code];
    write(s);
    return s.upvoted[code];
  }, [code]);

  return {
    extraCopies: store.copied[code] || 0,
    upvoted: !!store.upvoted[code],
    markCopied,
    toggleUpvote,
  };
}
