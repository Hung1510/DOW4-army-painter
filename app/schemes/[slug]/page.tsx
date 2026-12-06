import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddShots } from "@/components/AddShots";
import { ArmyButton } from "@/components/ArmyButton";
import { CopyButton } from "@/components/CopyButton";
import { ShareRow, Stats } from "@/components/DetailActions";
import { Gallery } from "@/components/Gallery";
import { JsonLd } from "@/components/JsonLd";
import { BadgeChip, ColorDots, FactionGlyph, NoShot, SchemeCard } from "@/components/SchemeCard";
import { getSchemeWithShots } from "@/lib/community";
import { BADGES, SCHEMES, SOURCE, factionOf, getPainter, schemeHref, subHref, toCard, type Scheme } from "@/lib/data";
import { absoluteUrl, site } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

// Every scheme is pre-rendered at build time → instant loads, fully crawlable HTML
export const generateStaticParams = () => SCHEMES.map((s) => ({ slug: s.slug }));
// New community schemes render on demand; approved screenshots show up within 5 minutes
export const dynamicParams = true;
export const revalidate = 300;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await getSchemeWithShots((await params).slug);
  if (!s) return {};
  const faction = factionOf(s.faction).name;
  const maker = s.credit.creatorName || s.credit.painterName;
  // Title pattern mirrors how people search: "<name> – <faction> Army Painter Code for Dawn of War 4"
  const title = `${s.name} – ${faction} Army Painter Code ${s.code} for Dawn of War 4`;
  const description = `${faction}${s.subfaction ? ` ${s.subfaction}` : ""} color scheme for Dawn of War 4${
    maker ? `, made by ${maker}` : ""
  }. Army Painter code ${s.code} — copy it and redeem it in-game.${s.description ? ` ${s.description}` : ""}`.slice(0, 300);
  return {
    title,
    description,
    alternates: { canonical: schemeHref(s) },
    openGraph: {
      title,
      description,
      url: schemeHref(s),
      type: "article",
      ...(s.images[0] ? { images: [{ url: s.images[0], alt: `${s.name} in Dawn of War 4` }] } : {}),
    },
    twitter: { title, description, ...(s.images[0] ? { images: [s.images[0]] } : {}) },
  };
}

function Credits({ s }: { s: Scheme }) {
  const c = s.credit;
  const painter = c.painterSlug ? getPainter(c.painterSlug) : null;
  const creatorHasProfile = c.creatorSlug && getPainter(c.creatorSlug);
  return (
    <section aria-labelledby="credit-h" className="hud p-4">
      <div className="flex items-center justify-between">
        <h2 id="credit-h" className="font-display text-xs uppercase tracking-[0.25em] text-gold">
          Credit
        </h2>
        <BadgeChip badge={c.badge} />
      </div>
      <dl className="mt-3 space-y-2 text-sm">
        {c.creatorName && (
          <div className="flex gap-3">
            <dt className="w-28 shrink-0 text-ash">{c.badge === "shared" ? "Original creator" : "Made by"}</dt>
            <dd>
              {creatorHasProfile ? (
                <Link href={`/painters/${c.creatorSlug}`} className="text-gold-bright hover:underline">
                  {c.creatorName}
                </Link>
              ) : (
                c.creatorName
              )}
            </dd>
          </div>
        )}
        {c.badge === "shared" && (painter || c.sharedByName || c.painterName) && (
          <div className="flex gap-3">
            <dt className="w-28 shrink-0 text-ash">Shared by</dt>
            <dd>
              {painter ? (
                <Link href={`/painters/${painter.slug}`} className="text-gold-bright hover:underline">
                  {painter.name}
                </Link>
              ) : (
                c.sharedByName || c.painterName
              )}
            </dd>
          </div>
        )}
        {!c.creatorName && (painter || c.painterName) && (
          <div className="flex gap-3">
            <dt className="w-28 shrink-0 text-ash">By</dt>
            <dd>
              {painter ? (
                <Link href={`/painters/${painter.slug}`} className="text-gold-bright hover:underline">
                  {painter.name}
                </Link>
              ) : (
                c.painterName
              )}
            </dd>
          </div>
        )}
        {s.sourceUrl && (
          <div className="flex gap-3">
            <dt className="w-28 shrink-0 text-ash">Original post</dt>
            <dd>
              <a href={s.sourceUrl} className="text-gold-bright hover:underline" rel="noopener" target="_blank">
                View on {SOURCE.name} ↗
              </a>
            </dd>
          </div>
        )}
      </dl>
      {c.badge && <p className="mt-3 text-xs text-ash">{BADGES[c.badge].label === "Shared find" ? "Found and shared by a fan — all credit to the original creator." : c.badge === "bounty" ? "Painted to fulfil a community request." : "Shared by the painter who made it."}</p>}
    </section>
  );
}

export default async function SchemePage({ params }: Props) {
  const s = await getSchemeWithShots((await params).slug);
  if (!s) notFound();
  const faction = factionOf(s.faction);
  const more = SCHEMES.filter((x) => x.faction === s.faction && x.slug !== s.slug)
    .sort((a, b) => b.copies - a.copies)
    .slice(0, 3);
  const url = absoluteUrl(schemeHref(s));
  const maker = s.credit.creatorName || s.credit.painterName;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: `${s.name} — Dawn of War 4 Army Painter scheme`,
            identifier: s.code,
            description: s.description || `${faction.name} color scheme for Dawn of War 4.`,
            url,
            dateCreated: s.createdAt,
            image: s.images.length ? s.images : undefined,
            genre: "Dawn of War IV Army Painter scheme",
            about: { "@type": "VideoGame", name: "Warhammer 40,000: Dawn of War IV" },
            author: maker ? { "@type": "Person", name: maker } : undefined,
            isBasedOn: s.sourceUrl ?? undefined,
            interactionStatistic: [
              { "@type": "InteractionCounter", interactionType: "https://schema.org/LikeAction", userInteractionCount: s.upvotes },
              { "@type": "InteractionCounter", interactionType: "https://schema.org/ShareAction", userInteractionCount: s.copies },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: site.name, item: site.url },
              { "@type": "ListItem", position: 2, name: faction.name, item: absoluteUrl(`/factions/${s.faction}`) },
              ...(s.subfaction
                ? [{ "@type": "ListItem", position: 3, name: s.subfaction, item: absoluteUrl(subHref(s.faction, s.subfaction)) }]
                : []),
              { "@type": "ListItem", position: s.subfaction ? 4 : 3, name: s.name, item: url },
            ],
          },
        ]}
      />

      <nav aria-label="Breadcrumb" className="text-sm text-ash">
        <ol className="flex flex-wrap gap-2">
          <li><Link href="/schemes" className="hover:text-parchment">Archive</Link></li>
          <li aria-hidden>/</li>
          <li><Link href={`/factions/${s.faction}`} className="hover:text-parchment">{faction.name}</Link></li>
          <li aria-hidden>/</li>
          {s.subfaction && (
            <>
              <li><Link href={subHref(s.faction, s.subfaction)} className="hover:text-parchment">{s.subfaction}</Link></li>
              <li aria-hidden>/</li>
            </>
          )}
          <li aria-current="page" className="text-parchment">{s.name}</li>
        </ol>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.35fr_1fr]">
        <div className="self-start">
          <div className="plate-cut overflow-hidden border border-rivet bg-hull">
            {s.images.length ? (
              <Gallery images={s.images} name={s.name} />
            ) : (
              <div className="aspect-[4/3]">
                <NoShot scheme={s} />
              </div>
            )}
          </div>
          <ColorDots colors={s.colors} palette={s.palette} className="mt-3" />
          <div className="mt-6">
            <AddShots slug={s.slug} name={s.name} empty={!s.images.length} />
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <div>
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 font-display text-xs uppercase tracking-widest text-void"
              style={{ background: faction.accent }}
            >
              <FactionGlyph slug={s.faction} className="size-3.5" />
              {faction.name}
              {s.subfaction && ` › ${s.subfaction}`}
            </span>
            <h1 className="mt-3 font-display text-4xl uppercase leading-tight tracking-wide sm:text-5xl">{s.name}</h1>
            <p className="mt-2 text-ash">
              {maker && <>made by <span className="text-parchment">{maker}</span> · </>}
              Added {new Date(s.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </p>
            {s.description && <p className="mt-4 text-lg">{s.description}</p>}
          </div>

          <div>
            <p className="mb-2 text-xs uppercase tracking-widest text-ash">Scheme code · case-sensitive</p>
            <CopyButton code={s.code} name={s.name} size="lg" />
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <Stats code={s.code} upvotes={s.upvotes} copies={s.copies} />
            <ArmyButton slug={s.slug} name={s.name} large />
          </div>

          <Credits s={s} />

          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-rivet py-5 text-sm">
            <dt className="text-ash">Painter mode</dt>
            <dd>{s.mode === "advanced" ? "Per unit (Advanced)" : "Whole army (Basic)"}</dd>
            <dt className="text-ash">Lore</dt>
            <dd>{s.lore === "canon" ? "Canon" : "Custom / homebrew"}</dd>
            {s.styles.length > 0 && (
              <>
                <dt className="text-ash">Style</dt>
                <dd>{s.styles.join(", ")}</dd>
              </>
            )}
          </dl>

          <ShareRow url={url} title={s.name} />

          <details className="hud p-4" open>
            <summary className="cursor-pointer font-display uppercase tracking-widest text-gold">How to apply this scheme</summary>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-ash">
              <li>Copy the code above.</li>
              <li>In Dawn of War 4, open the <strong className="text-parchment">Army Painter</strong>.</li>
              <li>Press <strong className="text-parchment">+</strong> at the bottom right of your schemes (not styles) → <strong className="text-parchment">Redeem Scheme Code</strong>.</li>
              <li>Paste, confirm — your army is painted.</li>
            </ol>
          </details>
        </div>
      </div>

      {more.length > 0 && (
        <section className="mt-20" aria-labelledby="more-h">
          <h2 id="more-h" className="font-display text-2xl uppercase tracking-wide">More {faction.name} schemes</h2>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((m) => (
              <li key={m.slug}><SchemeCard scheme={toCard(m)} /></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
