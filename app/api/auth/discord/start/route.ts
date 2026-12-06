import { NextResponse } from "next/server";
import { newState, stateCookie } from "@/lib/auth";
import { discordEnabled, loginError, safeNext } from "@/lib/authRoutes";
import { site } from "@/lib/site";

// Discord OAuth2 (scope: identify). Needs DISCORD_CLIENT_ID + DISCORD_CLIENT_SECRET.
export function GET(req: Request) {
  if (!discordEnabled()) return loginError(req, "discord-off");
  const url = new URL(req.url);
  const state = newState();
  const origin = process.env.NODE_ENV === "production" ? site.url : url.origin;
  const auth = new URL("https://discord.com/oauth2/authorize");
  auth.search = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID!,
    response_type: "code",
    scope: "identify",
    redirect_uri: `${origin}/api/auth/discord/callback`,
    state: `${state}.${Buffer.from(safeNext(url.searchParams.get("next"))).toString("base64url")}`,
  }).toString();
  const res = NextResponse.redirect(auth, 303);
  res.cookies.set(stateCookie(state));
  return res;
}
