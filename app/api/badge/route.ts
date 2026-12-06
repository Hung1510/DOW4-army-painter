import { getStats } from "@/lib/analytics";

export const dynamic = "force-dynamic";

// Embeddable SVG badge for your portfolio / GitHub README:
//   ![visitors](https://dow4codex.com/api/badge)
//   /api/badge?metric=views | visitors | copies   &label=Custom%20label
const fmt = (n: number) => new Intl.NumberFormat("en", { notation: n >= 10000 ? "compact" : "standard" }).format(n);
const esc = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const metric = (searchParams.get("metric") || "visitors") as "views" | "visitors" | "copies";
  const s = await getStats(1);
  const value = fmt(metric === "views" ? s.views : metric === "copies" ? s.copies : s.visitors);
  const label = esc((searchParams.get("label") || `DoW4 Codex ${metric}`).slice(0, 40));
  const lw = Math.round(label.length * 6.6 + 20);
  const vw = Math.round(value.length * 7.6 + 20);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lw + vw}" height="22" role="img" aria-label="${label}: ${value}">
<rect width="${lw}" height="22" fill="#14161a"/><rect x="${lw}" width="${vw}" height="22" fill="#d9a93a"/>
<rect width="${lw + vw}" height="22" fill="none" stroke="#2a2e35"/>
<g font-family="Verdana,DejaVu Sans,sans-serif" font-size="11" text-anchor="middle">
<text x="${lw / 2}" y="15" fill="#ece6d6">${label}</text>
<text x="${lw + vw / 2}" y="15" fill="#0b0c0e" font-weight="bold">${value}</text></g></svg>`;
  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" },
  });
}
