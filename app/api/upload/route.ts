import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/community";
import { clientId } from "@/lib/uploads";

// Receives ONE screenshot per request (the browser already resized it to WebP ≤1920px,
// so it stays well under Vercel's 4.5 MB body limit). Returns its public URL.
const MAX_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg", "image/avif": "avif" };

function sniff(b: Uint8Array) {
  const s = (o: number, str: string) => [...str].every((c, i) => b[o + i] === c.charCodeAt(0));
  if (s(0, "RIFF") && s(8, "WEBP")) return "image/webp";
  if (b[0] === 0x89 && s(1, "PNG")) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (s(4, "ftypavif")) return "image/avif";
  return null;
}

export async function POST(req: Request) {
  if (!(await rateLimit(`up:${clientId(req)}`, 60))) {
    return NextResponse.json({ error: "Too many uploads — try again in an hour" }, { status: 429 });
  }
  let file: File | null = null;
  try {
    const f = (await req.formData()).get("file");
    file = f instanceof File ? f : null;
  } catch {}
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Screenshot too large (max 4 MB)" }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes); // trust the bytes, not the browser-supplied type
  if (!type) return NextResponse.json({ error: "Only PNG, JPG, WebP or AVIF images" }, { status: 415 });
  const name = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${TYPES[type]}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`shots/${name}`, Buffer.from(bytes), { access: "public", contentType: type, addRandomSuffix: false });
    return NextResponse.json({ url: blob.url }, { status: 201 });
  }
  if (process.env.NODE_ENV !== "production") {
    // local dev: save into public/uploads
    const flat = name.replace("/", "-");
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, flat), bytes);
    return NextResponse.json({ url: `/uploads/${flat}` }, { status: 201 });
  }
  return NextResponse.json({ error: "Screenshot storage isn't set up yet (add Vercel Blob)" }, { status: 503 });
}
