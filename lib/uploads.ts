import "server-only";

// Screenshot URLs we accept in submissions: only files our own upload endpoint produced.
export const isOurUpload = (u: unknown): u is string =>
  typeof u === "string" &&
  (/^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/shots\/[\w/.-]+$/i.test(u) || /^\/uploads\/[\w.-]+$/.test(u));

export const MAX_SHOTS = 10;

export function clientId(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  // not stored raw: only used as part of a short-lived rate-limit key
  return Buffer.from(ip).toString("base64url").slice(0, 32);
}
