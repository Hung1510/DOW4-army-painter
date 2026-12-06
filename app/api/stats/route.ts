import { NextResponse } from "next/server";
import { getStats } from "@/lib/analytics";

export const dynamic = "force-dynamic";

// Public summary used by the footer counter (cached at the edge for 60s)
export async function GET() {
  const s = await getStats(1);
  return NextResponse.json(
    { views: s.views, visitors: s.visitors, copies: s.copies, today: s.today },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
