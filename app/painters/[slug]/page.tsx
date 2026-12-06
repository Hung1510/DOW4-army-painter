import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { SchemeCard } from "@/components/SchemeCard";
import { PAINTERS, SOURCE, getPainter, painterStats, schemesByPainter, toCard } from "@/lib/data";
import { absoluteUrl } from "@/lib/site";
import { getPainterOwner } from "@/lib/auth";
import Link from "next/link";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => PAINTERS.map((p) => ({ slug: p.slug }));
export const dynamicParams = false;
export const revalidate = 300; // picks up claims and owner bios

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getPainter((await params).slug);
  if (!p) return {};
  const st = painterStats(p.slug);
  return {
    title: `${p.name} — Dawn of War 4 Painter`,
    description: `${st.schemes} Dawn of War IV Army Painter schemes by ${p.name}, copied ${st.copies} times.`,
    alternates: { canonical: `/painters/${p.slug}` },
  };
}

const fmt = new Intl.NumberFormat("en");

export default async function PainterPage({ params }: Props) {
  const p = getPainter((await params).slug);
  if (!p) notFound();
  const st = painterStats(p.slug);
  const list = schemesByPainter(p.slug).sort((a, b) => b.copies - a.copies);
  const owner = await getPainterOwner(p.slug).catch(() => null);
  const bio = owner?.bio || p.bio;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          mainEntity: { "@type": "Person", name: p.name, url: absoluteUrl(`/painters/${p.slug}`), sameAs: p.sourceUrl ? [p.sourceUrl] : undefined },
        }}
      />
      <div className="plate-cut flex flex-col gap-6 border border-rivet bg-hull p-8 md:flex-row md:items-center">
        <div
          aria-hidden
          className="grid size-20 shrink-0 place-items-center bg-gold font-display text-3xl font-bold text-void"
        >
          {p.name.slice(0, 2).toUpperCase()}
        </div>
        <div className="flex-1">
          <h1 className="flex flex-wrap items-center gap-3 font-display text-4xl uppercase tracking-wide">
            {p.name}
            {owner && (
              <span
                className="border border-toxic/60 bg-toxic/10 px-2 py-0.5 font-mono text-[11px] normal-case tracking-widest text-toxic"
                title={owner.verifiedVia === "steam-avatar" ? "Verified via Steam" : "Verified by a moderator"}
              >
                ✔ VERIFIED PAINTER
              </span>
            )}
          </h1>
          {bio && <p className="mt-1 text-ash">{bio}</p>}
          {p.sourceUrl && (
            <a href={p.sourceUrl} rel="noopener" target="_blank" className="mt-1 inline-block text-sm text-gold-bright hover:underline">
              Profile on {SOURCE.name} ↗
            </a>
          )}
          <p className="mt-1 text-xs text-ash">
            Painting since {new Date(p.joined).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-6 text-center">
          {[
            ["Schemes", st.schemes],
            ["Copies", st.copies],
            ["Upvotes", st.upvotes],
          ].map(([l, v]) => (
            <div key={l as string}>
              <dt className="text-xs uppercase tracking-widest text-ash">{l}</dt>
              <dd className="font-display text-3xl text-gold-bright">{fmt.format(v as number)}</dd>
            </div>
          ))}
        </dl>
      </div>

      {!owner && (
        <p className="mt-4 text-sm text-ash">
          Is this you?{" "}
          <Link href={`/login?next=${encodeURIComponent(`/me?painter=${p.slug}`)}`} className="text-gold-bright hover:underline">
            Sign in and claim this profile →
          </Link>
        </p>
      )}

      <h2 className="mt-12 font-display text-2xl uppercase tracking-wide">Schemes by {p.name}</h2>
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => (
          <li key={s.slug}><SchemeCard scheme={toCard(s)} /></li>
        ))}
      </ul>
    </div>
  );
}
