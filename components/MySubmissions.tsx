"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

// A visitor's own submissions, kept in their browser so they can track review status — no account needed.
const KEY = "dow4codex:submissions";
export type MySub = { id: string; kind: "scheme" | "shots"; name: string; code?: string; at: string };

export function rememberSubmission(s: MySub) {
  try {
    const list: MySub[] = JSON.parse(localStorage.getItem(KEY) || "[]");
    localStorage.setItem(KEY, JSON.stringify([s, ...list].slice(0, 30)));
    window.dispatchEvent(new Event("my-subs"));
  } catch {}
}

type Status = { id: string; state: "pending" | "approved" | "rejected" | "unknown"; slug?: string };

const CHIP: Record<Status["state"], [string, string]> = {
  pending: ["In review", "border-gold/60 text-gold-bright"],
  approved: ["Live", "border-toxic/60 text-toxic"],
  rejected: ["Not approved", "border-blood/60 text-blood"],
  unknown: ["—", "border-rivet text-ash"],
};

export function MySubmissions() {
  const [subs, setSubs] = useState<MySub[]>([]);
  const [status, setStatus] = useState<Record<string, Status>>({});

  useEffect(() => {
    const load = () => {
      try {
        setSubs(JSON.parse(localStorage.getItem(KEY) || "[]"));
      } catch {}
    };
    load();
    window.addEventListener("my-subs", load);
    return () => window.removeEventListener("my-subs", load);
  }, []);

  useEffect(() => {
    if (!subs.length) return;
    fetch(`/api/submissions?ids=${subs.map((s) => s.id).join(",")}`)
      .then((r) => r.json())
      .then((list: Status[]) => setStatus(Object.fromEntries(list.map((s) => [s.id, s]))))
      .catch(() => {});
  }, [subs]);

  if (!subs.length) return null;
  return (
    <section aria-labelledby="mysubs-h" className="hud mb-8 p-5">
      <h2 id="mysubs-h" className="font-display text-xs uppercase tracking-[0.25em] text-gold">Your submissions</h2>
      <ul className="mt-3 divide-y divide-rivet">
        {subs.map((s) => {
          const st = status[s.id]?.state ?? "pending";
          const [label, cls] = CHIP[st];
          const slug = status[s.id]?.slug;
          return (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <span>
                {s.kind === "shots" ? "Screenshots for " : ""}
                <strong>{s.name}</strong>
                {s.code && <span className="ml-2 font-mono text-ash">{s.code}</span>}
                <span className="ml-2 text-xs text-ash">{new Date(s.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
              </span>
              <span className="flex items-center gap-3">
                {st === "approved" && slug && (
                  <Link href={`/schemes/${slug}`} className="text-gold-bright hover:underline">View →</Link>
                )}
                <span className={`border px-2 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
