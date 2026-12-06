import { NextResponse } from "next/server";
import { newState, stateCookie } from "@/lib/auth";
import { safeNext } from "@/lib/authRoutes";

// Steam sign-in uses OpenID 2.0 — no API key needed.
export function GET(req: Request) {
  const url = new URL(req.url);
  const state = newState();
  const back = new URL("/api/auth/steam/callback", url.origin);
  back.searchParams.set("state", state);
  back.searchParams.set("next", safeNext(url.searchParams.get("next")));

  const steam = new URL("https://steamcommunity.com/openid/login");
  steam.search = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": back.toString(),
    "openid.realm": url.origin,
    "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
    "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
  }).toString();

  const res = NextResponse.redirect(steam, 303);
  res.cookies.set(stateCookie(state));
  return res;
}
