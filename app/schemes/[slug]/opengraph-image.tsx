import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getSchemeWithShots } from "@/lib/community";
import { factionOf } from "@/lib/constants";
import { site } from "@/lib/site";

// The renderer can't draw WebP, so screenshots are fetched once, cropped and converted to JPEG with sharp.
const TIMEOUT_MS = 6000;
async function imageSrc(src: string | undefined): Promise<string | null> {
  if (!src) return null;
  try {
    let input: Buffer;
    if (/^https:\/\//.test(src)) {
      const res = await fetch(src, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { "User-Agent": "DoW4Codex-ShareCard/1.0" } });
      if (!res.ok) return null;
      input = Buffer.from(await res.arrayBuffer());
    } else if (src.startsWith("/")) {
      const rel = path.normalize(src).replace(/^(\.\.[/\\])+/, "");
      input = await readFile(path.join(process.cwd(), "public", rel));
    } else return null;
    const jpg = await sharp(input).resize(520, 630, { fit: "cover", position: "attention" }).jpeg({ quality: 82 }).toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return null; // card still renders, just without the screenshot
  }
}

export const alt = "Dawn of War 4 Army Painter scheme";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const CACHE = { "Cache-Control": "public, max-age=3600, s-maxage=604800, stale-while-revalidate=86400" };

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const s = await getSchemeWithShots((await params).slug);
  if (!s) {
    return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", background: "#0b0c0e" }} />, { ...size, headers: CACHE });
  }
  const f = factionOf(s.faction);
  const shot = await imageSrc(s.images[0]);
  const palette = s.palette.length ? s.palette : ["#2a2e35"];
  const maker = s.credit.creatorName || s.credit.painterName;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0b0c0e", color: "#ece6d6", fontFamily: "sans-serif" }}>
        {/* screenshot */}
        <div style={{ width: 520, height: "100%", display: "flex", position: "relative", background: "#14161a" }}>
          {shot ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shot} alt="" width={520} height={630} style={{ width: 520, height: 630, objectFit: "cover" }} />
          ) : (
            <div style={{ display: "flex", margin: "auto", fontSize: 28, color: "#a8a397", letterSpacing: 6 }}>NO SCREENSHOT</div>
          )}
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 10, background: f.accent, display: "flex" }} />
        </div>

        {/* dossier */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "52px 56px", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 22, letterSpacing: 5, color: "#d9a93a" }}>
              {(f.name + (s.subfaction ? ` // ${s.subfaction}` : "")).toUpperCase().slice(0, 44)}
            </div>
            <div style={{ display: "flex", fontSize: s.name.length > 22 ? 56 : 72, fontWeight: 800, lineHeight: 1.02, marginTop: 18, textTransform: "uppercase" }}>
              {s.name.slice(0, 48)}
            </div>
            {maker && <div style={{ display: "flex", fontSize: 26, color: "#a8a397", marginTop: 16 }}>made by {maker.slice(0, 40)}</div>}
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 20, letterSpacing: 6, color: "#a8a397" }}>ARMY PAINTER CODE</div>
            <div
              style={{
                display: "flex",
                marginTop: 10,
                padding: "14px 24px",
                border: "3px solid #d9a93a",
                background: "rgba(217,169,58,0.12)",
                color: "#f0c35a",
                fontSize: 64,
                fontWeight: 800,
                letterSpacing: 14,
                fontFamily: "monospace",
              }}
            >
              {s.code}
            </div>
            <div style={{ display: "flex", marginTop: 22, height: 16 }}>
              {palette.map((c, i) => (
                <div key={i} style={{ flex: 1, background: c, marginRight: 3, display: "flex", border: "1px solid rgba(255,255,255,0.18)" }} />
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 22, fontSize: 22, color: "#a8a397" }}>
              <span>
                ▲ {s.upvotes} · {s.copies} copies
              </span>
              <span style={{ color: "#ece6d6", letterSpacing: 4 }}>{site.name.toUpperCase()}</span>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, headers: CACHE },
  );
}
