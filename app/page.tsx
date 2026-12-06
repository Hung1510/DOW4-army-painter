import Image from "next/image";
import Link from "next/link";
import { FactionHotkeys } from "@/components/FactionHotkeys";
import { FactionGlyph, SchemeCard } from "@/components/SchemeCard";
import { SchemePreview } from "@/components/SchemePreview";
import {
  FACTIONS,
  IS_DEMO,
  REQUESTS,
  SCHEMES,
  SOURCE,
  factionList,
  newest,
  schemesByFaction,
  toCard,
  totals,
  trending,
} from "@/lib/data";

const fmt = new Intl.NumberFormat("en");

export default function Home() {
  const t = totals();
  const maxCopies = Math.max(1, ...SCHEMES.map((s) => s.copies));
  // Screenshot wall for the hero (real game screenshots once imported)
  const wall = [...SCHEMES].sort((a, b) => b.upvotes - a.upvotes).slice(0, 14);
  const factions = factionList();

  return (
    <>
      <FactionHotkeys factions={factions} />
      {/* ===== HERO: "select your army" screen ===== */}
      <section className="relative overflow-hidden border-b border-rivet">
        <div aria-hidden className="absolute inset-0 opacity-30">
          <div className="animate-pan flex h-full w-[200%] gap-2">
            {[...wall, ...wall].map((s, i) => (
              <div key={`${s.slug}-${i}`} className="relative h-full min-w-[14%] flex-1 overflow-hidden">
                {s.images[0] ? (
                  <Image src={s.images[0]} alt="" fill sizes="20vw" className="object-cover" loading="lazy" />
                ) : (
                  <SchemePreview palette={s.palette} code={s.code} className="h-full w-full" />
                )}
              </div>
            ))}
          </div>
        </div>
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(90deg,#0b0c0e_25%,rgb(11_12_14/0.75)_60%,rgb(11_12_14/0.45)),linear-gradient(0deg,#0b0c0e,transparent_40%)]"
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-16 sm:px-6 md:pt-24">
          <p className="flex items-center gap-2 font-display text-sm uppercase tracking-[0.3em] text-gold">
            <span className="size-2 animate-pulse bg-toxic" aria-hidden /> Dawn of War IV · Army Painter
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl font-bold uppercase leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
            Every Dawn of War 4 <span className="text-glow text-gold-bright">Army Painter code</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-ash">
            {fmt.format(t.schemes)} color schemes by {fmt.format(t.painters)} painters — with screenshots. Pick an army,
            copy a code, redeem it in-game.
          </p>

          <form action="/schemes" role="search" className="mt-8 flex max-w-2xl">
            <label htmlFor="hero-q" className="sr-only">
              Search Dawn of War 4 color schemes
            </label>
            <div className="relative flex-1">
              <input
                id="hero-q"
                name="q"
                type="search"
                data-search
                placeholder="Search a chapter, clan, dynasty or code…"
                className="w-full border border-r-0 border-rivet bg-hull/90 px-5 py-4 text-base placeholder:text-ash/70 focus:border-gold focus:outline-none"
              />
              <span className="kbd absolute right-4 top-1/2 hidden -translate-y-1/2 text-ash sm:inline-grid" aria-hidden>/</span>
            </div>
            <button
              type="submit"
              className="bg-gold px-6 font-display font-semibold uppercase tracking-widest text-void transition hover:bg-gold-bright"
            >
              Search
            </button>
          </form>

          {/* Faction select — like an RTS skirmish lobby */}
          <h2 className="mt-12 font-display text-xs uppercase tracking-[0.3em] text-ash">Select your army</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {factions.map((f, i) => {
              const fa = FACTIONS[f];
              const cover = schemesByFaction(f).sort((a, b) => b.copies - a.copies)[0];
              return (
                <li key={f}>
                  <Link
                    href={`/factions/${f}`}
                    className="group relative block h-full overflow-hidden border border-rivet bg-hull/80 p-4 backdrop-blur transition hover:border-transparent"
                  >
                    <span aria-hidden className="brackets pointer-events-none absolute z-20" style={{ ["--c" as string]: fa.accent }} />
                    {cover?.images[0] && (
                      <Image
                        src={cover.images[0]}
                        alt=""
                        fill
                        sizes="25vw"
                        className="object-cover opacity-0 transition duration-300 group-hover:opacity-25"
                      />
                    )}
                    <span aria-hidden className="absolute inset-x-0 top-0 h-0.5" style={{ background: fa.accent }} />
                    <span className="relative flex items-start justify-between">
                      <span style={{ color: fa.accent }}>
                        <FactionGlyph slug={f} className="size-7" />
                      </span>
                      <span className="kbd text-ash">{i + 1}</span>
                    </span>
                    <span className="relative mt-3 block font-display text-lg uppercase leading-tight tracking-wide sm:text-xl">
                      {fa.name}
                    </span>
                    <span className="relative mt-0.5 block text-sm text-ash">
                      {schemesByFaction(f).length} schemes →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-ash">
            <Link href="/random" className="hover:text-gold-bright">
              <span className="kbd mr-1.5">R</span> Random scheme
            </Link>
            <Link href="/schemes" className="hover:text-gold-bright">
              <span className="kbd mr-1.5">/</span> Browse all {fmt.format(t.schemes)}
            </Link>
            <Link href="/submit" className="hover:text-gold-bright">
              <span className="kbd mr-1.5">S</span> Share yours
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-20 px-4 pt-16 sm:px-6">
        {!IS_DEMO && (
          <p className="hud flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm text-ash">
            <span className="font-display uppercase tracking-widest text-gold">Archive</span>
            Schemes imported with permission from{" "}
            <a href={SOURCE.url} className="text-gold-bright hover:underline" rel="noopener">
              {SOURCE.name}
            </a>
            — every scheme keeps its creator and sharer credit.
          </p>
        )}

        <section aria-labelledby="trending-h">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-display text-xs uppercase tracking-[0.3em] text-blood">▲ Most deployed</p>
              <h2 id="trending-h" className="mt-1 font-display text-3xl uppercase tracking-wide">
                Most copied schemes
              </h2>
            </div>
            <Link href="/schemes?sort=popular" className="text-sm text-gold hover:underline">
              See all →
            </Link>
          </div>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {trending(6).map((s, i) => (
              <li key={s.slug}>
                <SchemeCard scheme={toCard(s)} maxCopies={maxCopies} priority={i < 3} />
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="new-h">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-display text-xs uppercase tracking-[0.3em] text-toxic">● Reinforcements</p>
              <h2 id="new-h" className="mt-1 font-display text-3xl uppercase tracking-wide">
                Newest schemes
              </h2>
            </div>
            <Link href="/schemes?sort=newest" className="text-sm text-gold hover:underline">
              See all →
            </Link>
          </div>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {newest(4).map((s) => (
              <li key={s.slug}>
                <SchemeCard scheme={toCard(s)} maxCopies={maxCopies} />
              </li>
            ))}
          </ul>
        </section>

        <section className="hud plate-cut relative overflow-hidden p-8 md:p-12">
          <div aria-hidden className="hazard absolute inset-y-0 left-0 w-2" />
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-display text-xs uppercase tracking-[0.3em] text-gold">Open bounties</p>
              <h2 className="mt-1 font-display text-3xl uppercase tracking-wide">Can&apos;t find your chapter?</h2>
              <p className="mt-2 max-w-xl text-ash">
                {REQUESTS.filter((r) => !r.fulfilledBy).length} open requests. Post yours and a painter will build it —
                or take a bounty and get your name on the board.
              </p>
            </div>
            <Link
              href="/requests"
              className="shrink-0 bg-gold px-5 py-3 font-display uppercase tracking-widest text-void hover:bg-gold-bright"
            >
              Request board
            </Link>
          </div>
        </section>

        {/* Real, useful text for search engines (and new players) */}
        <section aria-labelledby="about-h" className="grid gap-8 border-t border-rivet pt-12 md:grid-cols-3">
          <div>
            <h2 id="about-h" className="font-display text-xl uppercase tracking-wide">
              What are Dawn of War 4 Army Painter codes?
            </h2>
            <p className="mt-3 text-sm text-ash">
              Dawn of War IV&apos;s Army Painter can turn a saved color scheme into a short, case-sensitive{" "}
              <strong className="text-parchment">scheme code</strong>. Anyone who redeems it gets the exact same colors
              on their army — no repainting by hand.
            </p>
          </div>
          <div>
            <h2 className="font-display text-xl uppercase tracking-wide">How do I use a code?</h2>
            <p className="mt-3 text-sm text-ash">
              Copy a code here, open the Army Painter, press <strong className="text-parchment">+</strong> under your
              schemes and choose <strong className="text-parchment">Redeem Scheme Code</strong>. Full walkthrough in the{" "}
              <Link href="/guide" className="text-gold underline-offset-4 hover:underline">
                guide
              </Link>
              .
            </p>
          </div>
          <div>
            <h2 className="font-display text-xl uppercase tracking-wide">Which factions are covered?</h2>
            <p className="mt-3 text-sm text-ash">
              {factions.map((f, i) => (
                <span key={f}>
                  <Link href={`/factions/${f}`} className="text-parchment hover:text-gold-bright">
                    {FACTIONS[f].name}
                  </Link>
                  {i < factions.length - 1 ? ", " : ""}
                </span>
              ))}{" "}
              — canon chapters, clans and dynasties plus homebrew, Heresy-era and pop-culture schemes.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
