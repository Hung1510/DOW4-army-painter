"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// On the home page, 1–9 jump straight to a faction (like picking a race in a skirmish lobby)
export function FactionHotkeys({ factions }: { factions: string[] }) {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= factions.length) router.push(`/factions/${factions[n - 1]}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [factions, router]);
  return null;
}
