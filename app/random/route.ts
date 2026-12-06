import { NextResponse } from "next/server";
import { SCHEMES, schemeHref } from "@/lib/data";

export const dynamic = "force-dynamic";

// "Shuffle": jump to a random scheme (hotkey R)
export function GET(req: Request) {
  const s = SCHEMES[Math.floor(Math.random() * SCHEMES.length)];
  return NextResponse.redirect(new URL(schemeHref(s), req.url), 307);
}
