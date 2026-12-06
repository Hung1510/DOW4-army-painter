import { NextResponse } from "next/server";
import { isBot } from "@/lib/analytics";
import { getAllSchemes, rateLimit } from "@/lib/community";
import { CODE_RE } from "@/lib/data";
import { setVote, voterId } from "@/lib/votes";

// POST { code, on } → toggles this visitor's upvote. One vote per visitor per scheme.
export async function POST(req: Request) {
  if (isBot(req.headers.get("user-agent") || "")) return NextResponse.json({ error: "no" }, { status: 403 });
  const voter = voterId(req);
  if (!(await rateLimit(`vote:${voter}`, 120))) return NextResponse.json({ error: "Slow down" }, { status: 429 });

  let b: { code?: string; on?: boolean };
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (!b.code || !CODE_RE.test(b.code) || typeof b.on !== "boolean")
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  if (!(await getAllSchemes()).some((s) => s.code === b.code))
    return NextResponse.json({ error: "Unknown scheme" }, { status: 404 });

  const votes = await setVote(b.code, voter, b.on);
  return NextResponse.json({ votes, voted: b.on });
}
