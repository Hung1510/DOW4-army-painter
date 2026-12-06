import { NextResponse } from "next/server";
import { getAllSchemes } from "@/lib/community";
import { CODE_RE, schemeHref } from "@/lib/data";

// Live duplicate check for the submit form: is this code already in the archive?
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code") ?? "";
  if (!CODE_RE.test(code)) return NextResponse.json({ valid: false });
  const hit = (await getAllSchemes()).find((s) => s.code === code);
  return NextResponse.json(
    hit ? { valid: true, exists: true, name: hit.name, href: schemeHref(hit) } : { valid: true, exists: false },
    { headers: { "Cache-Control": "public, s-maxage=60" } },
  );
}
