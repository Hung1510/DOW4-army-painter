"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type S = { views: number; visitors: number; today: { visitors: number } };
const fmt = new Intl.NumberFormat("en");

// Small public counter in the footer; full numbers live on /stats.
export function VisitCount() {
  const [s, setS] = useState<S | null>(null);
  useEffect(() => {
    fetch("/api/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then(setS)
      .catch(() => {});
  }, []);

  return (
    <Link
      href="/stats"
      className="hud mt-5 inline-flex items-center gap-4 px-3 py-2 font-mono text-xs text-ash hover:text-parchment"
      aria-label="Visitor statistics"
    >
      <span className="flex items-center gap-1.5">
        <span className="size-1.5 animate-pulse rounded-full bg-toxic" aria-hidden />
        VISITORS <span className="tabular-nums text-parchment">{s ? fmt.format(s.visitors) : "—"}</span>
      </span>
      <span>
        VIEWS <span className="tabular-nums text-parchment">{s ? fmt.format(s.views) : "—"}</span>
      </span>
      <span>
        TODAY <span className="tabular-nums text-parchment">{s ? fmt.format(s.today.visitors) : "—"}</span>
      </span>
    </Link>
  );
}
