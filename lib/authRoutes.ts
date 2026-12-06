import "server-only";
import { NextResponse } from "next/server";
import { encodeSession, sessionCookie, STATE_COOKIE, type User } from "./auth";

/** Only allow same-site relative paths as post-login destinations (no open redirects). */
export const safeNext = (n: string | null | undefined) => (n && /^\/(?!\/)[\w\-/?=&%.]*$/.test(n) ? n : "/me");

export function finishLogin(req: Request, user: User, next: string) {
  const res = NextResponse.redirect(new URL(next, req.url), 303);
  res.cookies.set(sessionCookie(encodeSession(user.id)));
  res.cookies.set({ name: STATE_COOKIE, value: "", path: "/api/auth", maxAge: 0 });
  return res;
}

export const loginError = (req: Request, code: string) => NextResponse.redirect(new URL(`/login?error=${code}`, req.url), 303);

export const discordEnabled = () => !!(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET);
