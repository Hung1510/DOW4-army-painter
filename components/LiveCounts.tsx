"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

// Batches live vote/copy counts for every card on screen into one request.
type Live = { votes: number; copies: number; voted: boolean };
type Ctx = {
  get: (code: string) => Live | undefined;
  watch: (code: string) => void;
  patch: (code: string, p: Partial<Live>) => void;
};
const LiveCtx = createContext<Ctx | null>(null);

export function LiveCountsProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Record<string, Live>>({});
  const pending = useRef(new Set<string>());
  const known = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    const codes = [...pending.current];
    pending.current.clear();
    for (let i = 0; i < codes.length; i += 100) {
      const batch = codes.slice(i, i + 100);
      fetch(`/api/live?codes=${batch.map(encodeURIComponent).join(",")}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : {}))
        .then((j: Record<string, Live>) => setData((d) => ({ ...d, ...j })))
        .catch(() => {});
    }
  }, []);

  const watch = useCallback(
    (code: string) => {
      if (known.current.has(code)) return;
      known.current.add(code);
      pending.current.add(code);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, 60);
    },
    [flush],
  );

  const patch = useCallback(
    (code: string, p: Partial<Live>) =>
      setData((d) => ({ ...d, [code]: { ...{ votes: 0, copies: 0, voted: false }, ...d[code], ...p } })),
    [],
  );

  // refresh counts when returning to the tab
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible" && known.current.size) {
        known.current.forEach((c) => pending.current.add(c));
        flush();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [flush]);

  return <LiveCtx.Provider value={{ get: (c) => data[c], watch, patch }}>{children}</LiveCtx.Provider>;
}

export function useLive(code: string) {
  const ctx = useContext(LiveCtx);
  useEffect(() => {
    ctx?.watch(code);
  }, [ctx, code]);
  return { live: ctx?.get(code), patch: (p: Partial<Live>) => ctx?.patch(code, p) };
}

const fmt = new Intl.NumberFormat("en", { notation: "compact" });

/** Source copies + copies made on this site, updating live. */
export function CopyCount({ code, base, compact = true }: { code: string; base: number; compact?: boolean }) {
  const { live } = useLive(code);
  const n = base + (live?.copies ?? 0);
  return <>{compact ? fmt.format(n) : new Intl.NumberFormat("en").format(n)}</>;
}
