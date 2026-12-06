import Image from "next/image";
import Link from "next/link";
import { BADGES, COLOR_HEX, factionOf, type CardScheme } from "@/lib/constants";
import { ArmyButton } from "./ArmyButton";
import { CopyButton } from "./CopyButton";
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
 * Scheme card — screenshot first. Whole card links to the scheme; Copy / upvote / My Army
 * stay independent buttons. Hover or focus shows RTS selection brackets; [C] copies.
 */
export function SchemeCard({ scheme, priority = false }: { scheme: CardScheme; maxCopies?: number; priority?: boolean }) {
  const f = factionOf(scheme.faction);
  const subtitle = scheme.subfaction || (scheme.lore === "custom" ? "Custom" : "Canon");

  return (
    <article data-card className="group relative flex h-full flex-col">
      <span aria-hidden className="brackets pointer-events-none absolute z-20" />
      <div className="relative flex h-full flex-col overflow-hidden rounded-sm border border-rivet bg-hull transition-colors group-hover:border-steel">
        <div className="relative aspect-[4/3] overflow-hidden bg-void">
          {scheme.image ? (
            <Image
              src={scheme.image}
              alt={`${scheme.name} — ${f.name} Army Painter scheme in Dawn of War 4`}
              fill
              sizes="(min-width:1280px) 300px, (min-width:640px) 45vw, 100vw"
              className="object-cover transition duration-500 group-hover:scale-[1.04]"
              priority={priority}
            />
          ) : (
            <NoShot scheme={scheme} />
          )}
          <BadgeChip badge={scheme.badge} className="absolute left-2 top-2" />
          <div className="absolute right-2 top-2 flex gap-1.5">
            {scheme.mode === "advanced" && (
              <span className="rounded-sm bg-void/85 px-2 py-0.5 text-xs font-semibold text-gold-bright" title="Advanced (per-unit) painter mode">
                [A]
              </span>
            )}
            {scheme.shots > 0 && (
              <span className="rounded-sm bg-void/85 px-2 py-0.5 text-xs font-semibold">
                {scheme.shots} shot{scheme.shots > 1 ? "s" : ""}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-2.5 p-4">
          <h3 className="font-display text-lg font-semibold uppercase leading-tight tracking-wide">
            <Link href={`/schemes/${scheme.slug}`} className="after:absolute after:inset-0 after:z-10 hover:text-gold-bright">
              {scheme.name}
            </Link>
          </h3>
          <p className="flex items-center gap-1.5 text-sm text-ash">
            <span className="size-2" style={{ background: f.accent }} aria-hidden />
            {f.name} · {subtitle}
          </p>
          <p className="flex min-w-0 items-center gap-1.5 text-sm text-ash">
            <span className="shrink-0 whitespace-nowrap">{scheme.byPrefix}</span>
            <Avatar name={scheme.byName} src={scheme.avatar} />
            <span className="truncate font-semibold text-parchment">{scheme.byName}</span>
          </p>
          <ColorDots colors={scheme.colors} palette={scheme.palette} />

          <div className="mt-auto pt-1">
            <CopyButton code={scheme.code} name={scheme.name} variant="split" />
          </div>
          <div className="flex items-center gap-3">
            <UpvoteButton code={scheme.code} upvotes={scheme.upvotes} />
            <span className="text-sm text-ash">
              <strong className="text-parchment">{fmt.format(scheme.copies)}</strong> copies
            </span>
            <span className="ml-auto">
              <ArmyButton slug={scheme.slug} name={scheme.name} />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
