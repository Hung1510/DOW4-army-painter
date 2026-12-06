import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { FactionGlyph, SchemeCard } from "@/components/SchemeCard";
import { getAllSchemes } from "@/lib/community";
import { FACTIONS, factionList, isFaction, schemeHref, slugify, subfactionsOf, toCard } from "@/lib/data";
import { absoluteUrl, site } from "@/lib/site";

// One page per chapter / clan / dynasty, e.g. /factions/space-marines/ultramarines
// → ranks for long-tail searches like "ultramarines color scheme dawn of war 4".
type Props = { params: Promise<{ slug: string; sub: string }> };

export const revalidate = 300;
export const dynamicParams = true; // new community chapters render on demand
export const generateStaticParams = () =>
  factionList().flatMap((slug) => subfactionsOf(slug).map((s) => ({ slug, sub: s.slug })));

async function load(slug: string, sub: string) {
  if (!isFaction(slug)) return null;
  const all = await getAllSchemes();
  const list = all
    .filter((s) => s.faction === slug && s.subfaction && slugify(s.subfaction) === sub)
    .sort((a, b) => b.copies - a.copies);
  if (!list.length) return null;
  return { faction: FACTIONS[slug], name: list[0].subfaction!, list, siblings: subfactionsOf(slug, all) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, sub } = await params;
  const d = await load(slug, sub);
  if (!d) return {};
  const n = d.list.length;
  const title = `${d.name} Color Scheme${n > 1 ? "s" : ""} – Dawn of War 4 Army Painter Code${n > 1 ? "s" : ""}`;
  const description = `${n} ${d.name} (${d.faction.name}) Army Painter code${n > 1 ? "s" : ""} for Dawn of War 4, with in-game screenshots. Most copied: ${d.list
    .slice(0, 3)
    .map((s) => `${s.name} (${s.code})`)
    .join(", ")}.`;
  const img = d.list.find((s) => s.images[0])?.images[0];
  return {
    title,
    description,
    alternates: { canonical: `/factions/${slug}/${sub}` },
    openGraph: { title, description, ...(img ? { images: [img] } : {}) },
  };
}

export default async function SubfactionPage({ params }: Props) {
  const { slug, sub } = await params;
  const d = await load(slug, sub);
  if (!d) notFound();
  const { faction, name, list, siblings } = d;
  const url = absoluteUrl(`/factions/${slug}/${sub}`);
  const top = list[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: `${name} color schemes for Dawn of War 4`,
            url,
            about: { "@type": "VideoGame", name: "Warhammer 40,000: Dawn of War IV" },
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
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: site.name, item: site.url },
              { "@type": "ListItem", position: 2, name: faction.name, item: absoluteUrl(`/factions/${slug}`) },
              { "@type": "ListItem", position: 3, name, item: url },
            ],
          },
        ]}
      />

      <nav aria-label="Breadcrumb" className="text-sm text-ash">
        <ol className="flex flex-wrap gap-2">
          <li><Link href="/schemes" className="hover:text-parchment">Archive</Link></li>
          <li aria-hidden>/</li>
          <li><Link href={`/factions/${slug}`} className="hover:text-parchment">{faction.name}</Link></li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-parchment">{name}</li>
        </ol>
      </nav>

      <header className="mt-6 flex items-start gap-5">
        <span className="hidden sm:block" style={{ color: faction.accent }}>
          <FactionGlyph slug={slug} className="size-16" />
        </span>
        <div>
          <p className="font-display text-xs uppercase tracking-[0.3em] text-gold">{faction.name} · Dawn of War 4</p>
          <h1 className="mt-2 font-display text-4xl uppercase tracking-wide sm:text-5xl">{name} color schemes</h1>
          {/* Unique, data-driven intro text — not boilerplate copied from elsewhere */}
          <p className="mt-3 max-w-3xl text-lg text-ash">
            {list.length} {name} Army Painter {list.length === 1 ? "code" : "codes"} for Dawn of War 4, copied{" "}
            {new Intl.NumberFormat("en").format(list.reduce((a, s) => a + s.copies, 0))} times in total. The most popular
            is <Link href={schemeHref(top)} className="text-parchment hover:text-gold-bright">{top.name}</Link> (
            <span className="font-mono text-gold-bright">{top.code}</span>)
            {top.credit.creatorName ? <> by {top.credit.creatorName}</> : null}. Copy any code below and redeem it in the
            Army Painter.
          </p>
        </div>
      </header>

      <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((s, i) => (
          <li key={s.slug}>
            <SchemeCard scheme={toCard(s)} priority={i < 4} />
          </li>
        ))}
      </ul>

      {siblings.length > 1 && (
        <section className="mt-16 border-t border-rivet pt-8" aria-labelledby="more-subs">
          <h2 id="more-subs" className="font-display text-xl uppercase tracking-wide">
            Other {faction.name} schemes
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {siblings
              .filter((x) => x.slug !== sub)
              .map((x) => (
                <li key={x.slug}>
                  <Link
                    href={`/factions/${slug}/${x.slug}`}
                    className="inline-flex items-center gap-2 border border-rivet px-3 py-1.5 text-sm hover:border-gold hover:text-gold-bright"
                  >
                    {x.name} <span className="text-xs text-ash">{x.count}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  );
}
