import type { Metadata } from "next";
import { ArmyView } from "./ArmyView";

export const metadata: Metadata = {
  title: "My Army — Saved Schemes",
  robots: { index: false },
};

export default function ArmyPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <p className="font-display text-xs uppercase tracking-[0.3em] text-gold">Roster</p>
      <h1 className="mt-2 font-display text-5xl uppercase tracking-wide">My Army</h1>
      <p className="mt-3 max-w-2xl text-ash">Your shortlist of schemes to try. Hotkey <span className="kbd">A</span> opens it from anywhere.</p>
      <div className="mt-10">
        <ArmyView />
      </div>
    </div>
  );
}
