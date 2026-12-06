import Link from "next/link";
import { FACTIONS, IS_DEMO, SOURCE, factionList } from "@/lib/data";
import { site } from "@/lib/site";
import { Logo } from "./Header";
import { VisitCount } from "./VisitCount";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-rivet bg-hull">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="font-display text-lg uppercase tracking-[0.16em]">
              DoW4 <span className="text-gold">Codex</span>
            </span>
          </div>
          <p className="mt-3 max-w-md text-sm text-ash">
            The searchable archive of <strong className="text-parchment">Dawn of War 4 Army Painter codes</strong>.
            Find a scheme, copy the code, redeem it in-game.
          </p>
          {!IS_DEMO && (
            <p className="mt-4 max-w-md border-l-2 border-gold pl-3 text-sm text-ash">
              Schemes and screenshots are shared with permission from{" "}
              <a href={SOURCE.url} className="text-gold-bright hover:underline" rel="noopener">
                {SOURCE.name}
              </a>
              . All credit belongs to the original creators and the painters who shared them.
            </p>
          )}
          <VisitCount />
          <p className="mt-6 max-w-md text-xs text-ash/80">
            Unofficial fan project. Not affiliated with Games Workshop, KING Art Games or Deep Silver.
            Warhammer 40,000 and Dawn of War are trademarks of their respective owners.
          </p>
        </div>
        <nav aria-label="Factions">
          <h2 className="font-display text-sm uppercase tracking-widest text-gold">Factions</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {factionList().map((slug) => (
              <li key={slug}>
                <Link className="text-ash hover:text-parchment" href={`/factions/${slug}`}>
                  {FACTIONS[slug].name} color schemes
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Site">
          <h2 className="font-display text-sm uppercase tracking-widest text-gold">{site.name}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ["/schemes", "Browse all schemes"],
              ["/random", "Random scheme"],
              ["/match", "Color Match"],
              ["/compare", "Compare schemes"],
              ["/requests", "Open requests"],
              ["/painters", "Painter leaderboard"],
              ["/submit", "Submit a scheme"],
              ["/guide", "How to redeem codes"],
              ["/stats", "Site stats"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link className="text-ash hover:text-parchment" href={href}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
