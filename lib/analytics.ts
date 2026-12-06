import "server-only";
import { Redis } from "@upstash/redis";
import { createHash } from "node:crypto";

// Privacy-friendly visit counter. Stores counts only — visitor IPs are salted + hashed
// into HyperLogLog sets (approximate unique counts), never saved in plain form.
// Backend: Upstash Redis (free tier). Without env vars it falls back to in-memory (dev only).

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
export const analyticsEnabled = !!redis;

// --- in-memory fallback so `npm run dev` works without setup ---
const mem = { n: new Map<string, number>(), sets: new Map<string, Set<string>>(), z: new Map<string, Map<string, number>>() };
const memIncr = (k: string, by = 1) => mem.n.set(k, (mem.n.get(k) || 0) + by);
const memAdd = (k: string, v: string) => (mem.sets.get(k) ?? mem.sets.set(k, new Set()).get(k)!).add(v);
const memZ = (k: string, m: string) => {
  const z = mem.z.get(k) ?? mem.z.set(k, new Map()).get(k)!;
  z.set(m, (z.get(m) || 0) + 1);
};

const day = (d = new Date()) => d.toISOString().slice(0, 10);
const K = "dow4codex";
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse|headless|monitor|curl|wget/i;

export function visitorId(ip: string, ua: string) {
  const salt = process.env.ANALYTICS_SALT || "dow4codex";
  // daily-rotating hash: can count uniques per day, can't track people over time
  return createHash("sha256").update(`${salt}|${day()}|${ip}|${ua}`).digest("hex").slice(0, 24);
}

export function isBot(ua: string) {
  return !ua || BOT.test(ua);
}

export async function trackView(path: string, vid: string) {
  const d = day();
  if (!redis) {
    memIncr("views"); memIncr(`views:${d}`); memAdd("uniq", vid); memAdd(`uniq:${d}`, vid); memZ("paths", path);
    return;
  }
  const p = redis.pipeline();
  p.incr(`${K}:views`);
  p.incr(`${K}:views:${d}`);
  p.expire(`${K}:views:${d}`, 60 * 60 * 24 * 400);
  p.pfadd(`${K}:uniq`, vid);
  p.pfadd(`${K}:uniq:${d}`, vid);
  p.expire(`${K}:uniq:${d}`, 60 * 60 * 24 * 400);
  p.zincrby(`${K}:paths`, 1, path);
  await p.exec();
}

export async function trackCopy(code: string) {
  if (!redis) {
    memIncr("copies"); memZ("copied", code);
    return;
  }
  const p = redis.pipeline();
  p.incr(`${K}:copies`);
  p.incr(`${K}:copies:${day()}`);
  p.zincrby(`${K}:copied`, 1, code);
  await p.exec();
}

export type Stats = {
  enabled: boolean;
  views: number;
  visitors: number;
  today: { views: number; visitors: number };
  copies: number;
  daily: { date: string; views: number; visitors: number }[];
  topPaths: { path: string; views: number }[];
  topCopied: { code: string; copies: number }[];
};

const zToList = (arr: (string | number)[]) => {
  const out: [string, number][] = [];
  for (let i = 0; i < arr.length; i += 2) out.push([String(arr[i]), Number(arr[i + 1])]);
  return out;
};

export async function getStats(days = 30): Promise<Stats> {
  const dates = Array.from({ length: days }, (_, i) => day(new Date(Date.now() - (days - 1 - i) * 86_400_000)));
  const today = dates[dates.length - 1];

  if (!redis) {
    const top = (k: string) => [...(mem.z.get(k) ?? new Map()).entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
    return {
      enabled: false,
      views: mem.n.get("views") || 0,
      visitors: mem.sets.get("uniq")?.size || 0,
      today: { views: mem.n.get(`views:${today}`) || 0, visitors: mem.sets.get(`uniq:${today}`)?.size || 0 },
      copies: mem.n.get("copies") || 0,
      daily: dates.map((d) => ({ date: d, views: mem.n.get(`views:${d}`) || 0, visitors: mem.sets.get(`uniq:${d}`)?.size || 0 })),
      topPaths: top("paths").map(([path, views]) => ({ path, views })),
      topCopied: top("copied").map(([code, copies]) => ({ code, copies })),
    };
  }

  const p = redis.pipeline();
  p.get(`${K}:views`);
  p.pfcount(`${K}:uniq`);
  p.get(`${K}:copies`);
  dates.forEach((d) => p.get(`${K}:views:${d}`));
  dates.forEach((d) => p.pfcount(`${K}:uniq:${d}`));
  p.zrange(`${K}:paths`, 0, 9, { rev: true, withScores: true });
  p.zrange(`${K}:copied`, 0, 9, { rev: true, withScores: true });
  const r = (await p.exec()) as unknown[];

  const views = Number(r[0] || 0);
  const visitors = Number(r[1] || 0);
  const copies = Number(r[2] || 0);
  const dv = r.slice(3, 3 + days).map(Number);
  const du = r.slice(3 + days, 3 + days * 2).map(Number);
  const paths = zToList((r[3 + days * 2] as (string | number)[]) || []);
  const copied = zToList((r[4 + days * 2] as (string | number)[]) || []);

  return {
    enabled: true,
    views,
    visitors,
    copies,
    today: { views: dv[days - 1] || 0, visitors: du[days - 1] || 0 },
    daily: dates.map((d, i) => ({ date: d, views: dv[i] || 0, visitors: du[i] || 0 })),
    topPaths: paths.map(([path, v]) => ({ path, views: v })),
    topCopied: copied.map(([code, c]) => ({ code, copies: c })),
  };
}
