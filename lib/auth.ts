import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { K, redis } from "./redis";

// Accounts for painters: Steam (OpenID) or Discord (OAuth) sign-in, a signed session cookie,
// user records in Redis, profile claims with a moderation queue, and owner edits.

export type Provider = "steam" | "discord";
export type User = {
  id: string; // "steam:7656…" | "discord:1234…"
  provider: Provider;
  providerId: string;
  name: string;
  avatar: string | null;
  profileUrl: string | null;
  painterSlug: string | null; // claimed + approved painter profile
  bio: string;
  createdAt: string;
};
export type Claim = {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string | null;
  provider: Provider;
  profileUrl: string | null;
  painterSlug: string;
  painterName: string;
  evidence: string;
  createdAt: string;
};
export type PainterOwner = { ownerId: string; ownerName: string; verifiedVia: "steam-avatar" | "moderator"; bio: string };
export type SchemeOverride = { description?: string; colors?: string[]; styles?: string[]; updatedAt: string; by: string };

// ---------- dev fallback ----------
const g = globalThis as unknown as {
  __auth?: { users: Map<string, User>; claims: Map<string, Claim>; owners: Map<string, PainterOwner>; overrides: Map<string, SchemeOverride> };
};
const mem = (g.__auth ??= { users: new Map(), claims: new Map(), owners: new Map(), overrides: new Map() });
const parse = <T,>(v: unknown): T | null => (v == null ? null : typeof v === "string" ? (JSON.parse(v) as T) : (v as T));

// ---------- session cookie: "<userId>.<expiresMs>.<hmac>" ----------
export const SESSION_COOKIE = "dow4_session";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is not set");
  return s || "dev-only-session-secret";
}
const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

export function encodeSession(userId: string) {
  const payload = `${Buffer.from(userId).toString("base64url")}.${Date.now() + MAX_AGE * 1000}`;
  return `${payload}.${sign(payload)}`;
}

function decodeSession(value: string | undefined): string | null {
  if (!value) return null;
  const i = value.lastIndexOf(".");
  if (i < 0) return null;
  const payload = value.slice(0, i);
  const mac = Buffer.from(value.slice(i + 1));
  const want = Buffer.from(sign(payload));
  if (mac.length !== want.length || !timingSafeEqual(mac, want)) return null;
  const [uid, exp] = payload.split(".");
  if (!uid || Number(exp) < Date.now()) return null;
  return Buffer.from(uid, "base64url").toString();
}

export const sessionCookie = (value: string) => ({
  name: SESSION_COOKIE,
  value,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const, // must survive the redirect back from Steam/Discord
  path: "/",
  maxAge: MAX_AGE,
});

export async function currentUser(): Promise<User | null> {
  const id = decodeSession((await cookies()).get(SESSION_COOKIE)?.value);
  return id ? getUser(id) : null;
}

// ---------- users ----------
export async function getUser(id: string): Promise<User | null> {
  if (!redis) return mem.users.get(id) ?? null;
  return parse<User>(await redis.get(`${K}:user:${id}`));
}

async function saveUser(u: User) {
  if (!redis) mem.users.set(u.id, u);
  else await redis.set(`${K}:user:${u.id}`, JSON.stringify(u));
}

/** Create or refresh a user after a successful sign-in. Name/avatar follow the provider. */
export async function upsertUser(p: { provider: Provider; providerId: string; name: string; avatar: string | null; profileUrl: string | null }) {
  const id = `${p.provider}:${p.providerId}`;
  const prev = await getUser(id);
  const user: User = {
    id,
    provider: p.provider,
    providerId: p.providerId,
    name: p.name.slice(0, 40) || "Painter",
    avatar: p.avatar,
    profileUrl: p.profileUrl,
    painterSlug: prev?.painterSlug ?? null,
    bio: prev?.bio ?? "",
    createdAt: prev?.createdAt ?? new Date().toISOString(),
  };
  await saveUser(user);
  return user;
}

export async function updateUser(id: string, patch: Partial<Pick<User, "bio" | "painterSlug">>) {
  const u = await getUser(id);
  if (!u) return null;
  const next = { ...u, ...patch };
  await saveUser(next);
  return next;
}

// ---------- painter ownership ----------
export async function getPainterOwner(slug: string): Promise<PainterOwner | null> {
  if (!redis) return mem.owners.get(slug) ?? null;
  return parse<PainterOwner>(await redis.get(`${K}:owner:${slug}`));
}

export async function setPainterOwner(slug: string, o: PainterOwner) {
  if (!redis) mem.owners.set(slug, o);
  else await redis.set(`${K}:owner:${slug}`, JSON.stringify(o));
}

// ---------- claims ----------
export async function addClaim(c: Omit<Claim, "id" | "createdAt">) {
  const claim: Claim = { ...c, id: randomUUID(), createdAt: new Date().toISOString() };
  if (!redis) mem.claims.set(claim.id, claim);
  else await redis.hset(`${K}:claims`, { [claim.id]: JSON.stringify(claim) });
  return claim;
}

export async function listClaims(): Promise<Claim[]> {
  const all = !redis
    ? [...mem.claims.values()]
    : Object.values((await redis.hgetall<Record<string, unknown>>(`${K}:claims`)) ?? {}).map((v) => parse<Claim>(v)!);
  return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function takeClaim(id: string): Promise<Claim | null> {
  if (!redis) {
    const c = mem.claims.get(id) ?? null;
    mem.claims.delete(id);
    return c;
  }
  const c = parse<Claim>(await redis.hget(`${K}:claims`, id));
  await redis.hdel(`${K}:claims`, id);
  return c;
}

export async function pendingClaimFor(userId: string) {
  return (await listClaims()).find((c) => c.userId === userId) ?? null;
}

/** Grant a painter profile to a user (after moderator approval or automatic Steam verification). */
export async function grantPainter(userId: string, slug: string, via: PainterOwner["verifiedVia"]) {
  const u = await getUser(userId);
  if (!u) return null;
  const prevOwner = await getPainterOwner(slug);
  if (prevOwner && prevOwner.ownerId !== userId) return null; // already owned by someone else
  await setPainterOwner(slug, { ownerId: userId, ownerName: u.name, verifiedVia: via, bio: prevOwner?.bio ?? u.bio });
  return updateUser(userId, { painterSlug: slug });
}

// ---------- owner edits to schemes ----------
export async function getOverride(slug: string): Promise<SchemeOverride | null> {
  if (!redis) return mem.overrides.get(slug) ?? null;
  return parse<SchemeOverride>(await redis.hget(`${K}:override`, slug));
}

export async function getAllOverrides(): Promise<Record<string, SchemeOverride>> {
  if (!redis) return Object.fromEntries(mem.overrides);
  const raw = (await redis.hgetall<Record<string, unknown>>(`${K}:override`)) ?? {};
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, parse<SchemeOverride>(v)!]));
}

export async function setOverride(slug: string, o: SchemeOverride) {
  if (!redis) mem.overrides.set(slug, o);
  else await redis.hset(`${K}:override`, { [slug]: JSON.stringify(o) });
}

// ---------- OAuth state (CSRF) ----------
export const STATE_COOKIE = "dow4_oauth_state";
export const newState = () => randomUUID().replace(/-/g, "");
export const stateCookie = (value: string) => ({
  name: STATE_COOKIE,
  value,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/auth",
  maxAge: 600,
});

/** Avatar file stem, e.g. ".../ab12…_full.jpg" → "ab12…" — used to match a Steam login to an imported painter. */
export const steamAvatarKey = (url: string | null | undefined) =>
  url?.match(/\/([0-9a-f]{20,})(?:_(?:full|medium))?\.(?:jpg|png)/i)?.[1]?.toLowerCase() ?? null;
