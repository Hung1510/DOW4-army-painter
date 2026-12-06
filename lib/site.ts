// Single source of truth for branding + SEO. Change these and the whole site follows.
export const site = {
  name: "DoW4 Codex",
  shortName: "DoW4 Codex",
  tagline: "Dawn of War IV Army Painter Codes",
  description:
    "Every Dawn of War 4 Army Painter code in one place. Browse hundreds of DoW4 color schemes for Space Marines, Orks, Necrons and Adeptus Mechanicus with screenshots — copy a code in one click and paste it in-game.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://dow4codex.com").replace(/\/$/, ""),
  locale: "en_US",
  keywords: [
    "Dawn of War 4",
    "Dawn of War IV",
    "DoW4",
    "Dawn of War 4 army painter",
    "Dawn of War 4 army painter codes",
    "DoW4 army painter",
    "DoW4 codes",
    "Dawn of War 4 paint schemes",
    "Dawn of War 4 color schemes",
    "Dawn of War 4 scheme codes",
    "DoW4 painter codes",
    "Warhammer 40k Dawn of War 4",
    "Space Marines color scheme",
    "Necrons color scheme",
    "Orks color scheme",
    "Adeptus Mechanicus color scheme",
  ],
  twitter: "",
  googleVerification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
};

export const absoluteUrl = (path = "/") => `${site.url}${path.startsWith("/") ? path : `/${path}`}`;
