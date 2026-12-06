import { NextResponse } from "next/server";
import { CODE_RE, FACTIONS, SCHEMES, getSchemeByCode, toCard } from "@/lib/data";

// Validates submissions server-side. Wire the "TODO" to your DB + image storage
// (e.g. Supabase table + Storage bucket, or Vercel Postgres + Vercel Blob).
export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  let p: Record<string, unknown>;
  try {
    p = JSON.parse(String(form.get("payload") ?? "{}"));
  } catch {
    return NextResponse.json({ error: "Malformed payload" }, { status: 400 });
  }

  const code = String(p.code ?? "").trim();
  const name = String(p.name ?? "").trim();
  const faction = String(p.faction ?? "");

  if (!CODE_RE.test(code)) return NextResponse.json({ error: "Invalid scheme code" }, { status: 422 });
  if (name.length < 3 || name.length > 60) return NextResponse.json({ error: "Invalid scheme name" }, { status: 422 });
  if (!(faction in FACTIONS)) return NextResponse.json({ error: "Unknown faction" }, { status: 422 });
  if (getSchemeByCode(code)) return NextResponse.json({ error: `Code ${code} is already in the library` }, { status: 409 });

  const image = form.get("image");
  if (image instanceof File) {
    if (image.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Image too large" }, { status: 413 });
    if (!/^image\/(png|jpe?g|webp|avif)$/.test(image.type))
      return NextResponse.json({ error: "Unsupported image type" }, { status: 415 });
  }

  // TODO: persist to database + upload image, status = "pending" for moderation.

  return NextResponse.json(
    { ok: true, message: `“${name}” (${code}) is in the moderation queue and will appear in the library once approved.` },
    { status: 201 },
  );
}

// GET /api/schemes?slugs=a,b,c → card data for those schemes (used by My Army)
export function GET(req: Request) {
  const slugs = (new URL(req.url).searchParams.get("slugs") || "").split(",").filter(Boolean).slice(0, 200);
  const set = new Set(slugs);
  const found = SCHEMES.filter((s) => set.has(s.slug)).map(toCard);
  found.sort((a, b) => slugs.indexOf(a.slug) - slugs.indexOf(b.slug));
  return NextResponse.json(found);
}
