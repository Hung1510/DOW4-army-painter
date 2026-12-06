import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/JsonLd";
import { SchemeBrowser } from "@/components/SchemeBrowser";
import { FactionGlyph } from "@/components/SchemeCard";
import Link from "next/link";
import { COLORS, FACTIONS, STYLES, factionList, isFaction, schemeHref, schemesByFaction, subfactionsOf, toCard } from "@/lib/data";
import { absoluteUrl } from "@/lib/site";
import { getAllSchemes } from "@/lib/community";

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => factionList().map((slug) => ({ slug }));
export const dynamicParams = false;

// One landing page per faction → targets "dawn of war 4 necrons color scheme" style searches
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isFaction(slug)) return {};
  const f = FACTIONS[slug];
  const n = schemesByFaction(slug).length;
  return {
    title: `${f.name} Color Schemes & Army Painter Codes — Dawn of War 4`,
    description: `${n} Dawn of War 4 ${f.name} Army Painter codes with screenshots. ${f.blurb} Copy a code and redeem it in-game.`,
    alternates: { canonical: `/factions/${slug}` },
  };
}

export default async function FactionPage({ params }: Props) {
  const { slug } = await params;
  if (!isFaction(slug)) notFound();
  const f = FACTIONS[slug];
  const list = (await getAllSchemes()).filter((s) => s.faction === slug).sort((a, b) => b.copies - a.copies);

  return (
    <div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `${f.name} color schemes for Dawn of War 4`,
          url: absoluteUrl(`/factions/${slug}`),
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: list.length,
            itemListElement: list.slice(0, 50).map((s, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: absoluteUrl(schemeHref(s)),
              name: s.name,
            })),
          },
        }}
      />
      <section className="relative overflow-hidden border-b border-rivet">
        <div aria-hidden className="absolute inset-0 opacity-25" style={{ background: `radial-gradient(ellipse at 85% 0%, ${f.accent}, transparent 60%)` }} />
        <div className="relative mx-auto flex max-w-7xl items-center gap-6 px-4 py-14 sm:px-6">
          <span className="hidden sm:block" style={{ color: f.accent }}>
            <FactionGlyph slug={slug} className="size-20" />
          </span>
          <div>
            <p className="font-display text-sm uppercase tracking-[0.3em] text-gold">Dawn of War 4 · Faction</p>
            <h1 className="mt-2 font-display text-4xl uppercase tracking-wide sm:text-5xl">{f.name} color schemes</h1>
            <p className="mt-3 max-w-2xl text-lg text-ash">{f.blurb}</p>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {subfactionsOf(slug, list).length > 0 && (
          <nav aria-label={`${f.name} chapters, clans and dynasties`} className="mb-10">
            <h2 className="font-display text-xs uppercase tracking-[0.25em] text-gold">Browse by {slug === "space-marines" ? "chapter" : slug === "orks" ? "clan" : slug === "necrons" ? "dynasty" : "forge world"}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {subfactionsOf(slug, list).map((x) => (
                <li key={x.slug}>
                  <Link href={`/factions/${slug}/${x.slug}`} className="inline-flex items-center gap-2 border border-rivet px-3 py-1.5 text-sm hover:border-gold hover:text-gold-bright">
                    {x.name} <span className="text-xs text-ash">{x.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <Suspense fallback={null}>
          <SchemeBrowser
            schemes={list.map(toCard)}
            factions={factionList()}
            colorOptions={COLORS}
            styleOptions={STYLES}
            lockedFaction={slug}
            heading={`${list.length} ${f.name} schemes`}
          />
        </Suspense>
      </div>
    </div>
  );
}
