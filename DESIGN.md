# Design System — DoW4 Codex

## Visual direction
Grimdark command console. Near-black, slightly blue-shifted steel surfaces; a fine grid
and film grain (pure CSS, no images); hazard-stripe accents; chamfered "armour plate"
corners (`.plate-cut`). Gold is the only "act here" colour, so CTAs are never ambiguous.
Scheme previews are generated SVG pauldrons painted with each scheme's palette — every
card is unique, crisp at any size, and costs zero image bytes.

Reference structure: Vercel/Stripe (clear hierarchy, generous spacing, one primary CTA
per view). Reference mood: Warhammer 40K UI — stencil type, riveted plates, warning stripes.

## Colour tokens (`app/globals.css` → `@theme`)
| Token | Hex | Use |
|---|---|---|
| `void` | `#0B0C0E` | Page background |
| `hull` | `#14161A` | Cards, panels |
| `plate` | `#1C1F24` | Inputs, raised surfaces |
| `rivet` | `#2A2E35` | Borders, dividers |
| `steel` | `#3A3F47` | Disabled / subtle UI |
| `parchment` | `#ECE6D6` | Primary text (≈15:1 on void) |
| `ash` | `#A8A397` | Secondary text (≈7.8:1 on void, AA/AAA) |
| `gold` | `#D9A93A` | Primary CTA, focus, accents |
| `gold-bright` | `#F0C35A` | Hover, links, highlighted values |
| `blood` | `#C4231C` | Errors, destructive, "trending" |
| `toxic` | `#8FDC3F` | Success (copied, fulfilled) |

Faction accents: Space Marines `#3B6FD4`, Orks `#5FA82E`, Necrons `#2FD39A`, AdMech `#C0392B`.

## Typography
- **Display:** Oswald Variable — uppercase, tracking `0.02–0.3em`. Headings, labels, buttons.
- **Body:** Inter Variable — 16px base, 1.5 line-height.
- **Mono:** system mono stack — scheme codes (case matters, so glyphs must be unambiguous).

Fonts are self-hosted via `@fontsource-variable` (no Google Fonts request, no layout shift).

| Step | Size | Used for |
|---|---|---|
| xs | 12px | Meta, eyebrow labels |
| sm | 14px | Secondary text, chips |
| base | 16px | Body |
| lg | 18px | Card titles, lead text |
| 2xl | 24px | Section titles (small) |
| 3xl | 30px | Section titles |
| 4xl–5xl | 36–48px | Page titles |
| 6xl–7xl | 60–72px | Hero |

## Spacing
Tailwind 4px scale. Conventions: card padding `16px` (p-4), panel padding `24–32px`,
grid gap `20px` (gap-5), section rhythm `80px` (space-y-20), page gutter `16px → 24px` (px-4 sm:px-6),
max content width `1280px` (max-w-7xl). Radius is effectively `0` + chamfer — sharp edges are on-theme.

## Accessibility
Visible gold focus ring on everything (`:focus-visible`), skip-link, ARIA labels on icon/colour
buttons, `aria-pressed` on toggles, `aria-live` result counts + toasts, reduced-motion respected.

## RTS interface language
- **Selection brackets** (`.brackets`): corner marks snap around a card on hover or focus, like selecting a squad.
- **Health bar** (`.hp`): segmented green bar showing popularity (log scale of copies).
- **Resource readout** (header): Schemes / Painters / Copies, styled like RTS resource counters.
- **Keycaps** (`.kbd`): hotkey hints shown next to actions; full list behind `?`.
- **Skirmish lobby**: the hero's "Select your army" faction tiles map to hotkeys 1–4.
- **HUD panels** (`.hud`): bevelled panels for credits, stats and dialogs.
