import { cookies } from "next/headers";
import { STATE_COOKIE, upsertUser } from "@/lib/auth";
import { finishLogin, loginError, safeNext } from "@/lib/authRoutes";

// Verifies the OpenID assertion directly with Steam (check_authentication), then signs the user in.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams;
  const state = (await cookies()).get(STATE_COOKIE)?.value;
  if (!state || q.get("state") !== state) return loginError(req, "state");
  if (q.get("openid.mode") !== "id_res") return loginError(req, "cancelled");
  if (q.get("openid.op_endpoint") !== "https://steamcommunity.com/openid/login") return loginError(req, "provider");

  // return_to must be exactly this callback on this origin
  const returnTo = q.get("openid.return_to") || "";
  if (!returnTo.startsWith(`${url.origin}/api/auth/steam/callback`)) return loginError(req, "return");

  const claimed = q.get("openid.claimed_id") || "";
  const steamId = claimed.match(/^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/)?.[1];
  if (!steamId) return loginError(req, "identity");

  const verify = new URLSearchParams();
  q.forEach((v, k) => k.startsWith("openid.") && verify.set(k, v));
  verify.set("openid.mode", "check_authentication");
  let valid = false;
  try {
    const r = await fetch("https://steamcommunity.com/openid/login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: verify,
      signal: AbortSignal.timeout(8000),
    });
    valid = /is_valid\s*:\s*true/.test(await r.text());
  } catch {}
  if (!valid) return loginError(req, "verify");

  // Public profile (name + avatar). Uses the Web API if a key is configured, else the public XML profile.
  let name = `Steam ${steamId.slice(-5)}`;
  let avatar: string | null = null;
  try {
    if (process.env.STEAM_API_KEY) {
      const r = await fetch(
        `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${process.env.STEAM_API_KEY}&steamids=${steamId}`,
        { signal: AbortSignal.timeout(6000) },
      );
      const p = (await r.json())?.response?.players?.[0];
      if (p) (name = p.personaname || name), (avatar = p.avatarfull || null);
    } else {
      const xml = await (await fetch(`https://steamcommunity.com/profiles/${steamId}/?xml=1`, { signal: AbortSignal.timeout(6000) })).text();
      const cdata = (tag: string) => xml.match(new RegExp(`<${tag}><!\\[CDATA\\[(.*?)\\]\\]></${tag}>`, "s"))?.[1]?.trim();
      name = cdata("steamID") || name;
      avatar = cdata("avatarFull") || null;
    }
  } catch {}

  const user = await upsertUser({ provider: "steam", providerId: steamId, name, avatar, profileUrl: `https://steamcommunity.com/profiles/${steamId}` });
  return finishLogin(req, user, safeNext(q.get("next")));
}
