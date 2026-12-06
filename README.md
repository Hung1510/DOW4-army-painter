# DoW4 Codex — Dawn of War 4 Army Painter Codes

![visitors](https://dow4codex.com/api/badge)

The searchable archive of **Dawn of War 4 Army Painter** scheme codes: screenshots, one-click copy,
RTS-style hotkeys, and full credit to every creator.

**Stack:** Next.js 16 (App Router, static generation) · React 19 · Tailwind CSS 4 · Fuse.js · Upstash Redis

## Features
- **Archive**: every scheme from [DoW4 Painter](https://dow4painter.com), imported with permission. Original creator, sharer and badges (★ Creator / ↗ Shared find / ⚑ Bounty winner) are kept, plus a link back to the original post.
- **Instant fuzzy search** and stacked filters: faction, color, style, credit type, painter mode and lore. Filters are saved in the URL.
- **RTS controls**: `/` search · `1–9` factions · `0` clear · `C` copy the hovered card · `R` random · `A` My Army · `S` submit · `?` help
- **Screenshot-first cards**: badge, shot count, painter credit, color tags, code + Copy, upvotes and copies
- **My Army**: save schemes and copy all their codes as one list (no account needed)
- Painter profiles and leaderboard, request board, 4-step submission form
- **Visit counter**: unique visitors, views, copies, top pages, a `/stats` page and an embeddable SVG badge

## SEO
- 800+ static pages, each with its own title, description, canonical URL and screenshot Open Graph image
- Title pattern: "`<Scheme>` – `<Faction>` Army Painter Code `<CODE>` for Dawn of War 4"
- `sitemap.xml`, `robots.txt`, web manifest, auto-generated Open Graph image
- Structured data (JSON-LD): `WebSite` with search, `CreativeWork` (with author and `isBasedOn` → source), `BreadcrumbList`, `CollectionPage`, `ProfilePage`, `HowTo`, `FAQPage`

## Setup
```bash
npm install
cp .env.example .env.local
npm run import -- --limit 5   # test: import 5 schemes and print them
npm run import                # full import → data/imported/schemes.json
npm run dev                   # http://localhost:3000
```
Without an import the site runs on demo data. Re-run `npm run import` whenever you want fresh schemes;
already-downloaded pages are cached in `.cache/` (use `--fresh` to refetch). If a page parses badly, check
`data/imported/report.json`.

## Accounts & painter profiles
- **Sign in with Steam** (OpenID 2.0, verified server-side with Steam, no API key needed) or **Discord** (OAuth2, needs `DISCORD_CLIENT_ID/SECRET`).
- Sessions: HMAC-signed, httpOnly cookie (`SESSION_SECRET`); users stored in Redis.
- **Claim a painter profile** from `/me`. A Steam login whose avatar matches the painter's imported Steam avatar is verified instantly; other claims go to the `/admin` queue.
- Verified painters edit notes, colors and tags of their schemes; submissions made while signed in are linked to the account.

## Compare
`/compare?s=a,b,c` puts up to three schemes side by side, with pairwise palette similarity (CIEDE2000) and differing rows flagged. Pick schemes with ⇄ on any card (hotkey `X`).

## Community screenshots
Players can **paste** (Ctrl+V), drag or browse in-game screenshots, both when submitting a new scheme and on
any existing scheme page ("Post your screenshots"). Images are resized to WebP in the browser, uploaded
one at a time, and go into a **moderation queue** at `/admin`. Approved items appear within about 5 minutes.

Setup on Vercel:
1. **Storage → Blob** → create a store and connect it (sets `BLOB_READ_WRITE_TOKEN`)
2. **Upstash for Redis** (same one as the visit counter) stores the queue
3. Set `ADMIN_KEY` to a long random string, then log in at `/admin`

In local dev, uploads go to `public/uploads` and the queue is kept in memory; `/admin` is open without a key.

## Visit counter
1. Vercel → your project → **Storage** → **Upstash for Redis** (free) → connect. The env vars are filled in automatically.
2. Add `ANALYTICS_SALT` (any random string).
3. Redeploy. Live numbers appear in the footer and on `/stats`.

Badge for a portfolio or README: `https://dow4codex.com/api/badge` (`?metric=views|visitors|copies&label=...`)

The counter is privacy-friendly: no cookies, IPs are hashed with a daily-rotating salt, bots are ignored, and Do Not Track is respected.

## Customise
- Name, URL and keywords: `lib/site.ts`
- Data layer: `lib/data.ts` (client-safe constants are in `lib/constants.ts`)
- Design tokens: `app/globals.css`, documented in `DESIGN.md`

Unofficial fan project. Not affiliated with Games Workshop, KING Art Games or Deep Silver.
Scheme content belongs to its creators and is shared with permission from DoW4 Painter.
