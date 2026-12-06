import { NextResponse } from "next/server";
import { addPending, getSchemeWithShots, rateLimit } from "@/lib/community";
import { MAX_SHOTS, clientId, isOurUpload } from "@/lib/uploads";

// "Add your screenshots" on an existing scheme → moderation queue
export async function POST(req: Request) {
  if (!(await rateLimit(`shots:${clientId(req)}`, 20))) {
    return NextResponse.json({ error: "Too many posts — try again later" }, { status: 429 });
  }
  let b: { slug?: string; images?: unknown[]; by?: string };
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const scheme = b.slug ? await getSchemeWithShots(b.slug) : null;
  if (!scheme) return NextResponse.json({ error: "Unknown scheme" }, { status: 404 });
  const images = (b.images ?? []).filter(isOurUpload).slice(0, MAX_SHOTS);
  if (!images.length) return NextResponse.json({ error: "Add at least one screenshot" }, { status: 422 });
  const by = String(b.by ?? "").trim().slice(0, 40) || "Anonymous";

  const item = await addPending({ kind: "shots", slug: scheme.slug, schemeName: scheme.name, by, images });
  return NextResponse.json(
    { ok: true, id: item.id, message: `Thanks ${by}! ${images.length} screenshot${images.length > 1 ? "s" : ""} sent for review — they'll appear on “${scheme.name}” once approved.` },
    { status: 201 },
  );
}
