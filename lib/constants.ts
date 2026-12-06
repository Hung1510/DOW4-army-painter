// Client-safe constants (no dataset import — safe to use in "use client" components)
export type Faction = { name: string; blurb: string; accent: string; glyph: string };
export const FACTIONS: Record<string, Faction> = {
  "space-marines": {
    name: "Space Marines",
    blurb: "Canon Chapters, successor homebrews and Heresy-era legions for the Adeptus Astartes.",
    accent: "#3B6FD4",
    glyph: "M12 2 21 6v6c0 5-4 8.5-9 10-5-1.5-9-5-9-10V6z",
  },
  orks: {
    name: "Orks",
    blurb: "Clan colours, kustom paint jobs and da red wunz wot go fasta.",
    accent: "#5FA82E",
    glyph: "M4 6h16l-2 6 2 6H4l2-6z",
  },
  necrons: {
    name: "Necrons",
    blurb: "Dynasty schemes from ancient bronze to tomb-cold silver and glowing gauss.",
    accent: "#2FD39A",
    glyph: "M12 2 22 12 12 22 2 12z",
  },
  "adeptus-mechanicus": {
    name: "Adeptus Mechanicus",
    blurb: "Forge World robes, cybernetics and the holy rust of the Omnissiah.",
    accent: "#C0392B",
    glyph: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8z",
  },
};

export const COLOR_HEX: Record<string, string> = {
  Red: "#c4231c", Orange: "#d9731e", Yellow: "#e8c547", Green: "#4f8f2e", Teal: "#1f9e8f",
  Blue: "#2f62b8", Purple: "#5e3a8c", Pink: "#e0569a", Brown: "#7a4a26", Bone: "#d8cba8",
  White: "#ece6d6", Grey: "#6e747b", Gray: "#6e747b", Black: "#151515", Gold: "#d9a93a",
  Silver: "#b8bec4", Bronze: "#a06a32",
};

const titleCase = (s: string) => s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
export const factionOf = (slug: string): Faction =>
  FACTIONS[slug] ?? { name: titleCase(slug), blurb: "", accent: "#d9a93a", glyph: FACTIONS["space-marines"].glyph };

export const CODE_RE = /^[A-Za-z0-9_-]{6}$/;
export type Badge = "creator" | "shared" | "bounty" | null;
export const BADGES: Record<Exclude<Badge, null>, { label: string; icon: string; tone: string }> = {
  creator: { label: "Creator", icon: "★", tone: "#d9a93a" },
  shared: { label: "Shared find", icon: "↗", tone: "#7fb4ff" },
  bounty: { label: "Bounty winner", icon: "⚑", tone: "#8fdc3f" },
};

// Slim scheme shape passed to client components
export type CardScheme = {
  slug: string; code: string; name: string; faction: string; subfaction: string | null;
  lore: "canon" | "custom"; mode: "basic" | "advanced"; palette: string[]; colors: string[]; styles: string[];
  upvotes: number; copies: number; createdAt: string; image: string | null; shots: number; badge: Badge;
  byline: string; byPrefix: string; byName: string; avatar: string | null; painterSlug: string | null;
};
