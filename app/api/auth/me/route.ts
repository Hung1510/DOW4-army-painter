import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Lets static pages show who's signed in without becoming dynamic themselves.
export async function GET() {
  const u = await currentUser();
  return NextResponse.json(u ? { name: u.name, avatar: u.avatar, painterSlug: u.painterSlug } : null, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
