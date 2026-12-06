import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { discordEnabled, safeNext } from "@/lib/authRoutes";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  state: "Your sign-in link expired — please try again.",
  cancelled: "Sign-in was cancelled.",
  verify: "We couldn't verify your login with the provider. Please try again.",
  "discord-off": "Discord sign-in isn't switched on yet — use Steam for now.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await currentUser()) redirect(next);
  const q = `?next=${encodeURIComponent(next)}`;

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-gold">Identify yourself, painter</p>
      <h1 className="mt-2 font-display text-4xl uppercase tracking-wide">Sign in</h1>
      <p className="mt-3 text-ash">
        Claim your painter profile, manage your schemes and track submissions. We only read your public name and avatar.
      </p>
      {sp.error && (
        <p role="alert" className="mt-5 border border-blood/50 bg-blood/10 p-3 text-sm">
          {ERRORS[sp.error] ?? "Sign-in failed. Please try again."}
        </p>
      )}
      <div className="mt-8 space-y-3">
        {/* plain links: these hit route handlers that redirect to the provider */}
        <a
          href={`/api/auth/steam/start${q}`}
          className="plate-cut flex items-center justify-center gap-3 bg-[#1b2838] px-5 py-3.5 font-display uppercase tracking-widest text-white ring-1 ring-[#66c0f4]/40 hover:bg-[#2a475e]"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
            <path d="M12 2a10 10 0 0 0-9.96 9.08l5.36 2.22a2.83 2.83 0 0 1 1.6-.5h.16l2.39-3.46v-.05a3.79 3.79 0 1 1 3.79 3.79h-.09l-3.4 2.43v.13a2.84 2.84 0 0 1-5.63.55L2.4 14.62A10 10 0 1 0 12 2Zm-4.6 15.2-1.23-.51a2.13 2.13 0 1 0 1.17-2.9l1.27.53a1.57 1.57 0 1 1-1.2 2.88Zm9.5-7.36a2.53 2.53 0 1 0-2.53 2.53 2.53 2.53 0 0 0 2.53-2.53Zm-4.42 0a1.9 1.9 0 1 1 1.9 1.9 1.9 1.9 0 0 1-1.9-1.9Z" />
          </svg>
          Sign in with Steam
        </a>
        {discordEnabled() ? (
          <a
            href={`/api/auth/discord/start${q}`}
            className="plate-cut flex items-center justify-center gap-3 bg-[#5865f2] px-5 py-3.5 font-display uppercase tracking-widest text-white hover:bg-[#4752c4]"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
              <path d="M20.32 4.37A19.8 19.8 0 0 0 15.4 2.8a13.7 13.7 0 0 0-.63 1.3 18.4 18.4 0 0 0-5.53 0 12.6 12.6 0 0 0-.64-1.3 19.7 19.7 0 0 0-4.92 1.57C.56 9.1-.28 13.7.14 18.24a19.9 19.9 0 0 0 6.03 3.05 14.6 14.6 0 0 0 1.29-2.1 12.9 12.9 0 0 1-2.03-.98l.5-.38a14.2 14.2 0 0 0 12.14 0l.5.38c-.65.38-1.33.71-2.04.98.37.74.8 1.44 1.3 2.1a19.8 19.8 0 0 0 6.03-3.05c.5-5.27-.84-9.83-3.54-13.87ZM8.02 15.47c-1.18 0-2.16-1.09-2.16-2.42s.95-2.42 2.16-2.42 2.18 1.09 2.16 2.42c0 1.33-.95 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.16-1.09-2.16-2.42s.95-2.42 2.16-2.42 2.18 1.09 2.16 2.42c0 1.33-.94 2.42-2.16 2.42Z" />
            </svg>
            Sign in with Discord
          </a>
        ) : (
          <p className="text-center text-xs text-ash">Discord sign-in coming soon.</p>
        )}
      </div>
      <p className="mt-8 text-center text-xs text-ash">
        No account needed to browse, copy codes or submit. <Link href="/" className="text-gold hover:underline">Back to the archive</Link>
      </p>
    </div>
  );
}
