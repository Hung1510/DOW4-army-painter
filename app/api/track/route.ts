import { NextResponse } from "next/server";
import { CODE_RE } from "@/lib/data";
import { isBot, trackCopy, trackView, visitorId } from "@/lib/analytics";

// Receives page-view and copy beacons from components/Tracker.tsx
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") || "";
  if (isBot(ua)) return new NextResponse(null, { status: 204 });

  let body: { type?: string; path?: string; code?: string };
  try {
    body = JSON.parse(await req.text());
  } catch {
    return NextResponse.json({ error: "bad body" }, { status: 400 });
  }

  try {
    if (body.type === "view" && typeof body.path === "string" && body.path.startsWith("/") && body.path.length < 200) {
      const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "0";
      await trackView(body.path.split("?")[0], visitorId(ip, ua));
    } else if (body.type === "copy" && typeof body.code === "string" && CODE_RE.test(body.code)) {
      await trackCopy(body.code);
    } else {
      return NextResponse.json({ error: "bad event" }, { status: 400 });
    }
  } catch (e) {
    console.error("track failed", e);
  }
  return new NextResponse(null, { status: 204 });
}
