// Data layer. Reads schemes imported from dow4painter.com (data/imported/schemes.json,
// created by `npm run import`). Falls back to demo data if nothing has been imported.
// Every page goes through these helpers, so swapping in a database later only touches this file.
import imported from "@/data/imported/schemes.json";
import { REQUESTS as SEED_REQUESTS, SEED_PAINTERS, SEED_SCHEMES, type Request } from "./seed";

export type Credit = {
  badge: Badge;
  creatorName: string | null; // original creator ("made by …")
  creatorSlug: string | null; // creator's painter profile, if they have one
  painterSlug: string | null; // profile this scheme is listed under
  painterName: string | null;
  sharedBySlug: string | null; // who found & shared it ("shared by …")
  sharedByName: string | null;
  creatorAvatar?: string | null;
  painterAvatar?: string | null;
};
export type Scheme = {
  slug: string;
  code: string;
  name: string;
  faction: string;
  subfaction: string | null;
  lore: "canon" | "custom";
  mode: "basic" | "advanced";
  palette: string[];
  colors: string[];
  styles: string[];
  description: string;
  images: string[];
  upvotes: number;
  copies: number;
  createdAt: string;
  credit: Credit;
  sourceUrl: string | null;
  ownerId?: string | null; // account that submitted it (community schemes)
};
export type Painter = { slug: string; name: string; bio: string; joined: string; sourceUrl: string | null };
export type { Request };

import { BADGES, CODE_RE, COLOR_HEX, FACTIONS, factionOf, type Badge, type CardScheme } from "./constants";
export { BADGES, CODE_RE, COLOR_HEX, FACTIONS, factionOf, type Badge, type CardScheme };

const CANON_COLORS = [
  "Red", "Orange", "Yellow", "Green", "Teal", "Blue", "Purple", "Pink",
  "Brown", "Bone", "White", "Grey", "Black", "Gold", "Silver", "Bronze",
];
const CANON_STYLES = [
  "Battle-worn", "Clean/Parade", "Grimdark", "Corrupted", "Heresy-era", "High contrast",
  "Camo", "Winter", "Desert", "Jungle", "Urban", "Monochrome", "Pop culture",
];

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-");

// Palette for the generated preview when there's no screenshot
const paletteFromColors = (colors: string[]) => {
  const hex = colors.map((c) => COLOR_HEX[c]).filter(Boolean);
  const base = ["#5b6670", "#d9a93a", "#2a2e35", "#8fdc3f"];
  return [0, 1, 2, 3].map((i) => hex[i] ?? base[i]);
};

// ---------- build the dataset ----------
type Imported = {
  source: string | null;
  importedAt: string | null;
  schemes: Array<
    Omit<Scheme, "palette" | "subfaction"> & {
      subfaction?: string | null;
      factionName?: string | null;
      colorHex?: Record<string, string>;
    }
  >;
};
const imp = imported as unknown as Imported;

export const IS_DEMO = !imp.schemes?.length;
export const SOURCE = { name: "DoW4 Painter", url: "https://dow4painter.com", importedAt: imp.importedAt };

function fromImported(): Scheme[] {
  const seen = new Set<string>();
  return imp.schemes
    .filter((s) => s.code && s.name && s.faction)
    .map((s) => {
      // register any faction we don't know yet
      if (!FACTIONS[s.faction]) {
        FACTIONS[s.faction] = {
          name: s.factionName || s.faction,
          blurb: `${s.factionName || s.faction} colour schemes.`,
          accent: "#d9a93a",
          glyph: "M12 2 21 6v6c0 5-4 8.5-9 10-5-1.5-9-5-9-10V6z",
        };
      }
      let slug = s.slug || slugify(s.name);
      if (seen.has(slug)) slug = `${slug}-${s.code.toLowerCase()}`;
      seen.add(slug);
      return {
        ...s,
        slug,
        subfaction: s.subfaction ?? null,
        // use the source site's exact color swatches when available
        palette: s.colorHex && Object.keys(s.colorHex).length
          ? s.colors.map((c) => s.colorHex![c] ?? COLOR_HEX[c] ?? "#555")
          : paletteFromColors(s.colors),
        images: s.images ?? [],
        createdAt: s.createdAt || "2026-01-01",
        sourceUrl: s.sourceUrl ?? null,
      };
    });
}

function fromSeed(): Scheme[] {
  return SEED_SCHEMES.map((s) => {
    const p = SEED_PAINTERS.find((x) => x.slug === s.painter);
    return {
      slug: slugify(s.name),
      code: s.code,
      name: s.name,
      faction: s.faction,
      subfaction: s.subfaction ?? null,
      lore: s.lore,
      mode: s.mode,
      palette: s.palette,
      colors: s.colors,
      styles: s.styles,
      description: s.description,
      images: [],
      upvotes: s.upvotes,
      copies: s.copies,
      createdAt: s.createdAt,
      credit: {
        badge: "creator",
        creatorName: p?.name ?? s.painter,
        creatorSlug: s.painter,
        painterSlug: s.painter,
        painterName: p?.name ?? s.painter,
        sharedBySlug: null,
        sharedByName: null,
      },
      sourceUrl: null,
    };
  });
}

export const SCHEMES: Scheme[] = IS_DEMO ? fromSeed() : fromImported();

export const PAINTERS: Painter[] = (() => {
  const map = new Map<string, Painter>();
  for (const s of SCHEMES) {
    const add = (slug: string | null, name: string | null) => {
      if (!slug) return;
      const prev = map.get(slug);
      if (!prev || s.createdAt < prev.joined) {
        const seed = SEED_PAINTERS.find((p) => p.slug === slug);
        map.set(slug, {
          slug,
          name: prev?.name || name || slug,
          bio: seed?.bio || "",
          joined: s.createdAt,
          sourceUrl: IS_DEMO ? null : `${SOURCE.url}/painter/${slug}/`,
        });
      }
    };
    add(s.credit.painterSlug, s.credit.painterName);
    add(s.credit.creatorSlug, s.credit.creatorName);
  }
  return [...map.values()];
})();

export const REQUESTS: Request[] = SEED_REQUESTS;

// Filter options: canonical order first, then anything new found in the data
const union = (key: "colors" | "styles", canon: string[]) => {
  const found = new Set(SCHEMES.flatMap((s) => s[key]));
  return [...canon.filter((c) => found.has(c) || IS_DEMO), ...[...found].filter((c) => !canon.includes(c)).sort()];
};
export const COLORS = union("colors", CANON_COLORS);
export const STYLES = union("styles", CANON_STYLES);

// ---------- helpers ----------
export const isFaction = (s: string) => s in FACTIONS;
export const factionList = () =>
  Object.keys(FACTIONS).filter((f) => SCHEMES.some((s) => s.faction === f) || IS_DEMO);
export const getScheme = (slug: string) => SCHEMES.find((s) => s.slug === slug);
export const getSchemeByCode = (code: string) => SCHEMES.find((s) => s.code === code);
export const getPainter = (slug: string) => PAINTERS.find((p) => p.slug === slug);
export const schemesByPainter = (slug: string) =>
  SCHEMES.filter((s) => s.credit.painterSlug === slug || s.credit.creatorSlug === slug);
export const schemesByFaction = (f: string) => SCHEMES.filter((s) => s.faction === f);
export const schemeHref = (s: Pick<Scheme, "slug">) => `/schemes/${s.slug}`;
export const trending = (n = 6) => [...SCHEMES].sort((a, b) => b.copies - a.copies).slice(0, n);
export const newest = (n = 6) => [...SCHEMES].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, n);
export const featured = (n = 3) => {
  const withImg = SCHEMES.filter((s) => s.images.length);
  return [...(withImg.length >= n ? withImg : SCHEMES)].sort((a, b) => b.upvotes - a.upvotes).slice(0, n);
};
export const totals = () => ({
  schemes: SCHEMES.length,
  painters: PAINTERS.length,
  copies: SCHEMES.reduce((a, s) => a + s.copies, 0),
  openRequests: REQUESTS.filter((r) => !r.fulfilledBy).length,
});
export const painterStats = (slug: string) => {
  const list = schemesByPainter(slug);
  return {
    schemes: list.length,
    copies: list.reduce((a, s) => a + s.copies, 0),
    upvotes: list.reduce((a, s) => a + s.upvotes, 0),
  };
};

// Same wording as the source site: "made by" the creator; shared finds credit the original maker
function byline(s: Scheme) {
  const c = s.credit;
  const byName = (c.badge === "shared" ? c.creatorName : c.painterName ?? c.creatorName) ?? "unknown";
  const byPrefix = c.badge === "creator" || c.badge === "shared" ? "made by" : "by";
  const avatar = (c.badge === "shared" ? c.creatorAvatar : c.painterAvatar ?? c.creatorAvatar) ?? null;
  return { byline: `${byPrefix} ${byName}`, byPrefix, byName, avatar };
}

export const toCard = (s: Scheme): CardScheme => ({
  slug: s.slug,
  code: s.code,
  name: s.name,
  faction: s.faction,
  subfaction: s.subfaction,
  lore: s.lore,
  mode: s.mode,
  palette: s.palette,
  colors: s.colors,
  styles: s.styles,
  upvotes: s.upvotes,
  copies: s.copies,
  createdAt: s.createdAt,
  image: s.images[0] ?? null,
  shots: s.images.length,
  badge: s.credit.badge,
  ...byline(s),
  painterSlug: s.credit.painterSlug,
});

// ---------- chapters / clans / dynasties (long-tail SEO landing pages) ----------
export type Sub = { slug: string; name: string; count: number };
// generic labels make thin pages — skip them
const GENERIC_SUB = /^(homebrew|custom|other|none|misc|n\/a|unknown|-)$/i;
export function subfactionsOf(faction: string, list: Scheme[] = SCHEMES): Sub[] {
  const map = new Map<string, Sub>();
  for (const s of list) {
    if (s.faction !== faction || !s.subfaction || GENERIC_SUB.test(s.subfaction.trim())) continue;
    const slug = slugify(s.subfaction);
    if (!slug) continue;
    const cur = map.get(slug) ?? { slug, name: s.subfaction, count: 0 };
    cur.count++;
    map.set(slug, cur);
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
export const subHref = (faction: string, sub: string) => `/factions/${faction}/${slugify(sub)}`;

/** Steam avatar the source site showed for this painter (used to auto-verify profile claims). */
export const painterAvatar = (slug: string) =>
  SCHEMES.find((s) => s.credit.painterSlug === slug && s.credit.painterAvatar)?.credit.painterAvatar ??
  SCHEMES.find((s) => s.credit.creatorSlug === slug && s.credit.creatorAvatar)?.credit.creatorAvatar ??
  null;
