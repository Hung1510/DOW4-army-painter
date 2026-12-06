// Demo data — only used until you run `npm run import`.
export type SeedScheme = {
  code: string; name: string; faction: string; subfaction?: string; painter: string;
  lore: "canon" | "custom"; mode: "basic" | "advanced"; palette: string[];
  colors: string[]; styles: string[]; description: string; upvotes: number; copies: number;
  createdAt: string; featured?: boolean;
};

export type SeedPainter = { slug: string; name: string; bio: string; joined: string };

export const SEED_PAINTERS: SeedPainter[] = [
  { slug: "ferrum-vox", name: "Ferrum Vox", bio: "Forge World obsessive. Rust is a feature.", joined: "2026-03-02" },
  { slug: "greywake", name: "Greywake", bio: "Successor chapters with too much lore.", joined: "2026-02-11" },
  { slug: "skarfang", name: "Skarfang", bio: "Red ones go fasta. Proven by science.", joined: "2026-04-19" },
  { slug: "tomb-scribe", name: "Tomb Scribe", bio: "Sixty million years of metallics.", joined: "2026-01-28" },
  { slug: "ashen-quill", name: "Ashen Quill", bio: "Weathering, chipping, mud. Nothing stays clean.", joined: "2026-05-07" },
  { slug: "lumen-9", name: "Lumen-9", bio: "High-contrast schemes that read at max zoom.", joined: "2026-03-30" },
  { slug: "brother-calix", name: "Brother Calix", bio: "Canon-accurate or it didn't happen.", joined: "2026-02-02" },
];

const S = (s: SeedScheme) => s;

export const SEED_SCHEMES: SeedScheme[] = [
  S({ code: "Vx7-qA", name: "Ultramarines — 2nd Company", faction: "space-marines", subfaction: "Ultramarines", painter: "brother-calix", lore: "canon", mode: "advanced", palette: ["#1F4FA8", "#C9A44A", "#E8E4DA", "#C4231C"], colors: ["Blue", "Gold", "White"], styles: ["Clean/Parade"], description: "Codex-accurate company markings with gold trim and red lenses.", upvotes: 214, copies: 3120, createdAt: "2026-02-05", featured: true }),
  S({ code: "bL4n_K", name: "Blood Angels — Last Wall", faction: "space-marines", subfaction: "Blood Angels", painter: "brother-calix", lore: "canon", mode: "basic", palette: ["#9E1B1B", "#1A1A1A", "#C9A44A", "#4FD1E8"], colors: ["Red", "Black", "Gold"], styles: ["Clean/Parade"], description: "Deep arterial red with black jump-pack detailing.", upvotes: 188, copies: 2650, createdAt: "2026-02-09", featured: true }),
  S({ code: "gW91tz", name: "Grey Wake Successors", faction: "space-marines", subfaction: "Homebrew", painter: "greywake", lore: "custom", mode: "advanced", palette: ["#5B6670", "#D9C9A3", "#2B2F33", "#E3B23C"], colors: ["Grey", "Bone"], styles: ["Battle-worn", "Grimdark"], description: "Storm-grey plate, bone pauldrons, amber lenses. Scuffed edges throughout.", upvotes: 142, copies: 1710, createdAt: "2026-03-14", featured: true }),
  S({ code: "Ir0n-H", name: "Iron Hands — Clan Raukaan", faction: "space-marines", subfaction: "Iron Hands", painter: "brother-calix", lore: "canon", mode: "basic", palette: ["#1B1C1E", "#A7ADB4", "#E8E4DA", "#36D16B"], colors: ["Black", "Silver", "White"], styles: ["High contrast"], description: "Black armour, gunmetal bionics, green optics.", upvotes: 97, copies: 1240, createdAt: "2026-03-01" }),
  S({ code: "dRk_A1", name: "Dark Angels — Deathwing Echo", faction: "space-marines", subfaction: "Dark Angels", painter: "greywake", lore: "canon", mode: "advanced", palette: ["#D8CBA8", "#1E3A2A", "#8E1B1B", "#5FE0A0"], colors: ["Bone", "Green", "Red"], styles: ["Clean/Parade"], description: "Bone Terminator-inspired plate with green robes.", upvotes: 121, copies: 1580, createdAt: "2026-02-22" }),
  S({ code: "W1ntR9", name: "Frostbound Watch", faction: "space-marines", subfaction: "Homebrew", painter: "ashen-quill", lore: "custom", mode: "advanced", palette: ["#DDE3E8", "#6E8093", "#2A3138", "#7FD3FF"], colors: ["White", "Grey", "Blue"], styles: ["Winter", "Battle-worn"], description: "Snow-camo plate with frost-blue lenses for ice world maps.", upvotes: 76, copies: 890, createdAt: "2026-05-11" }),
  S({ code: "Hrsy_3", name: "Sons of the Pyre (Pre-Heresy)", faction: "space-marines", subfaction: "Homebrew", painter: "greywake", lore: "custom", mode: "basic", palette: ["#C96A1E", "#2B2B2B", "#B08D3C", "#F4D35E"], colors: ["Orange", "Black", "Bronze"], styles: ["Heresy-era"], description: "Burnt orange legion colours with bronze trim.", upvotes: 58, copies: 610, createdAt: "2026-06-02" }),
  S({ code: "Cr4sh-X", name: "Corrupted Brotherhood", faction: "space-marines", subfaction: "Renegades", painter: "ashen-quill", lore: "custom", mode: "advanced", palette: ["#3A1E3F", "#8C6C2B", "#5E0F12", "#B7FF3C"], colors: ["Purple", "Bronze", "Red"], styles: ["Corrupted", "Grimdark"], description: "Purple plate tarnished with rotting bronze and sickly glow.", upvotes: 133, copies: 1330, createdAt: "2026-04-25", featured: true }),

  S({ code: "rEdW4z", name: "Evil Sunz Speed Mob", faction: "orks", subfaction: "Evil Sunz", painter: "skarfang", lore: "canon", mode: "basic", palette: ["#B3261E", "#3E6B2A", "#E8C547", "#FFDD33"], colors: ["Red", "Green", "Yellow"], styles: ["Battle-worn"], description: "Red goez fasta. Dagged yellow flames on every vehicle.", upvotes: 167, copies: 2210, createdAt: "2026-04-21", featured: true }),
  S({ code: "G0ff_s", name: "Goff Black-n-White", faction: "orks", subfaction: "Goffs", painter: "skarfang", lore: "canon", mode: "basic", palette: ["#151515", "#E6E6E6", "#4C7A2D", "#C4231C"], colors: ["Black", "White", "Green"], styles: ["High contrast"], description: "Black and white dags, proper Goff style.", upvotes: 110, copies: 1490, createdAt: "2026-04-23" }),
  S({ code: "dEth5k", name: "Deathskulls Lootas", faction: "orks", subfaction: "Deathskulls", painter: "skarfang", lore: "canon", mode: "advanced", palette: ["#2F62B8", "#9A8466", "#5B8F2E", "#F2F2F2"], colors: ["Blue", "Brown", "Green"], styles: ["Battle-worn"], description: "Lucky blue warpaint over scavenged scrap metal.", upvotes: 84, copies: 990, createdAt: "2026-05-03" }),
  S({ code: "Snz_B1", name: "Snakebite Rust Riders", faction: "orks", subfaction: "Snakebites", painter: "ashen-quill", lore: "canon", mode: "advanced", palette: ["#7A4A26", "#C9A44A", "#46682B", "#E05A2A"], colors: ["Brown", "Bronze", "Green"], styles: ["Desert", "Battle-worn"], description: "Sun-baked leather, rusted iron and squig-hide.", upvotes: 49, copies: 520, createdAt: "2026-06-19" }),
  S({ code: "P1nkW4", name: "Da Pink Boyz", faction: "orks", subfaction: "Homebrew", painter: "lumen-9", lore: "custom", mode: "basic", palette: ["#E0569A", "#2B2B2B", "#F2D14B", "#5FA82E"], colors: ["Pink", "Black", "Yellow"], styles: ["Pop culture", "High contrast"], description: "Nobody laughs twice.", upvotes: 92, copies: 1105, createdAt: "2026-05-30" }),

  S({ code: "Szr3kh", name: "Szarekhan Dynasty", faction: "necrons", subfaction: "Szarekhan", painter: "tomb-scribe", lore: "canon", mode: "advanced", palette: ["#B8BEC4", "#2E2A55", "#C9A44A", "#56F0B8"], colors: ["Silver", "Purple", "Gold"], styles: ["Clean/Parade"], description: "Polished silver with royal purple and gold accents.", upvotes: 176, copies: 2380, createdAt: "2026-02-14", featured: true }),
  S({ code: "Sautk_", name: "Sautekh Classic", faction: "necrons", subfaction: "Sautekh", painter: "tomb-scribe", lore: "canon", mode: "basic", palette: ["#8E949A", "#1C1C1C", "#7A6A3A", "#3BFF6E"], colors: ["Silver", "Black", "Green"], styles: ["Battle-worn"], description: "Gunmetal with the iconic green gauss glow.", upvotes: 158, copies: 2290, createdAt: "2026-01-30" }),
  S({ code: "N3phrK", name: "Nephrekh Gold", faction: "necrons", subfaction: "Nephrekh", painter: "tomb-scribe", lore: "canon", mode: "advanced", palette: ["#C9A44A", "#2D2A26", "#E8E4DA", "#FF9F2E"], colors: ["Gold", "Black"], styles: ["Clean/Parade"], description: "Molten gold with amber energy.", upvotes: 101, copies: 1360, createdAt: "2026-03-08" }),
  S({ code: "Bl0dKl", name: "Flayed Crimson", faction: "necrons", subfaction: "Homebrew", painter: "lumen-9", lore: "custom", mode: "advanced", palette: ["#5A5E63", "#7A0F14", "#2B2B2B", "#FF3B3B"], colors: ["Grey", "Red"], styles: ["Grimdark", "Corrupted"], description: "Dull steel with blood-red glow — Flayer cult vibes.", upvotes: 88, copies: 940, createdAt: "2026-05-21" }),
  S({ code: "Tmb_Ic", name: "Icetomb Awakening", faction: "necrons", subfaction: "Homebrew", painter: "lumen-9", lore: "custom", mode: "basic", palette: ["#E3E8EC", "#5C7A93", "#1F2730", "#6FE7FF"], colors: ["White", "Blue", "Silver"], styles: ["Winter", "High contrast"], description: "Frost-white carapace with cyan glow.", upvotes: 63, copies: 700, createdAt: "2026-06-28" }),

  S({ code: "Mrs-01", name: "Forge World Mars", faction: "adeptus-mechanicus", subfaction: "Mars", painter: "ferrum-vox", lore: "canon", mode: "advanced", palette: ["#A3201A", "#8C8C8C", "#C9A44A", "#4CE3FF"], colors: ["Red", "Silver", "Gold"], styles: ["Clean/Parade"], description: "Classic Martian red robes with gleaming augmetics.", upvotes: 149, copies: 2010, createdAt: "2026-03-04", featured: true }),
  S({ code: "Mtl_c4", name: "Metalica Ironclads", faction: "adeptus-mechanicus", subfaction: "Metalica", painter: "ferrum-vox", lore: "canon", mode: "basic", palette: ["#C4C8CC", "#B3261E", "#2B2B2B", "#F2D14B"], colors: ["Silver", "Red", "Black"], styles: ["High contrast"], description: "Bare-metal white-silver with hazard red.", upvotes: 92, copies: 1185, createdAt: "2026-03-17" }),
  S({ code: "Rst-77", name: "Holy Rust Pilgrims", faction: "adeptus-mechanicus", subfaction: "Homebrew", painter: "ferrum-vox", lore: "custom", mode: "advanced", palette: ["#8A4B22", "#3C3A36", "#B08D3C", "#7FD13B"], colors: ["Brown", "Bronze", "Grey"], styles: ["Battle-worn", "Grimdark"], description: "Rust is merely patina approved by the Omnissiah.", upvotes: 71, copies: 760, createdAt: "2026-06-10" }),
  S({ code: "Lcs_9z", name: "Lucius Black-Hull", faction: "adeptus-mechanicus", subfaction: "Lucius", painter: "ashen-quill", lore: "canon", mode: "basic", palette: ["#1E1E22", "#C9A44A", "#7C2D12", "#4CE3FF"], colors: ["Black", "Gold", "Brown"], styles: ["Urban"], description: "Night-black robes with gilded tools.", upvotes: 54, copies: 560, createdAt: "2026-07-01" }),
];

export type Request = {
  id: string;
  title: string;
  faction: string;
  details: string;
  author: string;
  createdAt: string;
  fulfilledBy?: { code: string; painter: string };
};

export const REQUESTS: Request[] = [
  { id: "r1", title: "Space Wolves with heavy weathering", faction: "space-marines", details: "Blue-grey plate, yellow/red pauldron trim, lots of snow and grime.", author: "Hrothgar", createdAt: "2026-11-28" },
  { id: "r2", title: "Bad Moons ork mob (yellow + black checks)", faction: "orks", details: "As close to the canon Bad Moons look as the painter allows.", author: "Gorbag", createdAt: "2026-11-30" },
  { id: "r3", title: "Mephrit Dynasty", faction: "necrons", details: "Bronze/red solar fire look, orange glow.", author: "Anrakyr", createdAt: "2026-12-01" },
  { id: "r4", title: "Forge World Stygies VIII", faction: "adeptus-mechanicus", details: "Dark green-black robes, red trim.", author: "Magos_K", createdAt: "2026-12-03" },
  { id: "r5", title: "Salamanders parade colours", faction: "space-marines", details: "Bright green, gold trim, red lenses.", author: "Vulkan_fan", createdAt: "2026-11-20", fulfilledBy: { code: "Vx7-qA", painter: "brother-calix" } },
];

