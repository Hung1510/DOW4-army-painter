import Image from "next/image";
import Link from "next/link";
import { BADGES, COLOR_HEX, factionOf, type CardScheme } from "@/lib/constants";
import { ArmyButton } from "./ArmyButton";
import { CompareToggle } from "./CompareToggle";
import { CopyButton } from "./CopyButton";
import { CopyCount } from "./LiveCounts";
import { UpvoteButton } from "./UpvoteButton";

const fmt = new Intl.NumberFormat("en", { notation: "compact" });

export function FactionGlyph({ slug, className = "size-3.5" }: { slug: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d={factionOf(slug).glyph} fillRule="evenodd" />
    </svg>
  );
}

export function BadgeChip({ badge, className = "" }: { badge: CardScheme["badge"]; className?: string }) {
  if (!badge) return null;
  const b = BADGES[badge];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm bg-void/85 px-2 py-0.5 text-xs font-semibold backdrop-blur ${className}`}
      style={{ color: b.tone }}
    >
      <span aria-hidden>{b.icon}</span>
      {b.label}
    </span>
  );
}

export function Avatar({ name, src, className = "size-5 text-[10px]" }: { name: string; src?: string | null; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" aria-hidden className={`shrink-0 rounded-full object-cover ${className}`} loading="lazy" referrerPolicy="no-referrer" />;
  }
  // deterministic tint per painter so the same name always gets the same color
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full font-bold text-void ${className}`}
      style={{ background: `hsl(${hue} 45% 62%)` }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/** Shown when a scheme has no screenshot yet — invites players to add one instead of faking art. */
export function NoShot({ scheme, compact = false }: { scheme: Pick<CardScheme, "faction" | "colors">; compact?: boolean }) {
  const f = factionOf(scheme.faction);
  return (
    <div className="bg-grim relative grid h-full w-full place-items-center bg-plate">
      <div className="flex flex-col items-center gap-2 text-center">
        <span style={{ color: f.accent }} className="opacity-60">
          <FactionGlyph slug={scheme.faction} className={compact ? "size-8" : "size-14"} />
        </span>
        <span className="font-display text-xs uppercase tracking-[0.25em] text-ash">No screenshot yet</span>
        {!compact && <span className="text-xs text-gold">Post one ↓</span>}
      </div>
    </div>
  );
}

export function ColorDots({ colors, palette, className = "" }: { colors: string[]; palette?: string[]; className?: string }) {
  if (!colors.length) return null;
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`} aria-label={`Colors: ${colors.join(", ")}`}>
      {colors.map((c, i) => (
        <li key={c} title={c} className="size-3.5 rounded-full border border-white/25" style={{ background: palette?.[i] ?? COLOR_HEX[c] ?? "#555" }} />
      ))}
    </ul>
  );
}

/**
 * Scheme "unit card": portrait screenshot with name + credit overlaid, faction stripe,
 * palette bar, and a single command button for the code. Whole card links to the scheme;
 * copy / upvote / My Army stay independent. Hover/focus shows selection brackets; [C] copies.
 */
export function SchemeCard({ scheme, priority = false }: { scheme: CardScheme; maxCopies?: number; priority?: boolean }) {
  const f = factionOf(scheme.faction);
  const sub = scheme.subfaction || (scheme.lore === "custom" ? "Homebrew" : "Canon");
  const badge = scheme.badge ? BADGES[scheme.badge] : null;

  return (
    <article data-card className="group relative flex h-full flex-col">
      <span aria-hidden className="brackets pointer-events-none absolute z-20" />
      <div className="plate-cut relative flex h-full flex-col bg-hull ring-1 ring-rivet transition group-hover:ring-steel">
        {/* faction banner stripe */}
        <span aria-hidden className="absolute inset-y-0 left-0 z-10 w-1" style={{ background: f.accent }} />

        <div className="relative aspect-[4/5] overflow-hidden bg-void">
          {scheme.image ? (
            <Image
              src={scheme.image}
              alt={`${scheme.name} — ${f.name} Army Painter scheme in Dawn of War 4`}
              fill
              sizes="(min-width:1280px) 300px, (min-width:640px) 45vw, 100vw"
              className="object-cover object-top transition duration-700 group-hover:scale-105"
              priority={priority}
            />
          ) : (
            <NoShot scheme={scheme} />
          )}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-void via-void/30 to-transparent" />
          <div aria-hidden className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-void/80 to-transparent" />

          {/* top HUD line */}
          <div className="absolute inset-x-3 top-2.5 flex items-start justify-between gap-2 pl-1">
            <p className="flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-parchment/85">
              <span style={{ color: f.accent }}>
                <FactionGlyph slug={scheme.faction} className="size-3" />
              </span>
              <span className="truncate">
                {f.name} <span className="text-gold">//</span> {sub}
              </span>
            </p>
            <div className="flex shrink-0 items-center gap-1">
              {scheme.mode === "advanced" && (
                <span className="grid h-5 place-items-center bg-void/80 px-1.5 font-mono text-[10px] text-gold-bright" title="Advanced (per-unit) painter">
                  ADV
                </span>
              )}
              {badge && (
                <span className="grid size-5 place-items-center bg-void/80 text-xs" style={{ color: badge.tone }} title={badge.label} aria-label={badge.label}>
                  {badge.icon}
                </span>
              )}
              {scheme.shots > 0 && (
                <span className="grid h-5 place-items-center bg-void/80 px-1.5 font-mono text-[10px]" title={`${scheme.shots} screenshots`}>
                  ◫ {scheme.shots}
                </span>
              )}
            </div>
          </div>

          {/* name + credit over the image */}
          <div className="absolute inset-x-0 bottom-2 px-4">
            <h3 className="font-display text-xl font-semibold uppercase leading-none tracking-wide drop-shadow-[0_2px_6px_rgb(0_0_0/0.9)]">
              <Link href={`/schemes/${scheme.slug}`} className="after:absolute after:inset-0 after:z-10 hover:text-gold-bright">
                {scheme.name}
              </Link>
            </h3>
            <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-xs text-parchment/80">
              <Avatar name={scheme.byName} src={scheme.avatar} className="size-4 text-[9px]" />
              <span className="truncate">{scheme.byName}</span>
            </p>
          </div>
        </div>

        {/* palette bar */}
        <div className="flex h-2 gap-px border-y border-rivet bg-steel" aria-label={`Colors: ${scheme.colors.join(", ")}`} role="img">
          {(scheme.palette.length ? scheme.palette : ["#2a2e35"]).map((c, i) => (
            <span key={i} className="flex-1" style={{ background: c, boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.14)" }} title={scheme.colors[i]} />
          ))}
        </div>

        <div className="flex flex-1 flex-col justify-end gap-2 p-3 pl-4">
          <CopyButton code={scheme.code} name={scheme.name} variant="command" />
          <div className="flex items-center justify-between font-mono text-xs text-ash">
            <UpvoteButton code={scheme.code} upvotes={scheme.upvotes} compact />
            <span title="Times this code was copied">
              ⧉ <span className="text-parchment"><CopyCount code={scheme.code} base={scheme.copies} /></span> copies
            </span>
            <span className="flex gap-1.5">
              <CompareToggle item={{ slug: scheme.slug, name: scheme.name, image: scheme.image }} />
              <ArmyButton slug={scheme.slug} name={scheme.name} />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
