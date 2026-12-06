import type { Metadata } from "next";
import Link from "next/link";
import { analyticsEnabled, getStats } from "@/lib/analytics";
import { getSchemeByCode, schemeHref, totals } from "@/lib/data";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Site Stats — Visitors & Codes Copied",
  description: `Live traffic stats for ${site.name}: visitors, page views and the most-copied Dawn of War 4 Army Painter codes.`,
  alternates: { canonical: "/stats" },
};

export const revalidate = 60;

const fmt = new Intl.NumberFormat("en");

export default async function StatsPage() {
  const s = await getStats(30);
  const lib = totals();
  const max = Math.max(1, ...s.daily.map((d) => d.views));

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="font-display text-xs uppercase tracking-[0.3em] text-gold">Command telemetry</p>
      <h1 className="mt-2 font-display text-5xl uppercase tracking-wide">Site stats</h1>
      <p className="mt-3 text-ash">
        Live numbers, updated every minute. Privacy-friendly: no cookies, no raw IPs stored.
      </p>
      {!analyticsEnabled && (
        <p role="note" className="mt-4 border border-blood/50 bg-blood/10 p-3 text-sm">
          Counter storage isn&apos;t connected yet — numbers below reset on restart. Add Upstash Redis in Vercel (see README).
        </p>
      )}

      <dl className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ["Unique visitors", s.visitors, "all time"],
          ["Page views", s.views, "all time"],
          ["Visitors today", s.today.visitors, `${fmt.format(s.today.views)} views`],
          ["Codes copied here", s.copies, "via this site"],
        ].map(([l, v, sub]) => (
          <div key={l as string} className="hud p-5">
            <dt className="text-xs uppercase tracking-widest text-ash">{l}</dt>
            <dd className="mt-1 font-display text-4xl tabular-nums text-gold-bright">{fmt.format(v as number)}</dd>
            <dd className="text-xs text-ash">{sub}</dd>
          </div>
        ))}
      </dl>

      <section className="hud mt-6 p-5" aria-labelledby="daily-h">
        <h2 id="daily-h" className="font-display text-sm uppercase tracking-widest text-gold">
          Last 30 days
        </h2>
        <div className="mt-4 flex h-40 items-end gap-1" role="img" aria-label="Daily page views, last 30 days">
          {s.daily.map((d) => (
            <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end">
              <div className="w-full bg-gold/25 transition group-hover:bg-gold/50" style={{ height: `${(d.views / max) * 100}%` }} />
              <div className="absolute bottom-0 w-full bg-toxic/80" style={{ height: `${(d.visitors / max) * 100}%` }} />
              <span className="pointer-events-none absolute -top-8 left-1/2 hidden -translate-x-1/2 whitespace-nowrap bg-void px-2 py-1 text-xs group-hover:block">
                {d.date.slice(5)} · {d.visitors} / {d.views}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 flex gap-4 text-xs text-ash">
          <span><span className="mr-1 inline-block size-2 bg-toxic" aria-hidden />Visitors</span>
          <span><span className="mr-1 inline-block size-2 bg-gold/50" aria-hidden />Page views</span>
        </p>
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="hud p-5" aria-labelledby="pages-h">
          <h2 id="pages-h" className="font-display text-sm uppercase tracking-widest text-gold">Top pages</h2>
          <ol className="mt-3 space-y-2 text-sm">
            {s.topPaths.length === 0 && <li className="text-ash">No data yet.</li>}
            {s.topPaths.map((p) => (
              <li key={p.path} className="flex justify-between gap-4">
                <Link href={p.path} className="truncate hover:text-gold-bright">{p.path}</Link>
                <span className="tabular-nums text-ash">{fmt.format(p.views)}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="hud p-5" aria-labelledby="copied-h">
          <h2 id="copied-h" className="font-display text-sm uppercase tracking-widest text-gold">Most copied here</h2>
          <ol className="mt-3 space-y-2 text-sm">
            {s.topCopied.length === 0 && <li className="text-ash">No data yet.</li>}
            {s.topCopied.map((c) => {
              const sc = getSchemeByCode(c.code);
              return (
                <li key={c.code} className="flex justify-between gap-4">
                  {sc ? (
                    <Link href={schemeHref(sc)} className="truncate hover:text-gold-bright">{sc.name} <span className="font-mono text-ash">{c.code}</span></Link>
                  ) : (
                    <span className="font-mono">{c.code}</span>
                  )}
                  <span className="tabular-nums text-ash">{fmt.format(c.copies)}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <section className="mt-6 grid gap-4 sm:grid-cols-3" aria-label="Library size">
        {[
          ["Schemes in archive", lib.schemes],
          ["Painters credited", lib.painters],
          ["Total copies (all time, incl. source)", lib.copies],
        ].map(([l, v]) => (
          <div key={l as string} className="border border-rivet p-4">
            <p className="text-xs uppercase tracking-widest text-ash">{l}</p>
            <p className="font-display text-2xl">{fmt.format(v as number)}</p>
          </div>
        ))}
      </section>

      <section className="mt-10 border-t border-rivet pt-8" aria-labelledby="embed-h">
        <h2 id="embed-h" className="font-display text-sm uppercase tracking-widest text-gold">Embed the counter</h2>
        <p className="mt-2 text-sm text-ash">Live badge for a portfolio or GitHub README:</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/api/badge" alt="DoW4 Codex visitors badge" className="mt-3" height={22} />
        <pre className="mt-3 overflow-x-auto border border-rivet bg-void p-3 text-xs">{`![visitors](${site.url}/api/badge)
<img src="${site.url}/api/badge?metric=views" alt="views" />`}</pre>
      </section>
    </div>
  );
}
