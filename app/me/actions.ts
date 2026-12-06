"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addClaim,
  currentUser,
  getPainterOwner,
  grantPainter,
  pendingClaimFor,
  setOverride,
  setPainterOwner,
  steamAvatarKey,
  updateUser,
} from "@/lib/auth";
import { getSchemeWithShots } from "@/lib/community";
import { COLORS, STYLES, getPainter, painterAvatar } from "@/lib/data";
import { canEdit } from "@/lib/permissions";

async function requireUser(next = "/me") {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}

export async function saveBio(form: FormData) {
  const u = await requireUser();
  const bio = String(form.get("bio") ?? "").trim().slice(0, 240);
  await updateUser(u.id, { bio });
  if (u.painterSlug) {
    const owner = await getPainterOwner(u.painterSlug);
    if (owner?.ownerId === u.id) await setPainterOwner(u.painterSlug, { ...owner, bio, ownerName: u.name });
    revalidatePath(`/painters/${u.painterSlug}`);
  }
  redirect("/me?saved=bio");
}

export async function claimProfile(form: FormData) {
  const u = await requireUser();
  const slug = String(form.get("painter") ?? "").trim();
  const evidence = String(form.get("evidence") ?? "").trim().slice(0, 500);
  const painter = getPainter(slug);
  if (!painter) redirect("/me?claim=unknown");
  if (u.painterSlug) redirect("/me?claim=already");
  if (await pendingClaimFor(u.id)) redirect("/me?claim=pending");
  const owner = await getPainterOwner(slug);
  if (owner && owner.ownerId !== u.id) redirect("/me?claim=taken");

  // Automatic verification: the Steam account's avatar is the exact image the source site showed for this painter
  const srcKey = steamAvatarKey(painterAvatar(slug));
  if (u.provider === "steam" && srcKey && srcKey === steamAvatarKey(u.avatar)) {
    await grantPainter(u.id, slug, "steam-avatar");
    revalidatePath(`/painters/${slug}`);
    redirect("/me?claim=verified");
  }

  if (evidence.length < 10) redirect(`/me?claim=evidence&painter=${encodeURIComponent(slug)}`);
  await addClaim({
    userId: u.id,
    userName: u.name,
    userAvatar: u.avatar,
    provider: u.provider,
    profileUrl: u.profileUrl,
    painterSlug: slug,
    painterName: painter!.name,
    evidence,
  });
  redirect("/me?claim=sent");
}

export async function saveScheme(form: FormData) {
  const slug = String(form.get("slug") ?? "");
  const u = await requireUser(`/me/schemes/${slug}`);
  const s = await getSchemeWithShots(slug);
  if (!s || !canEdit(u, s)) redirect("/me?edit=denied");

  const colors = form.getAll("colors").map(String).filter((c) => COLORS.includes(c)).slice(0, 8);
  const styles = form.getAll("styles").map(String).filter((c) => STYLES.includes(c)).slice(0, 6);
  const description = String(form.get("description") ?? "").trim().slice(0, 400);
  if (!colors.length) redirect(`/me/schemes/${slug}?error=colors`);

  await setOverride(slug, { description, colors, styles, updatedAt: new Date().toISOString(), by: u.id });
  revalidatePath(`/schemes/${slug}`);
  revalidatePath("/schemes");
  redirect(`/me?saved=${encodeURIComponent(slug)}`);
}
