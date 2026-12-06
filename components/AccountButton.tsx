"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "./SchemeCard";

type Me = { name: string; avatar: string | null; painterSlug: string | null } | null;

export function AccountButton({ mobile = false }: { mobile?: boolean }) {
  const [me, setMe] = useState<Me | undefined>(undefined);
  const path = usePathname();
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then(setMe)
      .catch(() => setMe(null));
  }, []);

  if (me === undefined) return <span className={mobile ? "hidden" : "hidden size-9 sm:block"} aria-hidden />;
  if (!me)
    return (
      <Link
        href={`/login?next=${encodeURIComponent(path)}`}
        className={mobile ? "block px-3 py-3 font-display uppercase tracking-widest" : "hidden border border-rivet px-3 py-2 font-display text-sm uppercase tracking-widest text-ash hover:border-ash hover:text-parchment sm:block"}
      >
        Sign in
      </Link>
    );
  return (
    <Link
      href="/me"
      title={`${me.name} — your dashboard`}
      aria-label={`Your dashboard (${me.name})`}
      className={mobile ? "flex items-center gap-2 px-3 py-3 font-display uppercase tracking-widest" : "hidden items-center gap-2 border border-rivet py-1 pl-1 pr-3 hover:border-ash sm:flex"}
    >
      <Avatar name={me.name} src={me.avatar} className="size-7 text-xs" />
      <span className={mobile ? "" : "hidden max-w-24 truncate text-sm xl:inline"}>{mobile ? `My dashboard (${me.name})` : me.name}</span>
    </Link>
  );
}
