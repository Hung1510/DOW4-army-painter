import { cookies } from "next/headers";
import { STATE_COOKIE, upsertUser } from "@/lib/auth";
import { discordEnabled, finishLogin, loginError, safeNext } from "@/lib/authRoutes";
import { site } from "@/lib/site";

export async function GET(req: Request) {
  if (!discordEnabled()) return loginError(req, "discord-off");
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const [state, nextB64] = (url.searchParams.get("state") || "").split(".");
  if (!state || state !== (await cookies()).get(STATE_COOKIE)?.value) return loginError(req, "state");
  if (!code) return loginError(req, "cancelled");

  const origin = process.env.NODE_ENV === "production" ? site.url : url.origin;
  try {
    const tok = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID!,
        client_secret: process.env.DISCORD_CLIENT_SECRET!,
        grant_type: "authorization_code",
        code,
        redirect_uri: `${origin}/api/auth/discord/callback`,
      }),
      signal: AbortSignal.timeout(8000),
    }).then((r) => r.json());
    if (!tok.access_token) return loginError(req, "verify");

    const me = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${tok.access_token}` },
      signal: AbortSignal.timeout(8000),
    }).then((r) => r.json());
    if (!me.id) return loginError(req, "verify");

    const user = await upsertUser({
      provider: "discord",
      providerId: me.id,
      name: me.global_name || me.username,
      avatar: me.avatar ? `https://cdn.discordapp.com/avatars/${me.id}/${me.avatar}.png?size=128` : null,
      profileUrl: null,
    });
    const next = nextB64 ? Buffer.from(nextB64, "base64url").toString() : "/me";
    return finishLogin(req, user, safeNext(next));
  } catch {
    return loginError(req, "verify");
  }
}
