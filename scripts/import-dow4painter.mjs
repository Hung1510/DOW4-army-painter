#!/usr/bin/env node
/**
 * Imports published schemes from dow4painter.com (used with the owner's permission)
 * into data/imported/schemes.json, keeping full credit:
 *   - badge: ★ Creator / ↗ Shared find / Bounty winner
 *   - original creator ("made by …") and the painter who shared it ("shared by …")
 *   - link back to the original scheme page
 *
 * Usage:
 *   npm run import                 # full import (uses cache for pages already downloaded)
 *   npm run import -- --limit 5    # quick test on 5 schemes, prints them
 *   npm run import -- --fresh      # ignore cache, re-download everything
 *
 * Polite by default: 2 parallel requests, 400 ms gap, raw HTML cached in .cache/.
 */
import * as cheerio from "cheerio";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const BASE = "https://dow4painter.com";
const OUT = path.resolve("data/imported/schemes.json");
const REPORT = path.resolve("data/imported/report.json");
const CACHE = path.resolve(".cache/dow4painter");
const UA = "DoW4CodexImporter/1.0 (+authorised import; contact via site owner)";

const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : d;
};
const LIMIT = Number(opt("limit", 0)) || Infinity;
const CONCURRENCY = Number(opt("concurrency", 2));
const DELAY = Number(opt("delay", 400));
const FRESH = flag("fresh");
const DEBUG = flag("debug");
const ONLY = opt("only", "").split(",").map((u) => u.trim()).filter(Boolean);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clean = (s = "") => s.replace(/\s+/g, " ").trim();
const toNum = (s) => (s ? Number(String(s).replace(/[^\d]/g, "")) || 0 : 0);

async function get(url, { cache = true } = {}) {
  const key = crypto.createHash("sha1").update(url).digest("hex");
  const file = path.join(CACHE, `${key}.html`);
  if (cache && !FRESH && existsSync(file)) return readFile(file, "utf8");
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html,application/xml" } });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.text();
      if (cache) {
        await mkdir(CACHE, { recursive: true });
        await writeFile(file, body);
      }
      await sleep(DELAY);
      return body;
    } catch (e) {
      if (attempt === 3) throw new Error(`${url}: ${e.message}`);
      await sleep(1500 * attempt);
    }
  }
}

// ---------- 1. discover scheme URLs from the WordPress sitemaps ----------
async function schemeUrls() {
  const index = await get(`${BASE}/wp-sitemap.xml`, { cache: false });
  const $ = cheerio.load(index, { xml: true });
  const maps = $("loc")
    .map((_, el) => $(el).text().trim())
    .get()
    .filter((u) => /posts-dow4_scheme-\d+\.xml$/.test(u));
  const urls = [];
  for (const m of maps) {
    const x = cheerio.load(await get(m, { cache: false }), { xml: true });
    x("loc").each((_, el) => urls.push(x(el).text().trim()));
  }
  return [...new Set(urls)];
}

// ---------- 2. parse one scheme page ----------
// Finds the element whose own text is exactly `label` and returns its container.
function labelBlock($, root, label) {
  const re = new RegExp(`^${label}\\s*:?$`, "i");
  const el = root
    .find("*")
    .filter((_, e) => re.test(clean($(e).clone().children().remove().end().text())))
    .first();
  if (!el.length) return null;
  // value is usually the next sibling (<dt>/<dd>, label/span) or the parent row
  const next = el.next();
  return next.length && clean(next.text()) ? next : el.parent();
}
const labelText = ($, root, label) => {
  const b = labelBlock($, root, label);
  if (!b) return "";
  return clean(b.text()).replace(new RegExp(`^${label}\\s*:?\\s*`, "i"), "");
};

const slugFromPainterHref = (href) => href?.match(/\/painter\/([^/?#]+)/)?.[1] ?? null;

// Painter link: <a class="dow4-user" href="/painter/x/"><span|img class="dow4-avatar">U</span><span>Name</span></a>
function readUser($, a) {
  if (!a || !a.length) return null;
  const clone = a.clone();
  const avatarImg = clone.find("img.dow4-avatar").attr("src") || null;
  clone.find(".dow4-avatar").remove(); // drop the avatar initial ("U") so names aren't doubled
  return { slug: slugFromPainterHref(a.attr("href")), name: clean(clone.text()), avatar: avatarImg };
}

const stripSize = (u) => u.replace(/-\d+x\d+(\.\w+)$/, "$1");

export function parseScheme(html, url) {
  const $ = cheerio.load(html);
  const meta = (p) => $(`meta[property="${p}"], meta[name="${p}"]`).attr("content") || "";
  const desc = meta("description") || meta("og:description");

  // Only read the scheme itself — not comments or the "More … schemes" grid
  $("script, style, noscript").remove();
  $(".dow4-comments, #comments, .dow4-more").remove();
  const root = $(".dow4-single").length ? $(".dow4-single") : $("main").length ? $("main") : $("body");
  const panel = root.find(".dow4-panel").length ? root.find(".dow4-panel") : root;
  const text = clean(root.text());

  const name = clean($("h1").first().text()) || meta("og:title").split("–")[0].trim();
  const code =
    panel.find("code.dow4-code").first().text().trim() ||
    panel.find("[data-code]").first().attr("data-code") ||
    desc.match(/code\s+([A-Za-z0-9_-]{6})\b/i)?.[1] ||
    "";

  // <dl class="dow4-meta"><dt>Label</dt><dd>value</dd>…
  const dd = (label) => {
    let out = null;
    root.find(".dow4-meta dt, dl dt").each((_, dt) => {
      if (!out && clean($(dt).text()).toLowerCase() === label.toLowerCase()) out = $(dt).next("dd");
    });
    return out;
  };

  let faction = null;
  let subfaction = null;
  root.find("a[href*='/faction/']").each((_, a) => {
    const m = $(a).attr("href").match(/\/faction\/([^/?#]+)\/?(?:([^/?#]+)\/?)?$/);
    if (!m) return;
    if (m[2] && !subfaction) subfaction = clean($(a).text());
    else if (!m[2] && !faction) faction = { slug: m[1], name: clean($(a).text()) };
  });
  // fallback: post classes like "dow4_faction-necrons"
  if (!faction) {
    const cls = root.closest("article").attr("class") || $("article").first().attr("class") || "";
    const f = cls.match(/dow4_faction-([\w-]+)/)?.[1];
    if (f) faction = { slug: f, name: f.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) };
  }

  const loreDd = dd("Lore");
  const originHref = (loreDd ?? root).find("a[href*='origin=']").first().attr("href") || "";
  const lore = /origin=canon/.test(originHref) ? "canon" : "custom";
  const modeText = clean(dd("Painter mode")?.text() || "");
  const mode = /advanced|per unit/i.test(modeText) ? "advanced" : "basic";

  // Colors with the source site's own hex values (style="--c:#141414")
  const colors = [];
  const colorHex = {};
  root.find(".dow4-meta .dow4-color-link, a[href*='colors=']").each((_, a) => {
    const label = clean($(a).find("span:not(.dow4-dot)").text() || $(a).text());
    if (!label || colors.includes(label)) return;
    colors.push(label);
    const hex = ($(a).find(".dow4-dot").attr("style") || "").match(/--c:\s*(#[0-9a-f]{3,8})/i)?.[1];
    if (hex) colorHex[label] = hex;
  });
  const styles = [
    ...new Set(
      root
        .find("a[href*='style=']")
        .map((_, a) => clean($(a).text()))
        .get()
        .filter(Boolean),
    ),
  ];

  // ---- credits ----
  const creditBox = root.find(".dow4-credit").first();
  const badgeEl = creditBox.find(".dow4-badge").first();
  const badgeCls = badgeEl.attr("class") || "";
  const badgeTxt = clean(badgeEl.text());
  const badge = /bounty/i.test(badgeCls + badgeTxt)
    ? "bounty"
    : /shared|found/i.test(badgeCls + badgeTxt)
      ? "shared"
      : /creator/i.test(badgeCls + badgeTxt)
        ? "creator"
        : null;

  let creator = null; // { name, slug, avatar }
  let sharer = null;
  creditBox.find("p").each((_, p) => {
    const el = $(p);
    const t = clean(el.text()).replace(/\s*·?\s*Made this\?.*$/i, "");
    const user = readUser($, el.find("a.dow4-user, a[href*='/painter/']").first());
    if (/^(painted|made|created) by/i.test(t) || /^original creator/i.test(t)) {
      creator = user ?? { slug: null, name: t.replace(/^(painted by|made by|created by|original creator:?)\s*/i, ""), avatar: null };
    } else if (/^(shared|found) by/i.test(t)) {
      sharer = user ?? { slug: null, name: t.replace(/^(shared by|found by)\s*/i, ""), avatar: null };
    }
  });
  if (!creator && !sharer) {
    // last resort: first painter link in the panel
    const u = readUser($, panel.find("a.dow4-user, a[href*='/painter/']").first());
    if (u) creator = u;
  }
  const listedUnder = sharer ?? creator;

  // ---- screenshots: full-size gallery links, hero first; never the resized copies ----
  const imgs = [];
  const push = (h) => {
    if (!h || !/\/wp-content\/uploads\/.+\.(webp|png|jpe?g|avif)$/i.test(h)) return;
    const full = stripSize(new URL(h, BASE).href);
    if (!imgs.includes(full)) imgs.push(full);
  };
  push(root.find("a.dow4-hero").attr("href"));
  root.find(".dow4-thumbs a, a[data-dow4-lightbox]").each((_, a) => push($(a).attr("href")));
  if (!imgs.length) root.find("img[src*='/wp-content/uploads/']").each((_, i) => push($(i).attr("src")));
  if (!imgs.length && meta("og:image")) push(meta("og:image"));

  // ---- stats ----
  const upvotes = toNum(panel.find(".dow4-vote [data-count]").first().text()) || toNum(text.match(/▲\s*([\d,]+)\s*upvotes?/i)?.[1]);
  const copies =
    toNum(panel.find("[data-dow4-copies] b").first().text()) ||
    toNum(text.match(/(?:^|[\s·|])([\d,]+)\s+cop(?:ies|y)\b(?!\s+code)/)?.[1]);
  const added = text.match(/Added\s+([A-Z][a-z]+ \d{1,2}, \d{4})/)?.[1];
  const notes = clean(dd("Notes")?.text() || root.find(".dow4-notes, .dow4-description").first().text() || "");

  const slug = new URL(url).pathname.split("/").filter(Boolean).pop();

  return {
    slug,
    code,
    name,
    faction: faction?.slug ?? null,
    factionName: faction?.name ?? null,
    subfaction,
    lore,
    mode,
    colors,
    colorHex,
    styles,
    description: notes,
    images: imgs,
    upvotes,
    copies,
    createdAt: added ? new Date(`${added} UTC`).toISOString().slice(0, 10) : null,
    credit: {
      badge,
      creatorName: creator?.name ?? null,
      creatorSlug: creator?.slug ?? null,
      creatorAvatar: creator?.avatar ?? null,
      painterSlug: listedUnder?.slug ?? null,
      painterName: listedUnder?.name ?? null,
      painterAvatar: listedUnder?.avatar ?? null,
      sharedBySlug: sharer?.slug ?? null,
      sharedByName: sharer?.name ?? null,
    },
    sourceUrl: url,
  };
}

// ---------- 3. run ----------
async function main() {
  console.log("› Reading sitemap…");
  const urls = ONLY.length ? ONLY : (await schemeUrls()).slice(0, LIMIT);
  console.log(`› ${urls.length} scheme pages`);

  const results = [];
  const problems = [];
  let debugSaved = 0;
    let i = 0;
  async function worker() {
    while (i < urls.length) {
      const url = urls[i++];
      try {
        const html = await get(url);
        if (!html) continue;
        if (debugSaved < 3) {
          debugSaved++;
          await mkdir(".cache/debug-samples", { recursive: true });
          await writeFile(`.cache/debug-samples/${debugSaved}.html`, html);
        }
        if (DEBUG) {
          // compact markup of the credit block → lets us verify every credit layout from CI logs
          const $d = cheerio.load(html);
          const credit = ($d(".dow4-credit").first().html() || "").replace(/\s+/g, " ").slice(0, 900);
          console.log(`\nCREDIT ${url} :: ${credit}`);
        }
        const s = parseScheme(html, url);
        if (DEBUG && !s.images.length) {
          const $d = cheerio.load(html);
          const media = ($d(".dow4-media").first().html() || $d(".dow4-single").first().html() || "").replace(/\s+/g, " ").slice(0, 2500);
          console.log(`\nNOIMG ${url} :: len=${html.length} :: ${media}`);
        }
        const missing = ["code", "name", "faction", "createdAt"].filter((k) => !s[k]);
        if (!s.credit.painterSlug && !s.credit.creatorName) missing.push("credit");
        if (missing.length) problems.push({ url, missing });
        if (s.code && s.name) results.push(s);
      } catch (e) {
        problems.push({ url, error: e.message });
      }
      process.stdout.write(`\r  ${Math.min(i, urls.length)}/${urls.length}`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log("");

  // de-duplicate by code (keep the most copied)
  const byCode = new Map();
  for (const s of results) {
    const prev = byCode.get(s.code);
    if (!prev || s.copies > prev.copies) byCode.set(s.code, s);
  }
  const schemes = [...byCode.values()].sort((a, b) => b.copies - a.copies);

  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(
    OUT,
    JSON.stringify({ source: BASE, importedAt: new Date().toISOString(), count: schemes.length, schemes }, null, 1),
  );
  await writeFile(REPORT, JSON.stringify({ problems }, null, 2));

  console.log(`✔ Imported ${schemes.length} schemes → ${path.relative(process.cwd(), OUT)}`);
  if (problems.length) console.log(`⚠ ${problems.length} pages had gaps — see ${path.relative(process.cwd(), REPORT)}`);
  if (LIMIT !== Infinity) {
    for (const s of schemes)
      console.log(
        `ROW ${s.code} | ${s.badge ?? s.credit.badge} | creator=${s.credit.creatorName} (${s.credit.creatorSlug}) | shared=${s.credit.sharedByName} | ▲${s.upvotes} ⧉${s.copies} | ${s.images.length} img | ${s.faction}/${s.subfaction} | ${s.colors.join(",")}`,
      );
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("import-dow4painter.mjs")) {
  main().catch((e) => {
    console.error("✖", e.message);
    process.exit(1);
  });
}
