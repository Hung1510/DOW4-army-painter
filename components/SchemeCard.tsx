import Image from "next/image";
import Link from "next/link";
import { BADGES, factionOf, type CardScheme } from "@/lib/constants";
import { ArmyButton } from "./ArmyButton";
import { CopyButton } from "./CopyButton";
import { PaletteStrip, SchemePreview } from "./SchemePreview";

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
      className={`inline-flex items-center gap-1 bg-void/85 px-1.5 py-0.5 font-display text-[11px] uppercase tracking-widest backdrop-blur ${className}`}
      style={{ color: b.tone }}
      title={b.label}
    >
      <span aria-hidden>{b.icon}</span>
      {b.label}
    </span>
  );
}

/**
 * Scheme "unit card". Whole card links to the detail page; Copy and My Army stay
 * independent buttons. Hover/focus shows RTS selection brackets; [C] copies the hovered card.
 */
export function SchemeCard({
  scheme,
  maxCopies = 1000,
  priority = false,
}: {
  scheme: CardScheme;
  maxCopies?: number;
  priority?: boolean;
}) {
  const f = factionOf(scheme.faction);
  const pop = Math.max(0.04, Math.min(1, Math.log10(scheme.copies + 1) / Math.log10(maxCopies + 1)));

  return (
    <article data-card className="group relative flex h-full flex-col bg-hull">
      <span aria-hidden className="brackets pointer-events-none absolute z-20" />
      <div className="relative flex h-full flex-col border border-rivet transition-colors group-hover:border-steel">
        <div className="relative aspect-[4/3] overflow-hidden bg-void">
          {scheme.image ? (
            <Image
              src={scheme.image}
              alt={`${scheme.name} — ${f.name} Army Painter scheme in Dawn of War 4`}
              fill
              sizes="(min-width:1280px) 380px, (min-width:640px) 45vw, 100vw"
              className="object-cover transition duration-500 group-hover:scale-[1.04]"
              priority={priority}
            />
          ) : (
            <SchemePreview
              palette={scheme.palette}
              code={scheme.code}
              className="h-full w-full transition duration-500 group-hover:scale-[1.04]"
            />
          )}
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-hull to-transparent" />
          <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 font-display text-[11px] uppercase tracking-widest text-void"
              style={{ background: f.accent }}
            >
              <FactionGlyph slug={scheme.faction} className="size-3" />
              {f.name}
            </span>
            {scheme.mode === "advanced" && (
              <span
                className="bg-void/85 px-1.5 py-0.5 font-display text-[11px] uppercase tracking-widest text-gold-bright"
                title="Advanced (per-unit) painter mode"
              >
                [A]
              </span>
            )}
          </div>
          <BadgeChip badge={scheme.badge} className="absolute right-2 top-2" />
          {scheme.subfaction && (
            <span className="absolute bottom-2 left-3 font-display text-xs uppercase tracking-[0.2em] text-parchment/90">
              {scheme.subfaction}
            </span>
          )}
        </div>
        <PaletteStrip palette={scheme.palette} />

        <div className="flex flex-1 flex-col gap-3 p-4">
          <div>
            <h3 className="font-display text-lg uppercase leading-tight tracking-wide">
              <Link href={`/schemes/${scheme.slug}`} className="after:absolute after:inset-0 hover:text-gold-bright">
                {scheme.name}
              </Link>
            </h3>
            <p className="mt-1 truncate text-sm text-ash">{scheme.byline}</p>
          </div>

          {/* popularity as a segmented unit health bar */}
          <div className="flex items-center gap-2" title={`${scheme.copies} copies`}>
            <div className="h-1.5 flex-1 bg-plate">
              <div className="hp h-full bg-toxic/80" style={{ width: `${pop * 100}%` }} />
            </div>
            <span className="w-20 text-right text-xs tabular-nums text-ash">
              {fmt.format(scheme.copies)} copies
            </span>
          </div>

          <div className="mt-auto flex items-center justify-between gap-2">
            <CopyButton code={scheme.code} name={scheme.name} />
            <div className="flex items-center gap-2">
              <span className="text-xs text-ash" title="Upvotes">
                ▲ {fmt.format(scheme.upvotes)}
              </span>
              <ArmyButton slug={scheme.slug} name={scheme.name} />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
