import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { addPending, getAllSchemes, rateLimit, type SchemePayload } from "@/lib/community";
import { CODE_RE, FACTIONS, toCard } from "@/lib/data";
import { MAX_SHOTS, clientId, isOurUpload } from "@/lib/uploads";

const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const list = (v: unknown, max: number) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 30)).slice(0, max) : [];

// New scheme submission → moderation queue. Screenshots were uploaded first via /api/upload.
export async function POST(req: Request) {
  if (!(await rateLimit(`sub:${clientId(req)}`, 10))) {
    return NextResponse.json({ error: "Too many submissions — try again later" }, { status: 429 });
  }
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "Malformed request" }, { status: 400 });
  }

  const p: SchemePayload = {
    name: str(b.name, 60),
    faction: str(b.faction, 40),
    subfaction: str(b.subfaction, 40),
    code: str(b.code, 6),
    mode: b.mode === "advanced" ? "advanced" : "basic",
    lore: b.lore === "canon" ? "canon" : "custom",
    colors: list(b.colors, 8),
    styles: list(b.styles, 6),
    description: str(b.description, 280),
    made: b.made === "found" ? "found" : "self",
    painter: str(b.painter, 40),
    creator: str(b.creator, 60),
  };
  const images = (Array.isArray(b.images) ? b.images : []).filter(isOurUpload).slice(0, MAX_SHOTS);
  const user = await currentUser();
  if (user) {
    p.userId = user.id;
    p.painterSlug = user.painterSlug;
  }

  if (!CODE_RE.test(p.code)) return NextResponse.json({ error: "Invalid scheme code" }, { status: 422 });
  if (p.name.length < 3) return NextResponse.json({ error: "Scheme name is too short" }, { status: 422 });
  if (!(p.faction in FACTIONS)) return NextResponse.json({ error: "Unknown faction" }, { status: 422 });
  if (p.painter.length < 2) return NextResponse.json({ error: "Tell us your painter name" }, { status: 422 });
  if (p.made === "found" && p.creator.length < 2)
    return NextResponse.json({ error: "Credit the original creator" }, { status: 422 });
  if (!images.length) return NextResponse.json({ error: "Add at least one in-game screenshot" }, { status: 422 });
  if ((await getAllSchemes()).some((s) => s.code === p.code))
    return NextResponse.json({ error: `Code ${p.code} is already in the archive` }, { status: 409 });

  const item = await addPending({ kind: "scheme", payload: p, images });
  return NextResponse.json(
    { ok: true, id: item.id, message: `“${p.name}” (${p.code}) with ${images.length} screenshot${images.length > 1 ? "s" : ""} is in the review queue and goes live once approved.` },
    { status: 201 },
  );
}

// GET /api/schemes?slugs=a,b,c → card data for those schemes (used by My Army)
export async function GET(req: Request) {
  const slugs = (new URL(req.url).searchParams.get("slugs") || "").split(",").filter(Boolean).slice(0, 200);
  const set = new Set(slugs);
  const found = (await getAllSchemes()).filter((s) => set.has(s.slug)).map(toCard);
  found.sort((a, b) => slugs.indexOf(a.slug) - slugs.indexOf(b.slug));
  return NextResponse.json(found);
}
