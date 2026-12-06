"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { grantPainter, takeClaim } from "@/lib/auth";
import { approve, reject } from "@/lib/community";

const COOKIE = "dow4_admin";
const digest = (s: string) => createHash("sha256").update(s).digest();

export async function isAdmin() {
  const key = process.env.ADMIN_KEY;
  if (!key) return process.env.NODE_ENV !== "production"; // open in local dev only
  const v = (await cookies()).get(COOKIE)?.value ?? "";
  return timingSafeEqual(digest(v), digest(key));
}

export async function login(form: FormData) {
  const key = process.env.ADMIN_KEY;
  const given = String(form.get("key") ?? "");
  if (key && timingSafeEqual(digest(given), digest(key))) {
    (await cookies()).set(COOKIE, given, { httpOnly: true, secure: true, sameSite: "strict", path: "/admin", maxAge: 60 * 60 * 24 * 30 });
  }
  revalidatePath("/admin");
}

export async function decide(form: FormData) {
  if (!(await isAdmin())) return;
  const id = String(form.get("id"));
  if (form.get("action") === "approve") {
    const r = await approve(id);
    if (r) {
      revalidatePath(`/schemes/${r.slug}`);
      revalidatePath("/schemes");
      revalidatePath("/");
    }
  } else {
    await reject(id);
  }
  revalidatePath("/admin");
}

export async function decideClaim(form: FormData) {
  if (!(await isAdmin())) return;
  const claim = await takeClaim(String(form.get("id")));
  if (claim && form.get("action") === "approve") {
    await grantPainter(claim.userId, claim.painterSlug, "moderator");
    revalidatePath(`/painters/${claim.painterSlug}`);
  }
  revalidatePath("/admin");
}
