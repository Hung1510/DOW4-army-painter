// Color science used by Color Match and screenshot tag suggestions. Pure functions, client-safe.
//   sRGB → CIELAB conversion, CIEDE2000 perceptual distance, and k-means++ palette extraction.

export type Lab = [number, number, number];
type RGB = [number, number, number];

export function hexToRgb(hex: string): RGB {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbToHex = ([r, g, b]: RGB) =>
  "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");

// sRGB (D65) → CIELAB
export function rgbToLab([r, g, b]: RGB): Lab {
  const lin = (c: number) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [fx, fy, fz] = [f(X), f(Y), f(Z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
export const hexToLab = (hex: string) => rgbToLab(hexToRgb(hex));

function labToRgb([L, a, b]: Lab): RGB {
  const fy = (L + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;
  const inv = (t: number) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
  const [X, Y, Z] = [inv(fx) * 0.95047, inv(fy), inv(fz) * 1.08883];
  const g = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  return [
    g(X * 3.2406 + Y * -1.5372 + Z * -0.4986),
    g(X * -0.9689 + Y * 1.8758 + Z * 0.0415),
    g(X * 0.0557 + Y * -0.204 + Z * 1.057),
  ];
}
export const labToHex = (lab: Lab) => rgbToHex(labToRgb(lab));

/** CIEDE2000 color difference — the industry standard for "how different do these look". */
export function deltaE2000([L1, a1, b1]: Lab, [L2, a2, b2]: Lab): number {
  const rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cb = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1;
  const a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);
  const h = (b: number, a: number) => {
    if (a === 0 && b === 0) return 0;
    const v = Math.atan2(b, a) / rad;
    return v < 0 ? v + 360 : v;
  };
  const h1p = h(b1, a1p);
  const h2p = h(b2, a2p);
  const dLp = L2 - L1;
  const dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad);
  const Lbp = (L1 + L2) / 2;
  const Cbp = (C1p + C2p) / 2;
  let hbp = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) > 180) hbp += h1p + h2p < 360 ? 360 : -360;
    hbp /= 2;
  }
  const T =
    1 -
    0.17 * Math.cos((hbp - 30) * rad) +
    0.24 * Math.cos(2 * hbp * rad) +
    0.32 * Math.cos((3 * hbp + 6) * rad) -
    0.2 * Math.cos((4 * hbp - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hbp - 275) / 25) ** 2));
  const Rc = 2 * Math.sqrt(Cbp ** 7 / (Cbp ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lbp - 50) ** 2) / Math.sqrt(20 + (Lbp - 50) ** 2);
  const Sc = 1 + 0.045 * Cbp;
  const Sh = 1 + 0.015 * Cbp * T;
  const Rt = -Math.sin(2 * dTheta * rad) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
}

/**
 * How well a scheme's palette covers the colors someone asked for.
 * For each query color take the closest palette color (ΔE2000), then average.
 * Returns 0–100 (100 = identical).
 */
export function matchScore(query: Lab[], palette: Lab[]): number {
  if (!query.length || !palette.length) return 0;
  const avg = query.reduce((sum, q) => sum + Math.min(...palette.map((p) => deltaE2000(q, p))), 0) / query.length;
  return Math.max(0, Math.round(100 - avg * 2));
}

/**
 * Dominant colors of an image via k-means++ in CIELAB.
 * Pixels are subsampled for speed; very dark/near-grey background pixels are down-weighted
 * so the army's paint wins over terrain and shadows.
 */
export function extractPalette(data: Uint8ClampedArray, k = 5, maxSamples = 6000): { hex: string; lab: Lab; weight: number }[] {
  const px = data.length / 4;
  const step = Math.max(1, Math.floor(px / maxSamples));
  const pts: Lab[] = [];
  const w: number[] = [];
  for (let i = 0; i < px; i += step) {
    if (data[i * 4 + 3] < 128) continue;
    const lab = rgbToLab([data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]);
    const chroma = Math.hypot(lab[1], lab[2]);
    pts.push(lab);
    w.push(0.25 + Math.min(1, chroma / 40) + (lab[0] > 85 ? 0.3 : 0)); // favour painted (saturated) or bright surfaces
  }
  if (!pts.length) return [];
  k = Math.min(k, pts.length);

  // deterministic k-means++ seeding (no Math.random → same image, same result)
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const centers: Lab[] = [pts[Math.floor(rnd() * pts.length)]];
  const dist2 = (a: Lab, b: Lab) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  while (centers.length < k) {
    const d = pts.map((p) => Math.min(...centers.map((c) => dist2(p, c))));
    let r = rnd() * d.reduce((a, b) => a + b, 0);
    let idx = 0;
    while (r > d[idx] && idx < d.length - 1) r -= d[idx++];
    centers.push(pts[idx]);
  }

  const assign = new Array(pts.length).fill(0);
  for (let iter = 0; iter < 12; iter++) {
    let moved = false;
    pts.forEach((p, i) => {
      let best = 0;
      let bd = Infinity;
      centers.forEach((c, j) => {
        const dd = dist2(p, c);
        if (dd < bd) (bd = dd), (best = j);
      });
      if (assign[i] !== best) (assign[i] = best), (moved = true);
    });
    const sum = centers.map(() => [0, 0, 0, 0]);
    pts.forEach((p, i) => {
      const s = sum[assign[i]];
      s[0] += p[0] * w[i];
      s[1] += p[1] * w[i];
      s[2] += p[2] * w[i];
      s[3] += w[i];
    });
    sum.forEach((s, j) => {
      if (s[3]) centers[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
    });
    if (!moved) break;
  }

  const weight = centers.map(() => 0);
  assign.forEach((a, i) => (weight[a] += w[i]));
  const total = weight.reduce((a, b) => a + b, 0) || 1;
  return centers
    .map((lab, j) => ({ lab, hex: labToHex(lab), weight: weight[j] / total }))
    .filter((c) => c.weight > 0.02)
    .sort((a, b) => b.weight - a.weight);
}

/** Read pixels from an image file / blob in the browser, downscaled for speed. */
export async function imagePixels(src: Blob, size = 160): Promise<Uint8ClampedArray> {
  const bmp = await createImageBitmap(src);
  const scale = Math.min(1, size / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * scale));
  c.height = Math.max(1, Math.round(bmp.height * scale));
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return ctx.getImageData(0, 0, c.width, c.height).data;
}

/** Map arbitrary colors to the site's named color tags (nearest by ΔE2000). */
export function nameColors(colors: { lab: Lab; weight: number }[], named: Record<string, string>, max = 4): string[] {
  const entries = Object.entries(named).map(([n, h]) => [n, hexToLab(h)] as const);
  const out: string[] = [];
  for (const c of colors) {
    let best = "";
    let bd = Infinity;
    for (const [n, lab] of entries) {
      const d = deltaE2000(c.lab, lab);
      if (d < bd) (bd = d), (best = n);
    }
    if (best && !out.includes(best) && bd < 30) out.push(best);
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Keep the colors that are likely paint, not terrain/shadow: drop dark, low-chroma clusters
 * whenever enough colorful ones exist. Falls back to the raw order for monochrome schemes.
 */
export function paintColors<T extends { lab: Lab; weight: number }>(pal: T[], want = 3): T[] {
  const isBackdrop = (c: T) => c.lab[0] < 32 && Math.hypot(c.lab[1], c.lab[2]) < 12;
  const paint = pal.filter((c) => !isBackdrop(c));
  return (paint.length >= Math.min(2, want) ? paint : pal).slice(0, want);
}
