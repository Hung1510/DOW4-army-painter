import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";

export function POST(req: Request) {
  const res = NextResponse.redirect(new URL("/", req.url), 303);
  res.cookies.set({ name: SESSION_COOKIE, value: "", path: "/", maxAge: 0 });
  return res;
}
