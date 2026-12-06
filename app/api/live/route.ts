import { NextResponse } from "next/server";
import { CODE_RE } from "@/lib/data";
import { getLive, voterId } from "@/lib/votes";

export const dynamic = "force-dynamic";

// GET /api/live?codes=a,b → { code: { votes, copies, voted } } for the cards on screen
export async function GET(req: Request) {
  const codes = [...new Set((new URL(req.url).searchParams.get("codes") || "").split(",").filter((c) => CODE_RE.test(c)))].slice(0, 120);
  return NextResponse.json(await getLive(codes, voterId(req)), { headers: { "Cache-Control": "no-store" } });
}
