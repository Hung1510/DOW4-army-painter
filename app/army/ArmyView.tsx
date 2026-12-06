"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SchemeCard } from "@/components/SchemeCard";
import { useToast } from "@/components/Toast";
import { useArmy } from "@/components/useArmy";
import type { CardScheme } from "@/lib/constants";

export function ArmyView() {
  const { army } = useArmy();
  const toast = useToast();
  const [list, setList] = useState<CardScheme[] | null>(null);

  useEffect(() => {
    if (!army.length) return setList([]);
    fetch(`/api/schemes?slugs=${army.map(encodeURIComponent).join(",")}`)
      .then((r) => r.json())
      .then(setList)
      .catch(() => setList([]));
  }, [army]);

  const copyAll = async () => {
    if (!list?.length) return;
    const text = list.map((s) => `${s.name} — ${s.code}`).join("\n");
    await navigator.clipboard.writeText(text).catch(() => {});
    toast(`Copied ${list.length} codes as a list`);
  };

  if (list === null) return <p className="text-ash">Loading your army…</p>;
  if (!list.length)
    return (
      <div className="hud p-10 text-center">
        <p className="font-display text-2xl uppercase">No units recruited yet</p>
        <p className="mt-2 text-ash">Press ☆ on any scheme to add it here. Saved in this browser — no account needed.</p>
        <Link href="/schemes" className="mt-6 inline-block bg-gold px-5 py-3 font-display uppercase tracking-widest text-void hover:bg-gold-bright">
          Browse schemes
        </Link>
      </div>
    );

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-ash">
          {list.length} {list.length === 1 ? "scheme" : "schemes"} saved
        </p>
        <button
          type="button"
          onClick={copyAll}
          className="border border-gold/60 px-4 py-2 font-display text-sm uppercase tracking-widest text-gold-bright hover:bg-gold hover:text-void"
        >
          Copy all codes
        </button>
      </div>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => (
          <li key={s.slug}>
            <SchemeCard scheme={s} />
          </li>
        ))}
      </ul>
    </>
  );
}
