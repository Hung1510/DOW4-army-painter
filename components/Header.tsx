"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/lib/site";
import { AccountButton } from "./AccountButton";
import { useArmy } from "./useArmy";

const NAV = [
  { href: "/schemes", label: "Browse" },
  { href: "/match", label: "Color Match" },
  { href: "/requests", label: "Requests" },
  { href: "/painters", label: "Painters" },
  { href: "/guide", label: "Guide" },
];

const compact = new Intl.NumberFormat("en", { notation: "compact" });

export type HudTotals = { schemes: number; painters: number; copies: number };

export function Header({ hud }: { hud: HudTotals }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const { army } = useArmy();
  useEffect(() => setOpen(false), [path]);
  const active = (href: string) => path.startsWith(href);

  return (
    <header className="sticky top-0 z-50 border-b border-rivet/80 bg-void/90 backdrop-blur-md">
      <div className="hazard h-[3px] opacity-80" aria-hidden />
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-5 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label={`${site.name} — home`}>
          <Logo />
          <span className="font-display text-lg font-semibold uppercase tracking-[0.16em]">
            DoW4 <span className="text-gold">Codex</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={active(n.href) ? "page" : undefined}
                  className={`relative px-3 py-2 font-display text-sm uppercase tracking-widest transition-colors ${
                    active(n.href) ? "text-gold-bright" : "text-ash hover:text-parchment"
                  }`}
                >
                  {n.label}
                  {active(n.href) && <span aria-hidden className="absolute inset-x-3 -bottom-[13px] h-0.5 bg-gold" />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* RTS resource readout */}
        <dl className="hud ml-auto hidden items-center divide-x divide-rivet font-mono text-xs lg:flex" aria-label="Library totals">
          {[
            ["⬢", "Schemes", hud.schemes],
            ["☗", "Painters", hud.painters],
            ["⧉", "Copies", hud.copies],
          ].map(([icon, label, v]) => (
            <div key={label as string} className="flex items-center gap-1.5 px-3 py-1.5" title={label as string}>
              <dt className="text-gold" aria-label={label as string}>
                {icon}
              </dt>
              <dd className="tabular-nums text-parchment">{compact.format(v as number)}</dd>
            </div>
          ))}
        </dl>

        <Link
          href="/army"
          className="relative ml-auto hidden items-center gap-1.5 border border-rivet px-3 py-2 font-display text-sm uppercase tracking-widest text-ash hover:border-ash hover:text-parchment sm:flex lg:ml-0"
          aria-label={`My Army, ${army.length} saved`}
        >
          ★ <span className="hidden xl:inline">My Army</span>
          {army.length > 0 && <span className="bg-gold px-1.5 text-xs text-void">{army.length}</span>}
        </Link>
        <AccountButton />
        <Link
          href="/submit"
          className="plate-cut hidden bg-gold px-4 py-2 font-display text-sm font-semibold uppercase tracking-widest text-void transition hover:bg-gold-bright sm:inline-block"
        >
          Submit
        </Link>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "?" }))}
          className="hidden size-9 place-items-center border border-rivet text-ash hover:text-parchment xl:grid"
          aria-label="Show keyboard hotkeys"
          title="Hotkeys (?)"
        >
          ?
        </button>

        <button
          type="button"
          className="ml-auto p-2 sm:ml-0 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-rivet bg-hull md:hidden">
          <ul className="flex flex-col p-2">
            {[...NAV, { href: "/army", label: `My Army (${army.length})` }, { href: "/submit", label: "Submit a scheme" }].map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={active(n.href) ? "page" : undefined}
                  className={`block px-3 py-3 font-display uppercase tracking-widest ${
                    active(n.href) ? "text-gold-bright" : "text-parchment"
                  }`}
                >
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <AccountButton mobile />
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <path d="M16 2 L29 8 V18 Q29 26 16 30 Q3 26 3 18 V8 Z" fill="#d9a93a" />
      <path d="M16 6 L25 10 V18 Q25 23.5 16 26.5 Q7 23.5 7 18 V10 Z" fill="#0b0c0e" />
      <path d="M10 11h12v3H10zM10 16h12v3H10zM13 21h6v2h-6z" fill="#d9a93a" />
    </svg>
  );
}
