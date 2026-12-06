import { NextResponse } from "next/server";
import { getStatuses } from "@/lib/community";

export const dynamic = "force-dynamic";

// GET /api/submissions?ids=a,b → review status of a visitor's own submissions (ids are unguessable UUIDs)
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "")
    .split(",")
    .filter((x) => /^[0-9a-f-]{36}$/i.test(x))
    .slice(0, 30);
  return NextResponse.json(await getStatuses(ids));
}
