import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddShots } from "@/components/AddShots";
import { ArmyButton } from "@/components/ArmyButton";
import { CompareToggle } from "@/components/CompareToggle";
import { CopyButton } from "@/components/CopyButton";
import { ShareRow } from "@/components/DetailActions";
import { Gallery } from "@/components/Gallery";
import { JsonLd } from "@/components/JsonLd";
import { Avatar, BadgeChip, FactionGlyph, NoShot, SchemeCard } from "@/components/SchemeCard";
import { UpvoteButton } from "@/components/UpvoteButton";
import { CopyCount } from "@/components/LiveCounts";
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
    },
    twitter: { card: "summary_large_image", title, description },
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

      <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-[1.35fr_1fr] lg:grid-rows-[auto_1fr]">
        {/* ===== Visual: framed like the unit cards ===== */}
        <div className="order-1 self-start lg:order-none lg:col-start-1 lg:row-start-1">
          <div className="plate-cut relative bg-hull ring-1 ring-rivet">
            <span aria-hidden className="absolute inset-y-0 left-0 z-20 w-1" style={{ background: faction.accent }} />
            <div className="flex items-center justify-between gap-3 border-b border-rivet px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em]">
              <span className="flex min-w-0 items-center gap-2 text-parchment/85">
                <span style={{ color: faction.accent }}>
                  <FactionGlyph slug={s.faction} className="size-3.5" />
                </span>
                <span className="truncate">
                  {faction.name}
                  {s.subfaction && (
                    <>
                      {" "}
                      <span className="text-gold">//</span> {s.subfaction}
                    </>
                  )}
                </span>
              </span>
              <span className="shrink-0 text-ash">◫ {s.images.length} {s.images.length === 1 ? "shot" : "shots"}</span>
            </div>
            {s.images.length ? (
              <Gallery images={s.images} name={s.name} />
            ) : (
              <div className="aspect-[4/3]">
                <NoShot scheme={s} />
              </div>
            )}
            <div className="flex h-2.5 gap-px border-t border-rivet bg-steel" role="img" aria-label={`Colors: ${s.colors.join(", ")}`}>
              {(s.palette.length ? s.palette : ["#2a2e35"]).map((c, i) => (
                <span key={i} className="flex-1" style={{ background: c, boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.14)" }} />
              ))}
            </div>
          </div>
          {s.colors.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-widest text-ash" aria-label="Main colors">
              {s.colors.map((c, i) => (
                <li key={c}>
                  <Link href={`/match?c=${(s.palette[i] ?? "").replace("#", "")}`} className="inline-flex items-center gap-1.5 hover:text-gold-bright" title={`Find schemes with ${c}`}>
                    <span className="size-2.5 ring-1 ring-white/25" style={{ background: s.palette[i] ?? "#555" }} aria-hidden />
                    {c}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* mobile: after the dossier · desktop: under the gallery */}
        <div className="order-3 self-start lg:order-none lg:col-start-1 lg:row-start-2">
          <AddShots slug={s.slug} name={s.name} empty={!s.images.length} />
        </div>

        {/* ===== Dossier ===== */}
        <div className="order-2 flex flex-col gap-5 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-gold">Scheme file · {s.code}</p>
            <h1 className="mt-2 font-display text-4xl uppercase leading-none tracking-wide sm:text-5xl">{s.name}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ash">
              {s.credit.badge && (
                <span style={{ color: BADGES[s.credit.badge].tone }}>
                  {BADGES[s.credit.badge].icon} {BADGES[s.credit.badge].label}
                </span>
              )}
              {maker && (
                <>
                  <span aria-hidden>—</span>
                  <Avatar
                    name={maker}
                    src={s.credit.badge === "shared" ? s.credit.creatorAvatar : s.credit.painterAvatar ?? s.credit.creatorAvatar}
                    className="size-5 text-[10px]"
                  />
                  <span className="text-parchment">{maker}</span>
                </>
              )}
            </p>
            {s.description && <p className="mt-4 text-lg leading-relaxed">{s.description}</p>}
          </div>

          <div>
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.25em] text-ash">Scheme code · case-sensitive</p>
            <CopyButton code={s.code} name={s.name} variant="command" size="lg" />
          </div>

          {/* readout strip */}
          <div className="hud grid grid-cols-4 divide-x divide-rivet font-mono text-xs">
            <div className="grid place-items-center p-3">
              <span className="text-base"><UpvoteButton code={s.code} upvotes={s.upvotes} compact /></span>
              <span className="mt-0.5 text-[10px] uppercase tracking-widest text-ash">Upvotes</span>
            </div>
            <div className="grid place-items-center p-3">
              <span className="text-base text-parchment"><CopyCount code={s.code} base={s.copies} compact={false} /></span>
              <span className="text-[10px] uppercase tracking-widest text-ash">Copies</span>
            </div>
            <div className="grid place-items-center p-3">
              <span className="text-base text-parchment">{s.images.length}</span>
              <span className="text-[10px] uppercase tracking-widest text-ash">Shots</span>
            </div>
            <div className="grid place-items-center p-3">
              <ArmyButton slug={s.slug} name={s.name} />
              <span className="mt-0.5 text-[10px] uppercase tracking-widest text-ash">My Army</span>
            </div>
          </div>

          <CompareToggle item={{ slug: s.slug, name: s.name, image: s.images[0] ?? null }} large />

          {/* data-slate */}
          <dl className="grid grid-cols-[110px_1fr] gap-y-2.5 border-y border-rivet py-4 text-sm">
            <dt className="font-mono text-[11px] uppercase tracking-widest text-ash">Mode</dt>
            <dd>{s.mode === "advanced" ? "Per unit (Advanced)" : "Whole army (Basic)"}</dd>
            <dt className="font-mono text-[11px] uppercase tracking-widest text-ash">Lore</dt>
            <dd>{s.lore === "canon" ? "Canon" : "Custom / homebrew"}</dd>
            {s.styles.length > 0 && (
              <>
                <dt className="font-mono text-[11px] uppercase tracking-widest text-ash">Style</dt>
                <dd>{s.styles.join(", ")}</dd>
              </>
            )}
            <dt className="font-mono text-[11px] uppercase tracking-widest text-ash">Added</dt>
            <dd>{new Date(s.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</dd>
          </dl>

          <Credits s={s} />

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
