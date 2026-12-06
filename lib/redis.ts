import "server-only";
import { Redis } from "@upstash/redis";

// One shared Upstash client (visit counter + community uploads).
// Vercel's Upstash integration sets either UPSTASH_* or KV_* variables.
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
export const redis = url && token ? new Redis({ url, token }) : null;
export const K = "dow4codex";
