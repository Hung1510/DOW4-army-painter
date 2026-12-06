import "server-only";
import type { User } from "./auth";
import type { Scheme } from "./data";

/** Who may edit a scheme: its submitter, or the verified owner of the painter profile it's credited to. */
export function canEdit(user: User | null, s: Scheme) {
  if (!user) return false;
  if (s.ownerId && s.ownerId === user.id) return true;
  const p = user.painterSlug;
  return !!p && [s.credit.painterSlug, s.credit.creatorSlug, s.credit.sharedBySlug].includes(p);
}
