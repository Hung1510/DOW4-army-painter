"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// RTS-style global hotkeys. Ignored while typing in a field.
export const HOTKEYS: [string, string][] = [
  ["/", "Search schemes"],
  ["1 – 9", "Toggle faction filter (on browse pages)"],
  ["0", "Clear filters"],
  ["C", "Copy code of the hovered / focused card"],
  ["R", "Random scheme"],
  ["A", "Open My Army"],
  ["X", "Add hovered card to Compare"],
  ["S", "Submit a scheme"],
  ["?", "Show this panel"],
  ["Esc", "Close panels / leave search"],
];

export function Hotkeys() {
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable;
      if (e.key === "Escape") {
        setOpen(false);
        if (typing) t.blur();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key) {
        case "/": {
          e.preventDefault();
          const input = document.querySelector<HTMLInputElement>("[data-search]");
          if (input) input.focus();
          else router.push("/schemes");
          break;
        }
        case "?":
          setOpen((o) => !o);
          break;
        case "r":
        case "R":
          router.push("/random");
          break;
        case "a":
        case "A":
          router.push("/army");
          break;
        case "s":
        case "S":
          router.push("/submit");
          break;
        case "x":
        case "X": {
          const card =
            document.querySelector("[data-card]:focus-within") || document.querySelector("[data-card]:hover");
          card?.querySelector<HTMLButtonElement>("button[aria-label*='compare']")?.click();
          break;
        }
        case "c":
        case "C": {
          const card =
            document.querySelector("[data-card]:focus-within") || document.querySelector("[data-card]:hover");
          card?.querySelector<HTMLButtonElement>("[data-copy]")?.click();
          break;
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center bg-void/80 p-4 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hk-title"
        className="hud plate-cut w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="hk-title" className="font-display text-xl uppercase tracking-widest text-gold">
            Command hotkeys
          </h2>
          <button ref={closeRef} onClick={() => setOpen(false)} aria-label="Close" className="px-2 text-ash hover:text-parchment">
            ✕
          </button>
        </div>
        <dl className="mt-5 space-y-2.5">
          {HOTKEYS.map(([k, d]) => (
            <div key={k} className="flex items-center justify-between gap-4 text-sm">
              <dt className="text-ash">{d}</dt>
              <dd className="shrink-0 font-mono text-gold-bright">
                <span className="kbd !min-w-[2.2em] !opacity-100">{k}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
