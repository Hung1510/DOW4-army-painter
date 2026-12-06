import "server-only";
import { createHash } from "node:crypto";
import { K, redis } from "./redis";

// Server-side upvotes (one per visitor per scheme) and live copy counts, keyed by scheme code.
// Visitors are identified by a salted hash of IP + user agent — never stored in plain form.

const g = globalThis as unknown as { __votes?: Map<string, Set<string>> };
const mem = (g.__votes ??= new Map());

export function voterId(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  const ua = req.headers.get("user-agent") || "";
  const salt = process.env.ANALYTICS_SALT || "dow4codex";
  return createHash("sha256").update(`vote|${salt}|${ip}|${ua}`).digest("hex").slice(0, 32);
}

export async function setVote(code: string, voter: string, on: boolean): Promise<number> {
  const key = `${K}:votes:${code}`;
  if (!redis) {
    const set = mem.get(code) ?? mem.set(code, new Set()).get(code)!;
    if (on) set.add(voter);
    else set.delete(voter);
    return set.size;
  }
  const p = redis.pipeline();
  if (on) p.sadd(key, voter);
  else p.srem(key, voter);
  p.scard(key);
  const r = await p.exec();
  return Number(r[1] ?? 0);
}

export type Live = { votes: number; copies: number; voted: boolean };

/** Extra votes cast on this site + copies made here, for a batch of codes. */
export async function getLive(codes: string[], voter: string): Promise<Record<string, Live>> {
  const out: Record<string, Live> = {};
  if (!codes.length) return out;
  if (!redis) {
    for (const c of codes) out[c] = { votes: mem.get(c)?.size ?? 0, copies: 0, voted: mem.get(c)?.has(voter) ?? false };
    return out;
  }
  const p = redis.pipeline();
  for (const c of codes) {
    p.scard(`${K}:votes:${c}`);
    p.sismember(`${K}:votes:${c}`, voter);
    p.zscore(`${K}:copied`, c);
  }
  const r = await p.exec();
  codes.forEach((c, i) => {
    out[c] = { votes: Number(r[i * 3] ?? 0), voted: Number(r[i * 3 + 1] ?? 0) === 1, copies: Number(r[i * 3 + 2] ?? 0) };
  });
  return out;
}
