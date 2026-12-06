import type { Metadata } from "next";
import Link from "next/link";
import { listPending, storageEnabled } from "@/lib/community";
import { factionOf } from "@/lib/constants";
import { listClaims } from "@/lib/auth";
import { decide, decideClaim, isAdmin, login } from "./actions";

export const metadata: Metadata = { title: "Moderation", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdmin())) {
    return (
      <div className="mx-auto max-w-sm px-4 py-24">
        <h1 className="font-display text-3xl uppercase tracking-wide">Moderation</h1>
        <form action={login} className="mt-6 space-y-3">
          <label className="block text-sm">
            Admin key
            <input name="key" type="password" required className="mt-1 w-full border border-rivet bg-plate px-3 py-2.5" />
          </label>
          <button className="w-full bg-gold py-2.5 font-display uppercase tracking-widest text-void">Enter</button>
        </form>
      </div>
    );
  }

  const [items, claims] = await Promise.all([listPending(), listClaims()]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="font-display text-xs uppercase tracking-[0.3em] text-gold">Command</p>
      <h1 className="mt-2 font-display text-4xl uppercase tracking-wide">Moderation queue ({items.length + claims.length})</h1>
      {!storageEnabled && (
        <p className="mt-4 border border-blood/50 bg-blood/10 p-3 text-sm">Redis not connected — queue is in memory and resets on restart.</p>
      )}
      {claims.length > 0 && (
        <section className="mt-8" aria-labelledby="claims-h">
          <h2 id="claims-h" className="font-display text-2xl uppercase tracking-wide">Profile claims ({claims.length})</h2>
          <ul className="mt-4 space-y-3">
            {claims.map((c) => (
              <li key={c.id} className="hud flex flex-wrap items-start justify-between gap-4 p-5">
                <div className="min-w-0 text-sm">
                  <p>
                    <strong>{c.userName}</strong> ({c.provider}
                    {c.profileUrl && (
                      <>
                        {" · "}
                        <a href={c.profileUrl} target="_blank" rel="noopener" className="text-gold-bright hover:underline">profile ↗</a>
                      </>
                    )}
                    ) wants{" "}
                    <Link href={`/painters/${c.painterSlug}`} className="text-gold-bright hover:underline">{c.painterName}</Link>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-ash">“{c.evidence}”</p>
                  <p className="mt-1 text-xs text-ash">{new Date(c.createdAt).toLocaleString("en-GB")}</p>
                </div>
                <form action={decideClaim} className="flex gap-2">
                  <input type="hidden" name="id" value={c.id} />
                  <button name="action" value="approve" className="bg-toxic px-4 py-2 font-display text-sm uppercase tracking-widest text-void">Approve</button>
                  <button name="action" value="reject" className="border border-blood px-4 py-2 font-display text-sm uppercase tracking-widest text-blood">Reject</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
      {items.length === 0 && claims.length === 0 && <p className="mt-8 text-ash">Nothing waiting. The Emperor is pleased.</p>}

      <ul className="mt-8 space-y-6">
        {items.map((it) => (
          <li key={it.id} className="hud p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-display text-xs uppercase tracking-widest text-gold">
                  {it.kind === "scheme" ? "New scheme" : "Extra screenshots"} · {new Date(it.createdAt).toLocaleString("en-GB")}
                </p>
                {it.kind === "scheme" ? (
                  <>
                    <h2 className="mt-1 font-display text-2xl uppercase">{it.payload.name} <span className="font-mono text-gold-bright">{it.payload.code}</span></h2>
                    <p className="text-sm text-ash">
                      {factionOf(it.payload.faction).name}{it.payload.subfaction && ` › ${it.payload.subfaction}`} · {it.payload.lore} · {it.payload.mode} ·{" "}
                      {it.payload.made === "self" ? `made by ${it.payload.painter}` : `made by ${it.payload.creator}, shared by ${it.payload.painter}`}
                    </p>
                    {it.payload.description && <p className="mt-1 text-sm">{it.payload.description}</p>}
                  </>
                ) : (
                  <h2 className="mt-1 font-display text-2xl uppercase">
                    <Link href={`/schemes/${it.slug}`} className="hover:text-gold-bright">{it.schemeName}</Link>
                    <span className="ml-2 text-base normal-case text-ash">by {it.by}</span>
                  </h2>
                )}
              </div>
              <form action={decide} className="flex gap-2">
                <input type="hidden" name="id" value={it.id} />
                <button name="action" value="approve" className="bg-toxic px-4 py-2 font-display text-sm uppercase tracking-widest text-void">Approve</button>
                <button name="action" value="reject" className="border border-blood px-4 py-2 font-display text-sm uppercase tracking-widest text-blood">Reject</button>
              </form>
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {it.images.map((src) => (
                <li key={src}>
                  <a href={src} target="_blank" rel="noopener">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" className="aspect-[4/3] w-full border border-rivet object-cover" loading="lazy" />
                  </a>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
