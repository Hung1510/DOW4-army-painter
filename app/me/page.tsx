import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MySubmissions } from "@/components/MySubmissions";
import { Avatar, SchemeCard } from "@/components/SchemeCard";
import { currentUser, getPainterOwner, pendingClaimFor } from "@/lib/auth";
import { getAllSchemes } from "@/lib/community";
import { PAINTERS, getPainter, painterStats, toCard } from "@/lib/data";
import { canEdit } from "@/lib/permissions";
import { claimProfile, saveBio } from "./actions";

export const metadata: Metadata = { title: "Your dashboard", robots: { index: false } };
export const dynamic = "force-dynamic";

const CLAIM_MSG: Record<string, [string, "ok" | "err"]> = {
  verified: ["✔ Verified automatically — your Steam avatar matches this painter. The profile is yours.", "ok"],
  sent: ["Claim sent. A moderator will review it, usually within a day.", "ok"],
  pending: ["You already have a claim waiting for review.", "err"],
  already: ["You already own a painter profile.", "err"],
  taken: ["That profile has already been claimed by someone else. If that's wrong, contact us.", "err"],
  unknown: ["Pick a painter from the list.", "err"],
  evidence: ["We couldn't verify you automatically — add a short note or link that proves it's you.", "err"],
};

export default async function MePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/me");
  const sp = await searchParams;

  const [all, pending, owner] = await Promise.all([
    getAllSchemes(),
    pendingClaimFor(user.id),
    user.painterSlug ? getPainterOwner(user.painterSlug) : Promise.resolve(null),
  ]);
  const mine = all.filter((s) => canEdit(user, s)).sort((a, b) => b.copies - a.copies);
  const painter = user.painterSlug ? getPainter(user.painterSlug) : null;
  const stats = user.painterSlug ? painterStats(user.painterSlug) : null;
  const claimMsg = sp.claim ? CLAIM_MSG[sp.claim] : null;
  const savedScheme = sp.saved && sp.saved !== "bio" ? all.find((s) => s.slug === sp.saved) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-gold">Command console</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl uppercase tracking-wide sm:text-5xl">Your dashboard</h1>
        <form action="/api/auth/logout" method="post">
          <button className="border border-rivet px-4 py-2 font-display text-sm uppercase tracking-widest text-ash hover:border-blood hover:text-blood">
            Sign out
          </button>
        </form>
      </div>

      {(claimMsg || sp.saved) && (
        <p
          role="status"
          className={`mt-6 border p-3 text-sm ${claimMsg?.[1] === "err" ? "border-blood/50 bg-blood/10" : "border-toxic/50 bg-toxic/10"}`}
        >
          {claimMsg?.[0] ??
            (sp.saved === "bio" ? "✔ Profile saved." : savedScheme ? `✔ “${savedScheme.name}” updated — live within a minute.` : "✔ Saved.")}
        </p>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* identity */}
        <section className="hud p-6" aria-labelledby="id-h">
          <h2 id="id-h" className="sr-only">Your account</h2>
          <div className="flex items-center gap-4">
            <Avatar name={user.name} src={user.avatar} className="size-16 text-2xl" />
            <div className="min-w-0">
              <p className="truncate font-display text-2xl uppercase tracking-wide">{user.name}</p>
              <p className="font-mono text-[11px] uppercase tracking-widest text-ash">
                Signed in with {user.provider === "steam" ? "Steam" : "Discord"} · since{" "}
                {new Date(user.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
              </p>
            </div>
          </div>
          <form action={saveBio} className="mt-6 space-y-2">
            <label className="block text-sm">
              <span className="mb-1 block font-mono text-[11px] uppercase tracking-widest text-ash">Painter bio</span>
              <textarea
                name="bio"
                defaultValue={owner?.bio || user.bio}
                maxLength={240}
                rows={3}
                placeholder="What do you paint? Favourite chapter, style, Discord handle…"
                className="w-full border border-rivet bg-plate px-3 py-2.5 focus:border-gold focus:outline-none"
              />
            </label>
            <button className="bg-gold px-4 py-2 font-display text-sm uppercase tracking-widest text-void hover:bg-gold-bright">
              Save bio
            </button>
          </form>
        </section>

        {/* painter profile / claim */}
        <section className="hud p-6" aria-labelledby="claim-h">
          <h2 id="claim-h" className="font-display text-xl uppercase tracking-wide">Painter profile</h2>
          {painter && stats ? (
            <div className="mt-4">
              <p className="flex items-center gap-2">
                <span className="text-toxic">✔</span>
                <Link href={`/painters/${painter.slug}`} className="font-display text-2xl uppercase text-gold-bright hover:underline">
                  {painter.name}
                </Link>
              </p>
              <p className="mt-1 text-sm text-ash">
                Verified {owner?.verifiedVia === "steam-avatar" ? "automatically via Steam" : "by a moderator"} ·{" "}
                {stats.schemes} schemes · {new Intl.NumberFormat("en").format(stats.copies)} copies
              </p>
            </div>
          ) : pending ? (
            <p className="mt-4 text-sm">
              Claim for <strong>{pending.painterName}</strong> is waiting for review.
            </p>
          ) : (
            <form action={claimProfile} className="mt-4 space-y-3">
              <p className="text-sm text-ash">
                Painted schemes that are already in the archive? Claim your profile to edit them and get a verified badge.
                Steam sign-ins whose avatar matches the profile are verified instantly.
              </p>
              <label className="block text-sm">
                <span className="mb-1 block font-mono text-[11px] uppercase tracking-widest text-ash">Your painter name</span>
                <select
                  name="painter"
                  required
                  defaultValue={sp.painter ?? ""}
                  className="w-full border border-rivet bg-plate px-3 py-2.5"
                >
                  <option value="">Select…</option>
                  {[...PAINTERS].sort((a, b) => a.name.localeCompare(b.name)).map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-mono text-[11px] uppercase tracking-widest text-ash">
                  Proof (needed unless Steam verifies you)
                </span>
                <textarea
                  name="evidence"
                  maxLength={500}
                  rows={2}
                  placeholder="e.g. link to your DoW4 Painter profile, Discord username, or a screenshot link of the scheme in your game"
                  className="w-full border border-rivet bg-plate px-3 py-2.5 focus:border-gold focus:outline-none"
                />
              </label>
              <button className="bg-gold px-4 py-2 font-display text-sm uppercase tracking-widest text-void hover:bg-gold-bright">
                Claim profile
              </button>
            </form>
          )}
        </section>
      </div>

      <section className="mt-10" aria-labelledby="mine-h">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="mine-h" className="font-display text-2xl uppercase tracking-wide">
            Your schemes <span className="text-ash">({mine.length})</span>
          </h2>
          <Link href="/submit" className="bg-gold px-4 py-2 font-display text-sm uppercase tracking-widest text-void hover:bg-gold-bright">
            + Submit a scheme
          </Link>
        </div>
        {mine.length === 0 ? (
          <p className="mt-4 text-ash">
            Nothing here yet. Submit a scheme while signed in{painter ? "" : ", or claim your painter profile above"} and it shows up here.
          </p>
        ) : (
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((s) => (
              <li key={s.slug} className="flex flex-col gap-2">
                <SchemeCard scheme={toCard(s)} />
                <Link
                  href={`/me/schemes/${s.slug}`}
                  className="border border-gold/60 px-3 py-2 text-center font-display text-sm uppercase tracking-widest text-gold-bright hover:bg-gold hover:text-void"
                >
                  Edit notes &amp; tags
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <MySubmissions />
      </section>
    </div>
  );
}
