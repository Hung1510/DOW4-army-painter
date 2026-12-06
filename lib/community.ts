import "server-only";
import { randomUUID } from "node:crypto";
import { COLOR_HEX, SCHEMES, getScheme, type Scheme } from "./data";
import { getAllOverrides, getOverride, type SchemeOverride } from "./auth";
import { K, redis } from "./redis";

// Community uploads: new schemes and extra screenshots posted by players.
// Everything lands in a moderation queue first; approved items are merged into the site.
// Storage: Upstash Redis. Without it (local dev) an in-memory store is used.

export type SchemePayload = {
  name: string;
  faction: string;
  subfaction: string;
  code: string;
  mode: "basic" | "advanced";
  lore: "canon" | "custom";
  colors: string[];
  styles: string[];
  description: string;
  made: "self" | "found"; // "I made this" vs "I found it" → Creator / Shared find badge
  painter: string; // who is posting
  creator: string; // original creator when found
  userId?: string | null; // signed-in submitter
  painterSlug?: string | null; // their claimed painter profile, if any
};

export type Pending =
  | { id: string; kind: "scheme"; createdAt: string; payload: SchemePayload; images: string[] }
  | { id: string; kind: "shots"; createdAt: string; slug: string; schemeName: string; by: string; images: string[] };

type PendingInput =
  | { kind: "scheme"; payload: SchemePayload; images: string[] }
  | { kind: "shots"; slug: string; schemeName: string; by: string; images: string[] };

const applyOverride = (s: Scheme, o: SchemeOverride | null | undefined): Scheme =>
  o
    ? {
        ...s,
        description: o.description ?? s.description,
        colors: o.colors ?? s.colors,
        styles: o.styles ?? s.styles,
        // palette follows the edited color list when the owner changed colors
        palette: o.colors ? o.colors.map((c, i) => (s.colors[i] === c ? s.palette[i] : COLOR_HEX[c] ?? "#555")) : s.palette,
      }
    : s;

// ---------- dev fallback ----------
const g = globalThis as unknown as { __community?: { pending: Map<string, Pending>; community: Map<string, Scheme>; shots: Map<string, string[]>; rl: Map<string, number>; status: Map<string, string> } };
const mem = (g.__community ??= { pending: new Map(), community: new Map(), shots: new Map(), rl: new Map(), status: new Map() });

export const storageEnabled = !!redis;

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-");

// ---------- rate limiting (per hashed visitor, per hour) ----------
export async function rateLimit(id: string, limit: number) {
  const key = `${K}:rl:${id}:${new Date().toISOString().slice(0, 13)}`;
  if (!redis) {
    const n = (mem.rl.get(key) || 0) + 1;
    mem.rl.set(key, n);
    return n <= limit;
  }
  const n = await redis.incr(key);
  if (n === 1) await redis.expire(key, 3600);
  return n <= limit;
}

// ---------- queue ----------
export async function addPending(item: PendingInput) {
  const full = { ...item, id: randomUUID(), createdAt: new Date().toISOString() } as Pending;
  if (!redis) mem.pending.set(full.id, full);
  else await redis.hset(`${K}:pending`, { [full.id]: JSON.stringify(full) });
  return full;
}

export async function listPending(): Promise<Pending[]> {
  const items = !redis
    ? [...mem.pending.values()]
    : Object.values((await redis.hgetall<Record<string, Pending | string>>(`${K}:pending`)) ?? {}).map((v) =>
        typeof v === "string" ? (JSON.parse(v) as Pending) : v,
      );
  return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

async function takePending(id: string): Promise<Pending | null> {
  if (!redis) {
    const p = mem.pending.get(id) ?? null;
    mem.pending.delete(id);
    return p;
  }
  const v = await redis.hget<Pending | string>(`${K}:pending`, id);
  await redis.hdel(`${K}:pending`, id);
  return v ? (typeof v === "string" ? JSON.parse(v) : v) : null;
}

// Decisions are remembered for 90 days so submitters can see what happened to their post
async function setStatus(id: string, value: string) {
  if (!redis) mem.status.set(id, value);
  else await redis.set(`${K}:status:${id}`, value, { ex: 60 * 60 * 24 * 90 });
}

export type SubmissionStatus = { id: string; state: "pending" | "approved" | "rejected" | "unknown"; slug?: string };

export async function getStatuses(ids: string[]): Promise<SubmissionStatus[]> {
  const pending = new Set((await listPending()).map((p) => p.id));
  return Promise.all(
    ids.map(async (id): Promise<SubmissionStatus> => {
      if (pending.has(id)) return { id, state: "pending" };
      const v = !redis ? mem.status.get(id) : await redis.get<string>(`${K}:status:${id}`);
      if (!v) return { id, state: "unknown" };
      if (v.startsWith("approved:")) return { id, state: "approved", slug: v.slice(9) };
      return { id, state: "rejected" };
    }),
  );
}

export async function reject(id: string) {
  if (await takePending(id)) await setStatus(id, "rejected");
}

export async function approve(id: string) {
  const p = await takePending(id);
  if (!p) return null;

  if (p.kind === "shots") {
    if (!redis) mem.shots.set(p.slug, [...(mem.shots.get(p.slug) ?? []), ...p.images]);
    else await redis.rpush(`${K}:shots:${p.slug}`, ...p.images);
    await setStatus(id, `approved:${p.slug}`);
    return { slug: p.slug };
  }

  const d = p.payload;
  const taken = new Set([...SCHEMES.map((s) => s.slug), ...(await getCommunitySchemes()).map((s) => s.slug)]);
  let slug = slugify(d.name) || d.code.toLowerCase();
  if (taken.has(slug)) slug = `${slug}-${slugify(d.code)}`;
  const painterSlug = d.painterSlug || slugify(d.painter) || null;

  const scheme: Scheme = {
    slug,
    code: d.code,
    name: d.name,
    faction: d.faction,
    subfaction: d.subfaction || null,
    lore: d.lore,
    mode: d.mode,
    palette: [],
    colors: d.colors,
    styles: d.styles,
    description: d.description,
    images: p.images,
    upvotes: 0,
    copies: 0,
    createdAt: p.createdAt.slice(0, 10),
    credit: {
      badge: d.made === "self" ? "creator" : "shared",
      creatorName: d.made === "self" ? d.painter : d.creator || "unknown",
      creatorSlug: d.made === "self" ? painterSlug : null,
      painterSlug,
      painterName: d.painter,
      sharedBySlug: d.made === "found" ? painterSlug : null,
      sharedByName: d.made === "found" ? d.painter : null,
    },
    sourceUrl: null,
    ownerId: d.userId ?? null,
  };
  if (!redis) mem.community.set(slug, scheme);
  else await redis.hset(`${K}:community`, { [slug]: JSON.stringify(scheme) });
  await setStatus(id, `approved:${slug}`);
  return { slug };
}

// ---------- reads used by pages ----------
export async function getCommunitySchemes(): Promise<Scheme[]> {
  try {
    if (!redis) return [...mem.community.values()];
    const all = (await redis.hgetall<Record<string, Scheme | string>>(`${K}:community`)) ?? {};
    return Object.values(all).map((v) => (typeof v === "string" ? JSON.parse(v) : v));
  } catch (e) {
    console.error("community read failed", e);
    return [];
  }
}

export async function getApprovedShots(slug: string): Promise<string[]> {
  try {
    if (!redis) return mem.shots.get(slug) ?? [];
    return (await redis.lrange<string>(`${K}:shots:${slug}`, 0, 49)) ?? [];
  } catch {
    return [];
  }
}

/** Static archive + approved community schemes, newest community uploads included. */
export async function getAllSchemes(): Promise<Scheme[]> {
  const [community, overrides] = await Promise.all([getCommunitySchemes(), getAllOverrides().catch(() => ({}) as Record<string, SchemeOverride>)]);
  const codes = new Set(SCHEMES.map((s) => s.code));
  const all = community.length ? [...SCHEMES, ...community.filter((c) => !codes.has(c.code))] : SCHEMES;
  return Object.keys(overrides).length ? all.map((s) => applyOverride(s, overrides[s.slug])) : all;
}

/** One scheme with any approved community screenshots appended. */
export async function getSchemeWithShots(slug: string): Promise<Scheme | null> {
  const base = getScheme(slug) ?? (await getCommunitySchemes()).find((s) => s.slug === slug) ?? null;
  if (!base) return null;
  const [extra, override] = await Promise.all([getApprovedShots(slug), getOverride(slug).catch(() => null)]);
  const s = applyOverride(base, override);
  return extra.length ? { ...s, images: [...s.images, ...extra.filter((u) => !s.images.includes(u))] } : s;
}
