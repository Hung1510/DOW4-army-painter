import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

// Auto-generated 1200x630 social card used by every page that doesn't set its own.
export const alt = `${site.name} — Dawn of War 4 Army Painter Codes`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  const swatches = ["#1F4FA8", "#9E1B1B", "#5FA82E", "#B8BEC4", "#A3201A", "#D9A93A"];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
          background: "radial-gradient(ellipse at 75% 15%, #3a2c0c 0%, #0b0c0e 60%)", color: "#ece6d6", padding: 72,
        }}
      >
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 8, color: "#d9a93a" }}>DAWN OF WAR IV · ARMY PAINTER</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 88, fontWeight: 800, lineHeight: 1 }}>DAWN OF WAR 4 ARMY PAINTER CODES</div>
          <div style={{ fontSize: 40, marginTop: 16, color: "#a8a397" }}>Every community scheme, with screenshots. Copy in one click.</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 12 }}>
            {swatches.map((c) => (
              <div key={c} style={{ width: 64, height: 64, background: c, border: "3px solid #2a2e35" }} />
            ))}
          </div>
          <div style={{ fontSize: 36, letterSpacing: 6 }}>{site.name.toUpperCase()}</div>
        </div>
      </div>
    ),
    size,
  );
}
