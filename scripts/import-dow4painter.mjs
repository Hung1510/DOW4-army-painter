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

export function parseScheme(html, url) {
  const $ = cheerio.load(html);
  const meta = (p) => $(`meta[property="${p}"], meta[name="${p}"]`).attr("content") || "";

  // Drop parts of the page that would pollute the parse
  $("script, style, noscript, header, footer, nav, form").remove();
  $("#comments, .comments-area, .comment-list, .comment, [id^='comment-']").remove();
  $("h2, h3").each((_, h) => {
    if (/^More\b.*\bschemes$/i.test(clean($(h).text()))) {
      const section = $(h).closest("section, aside, div");
      (section.length ? section : $(h).nextAll().addBack()).remove();
    }
  });
  const root = $("main").length ? $("main") : $("body");
  const text = clean(root.text());

  const name = clean($("h1").first().text()) || meta("og:title").split("–")[0].trim();
  const desc = meta("description") || meta("og:description");

  // Code: data attribute → meta description → any 6-char token next to a copy button
  let code =
    root.find("[data-code]").first().attr("data-code") ||
    desc.match(/code\s+([A-Za-z0-9_-]{6})\b/i)?.[1] ||
    "";
  if (!code) {
    root.find("button, a").each((_, b) => {
      if (code || !/copy/i.test($(b).text())) return;
      const near = clean($(b).parent().text()).match(/(?:^|\s)([A-Za-z0-9_-]{6})(?=\s|$)/);
      if (near) code = near[1];
    });
  }

  // Faction + sub-faction from taxonomy links
  let faction = null;
  let subfaction = null;
  root.find("a[href*='/faction/']").each((_, a) => {
    const m = $(a).attr("href").match(/\/faction\/([^/?#]+)\/?(?:([^/?#]+)\/?)?$/);
    if (!m) return;
    if (m[2] && !subfaction) subfaction = clean($(a).text());
    else if (!m[2] && !faction) faction = { slug: m[1], name: clean($(a).text()) };
  });

  const tax = (param) => [
    ...new Set(
      root
        .find(`a[href*='${param}=']`)
        .map((_, a) => clean($(a).text()))
        .get()
        .filter(Boolean),
    ),
  ];
  const colors = tax("colors").length ? tax("colors") : tax("color");
  const styles = tax("style");
  const originHref = root.find("a[href*='origin=']").first().attr("href") || "";
  const lore = /origin=canon/.test(originHref) || /\bCanon\b/.test(text) ? "canon" : "custom";
  const mode = /Advanced/i.test(text) && /Per unit/i.test(text) ? "advanced" : "basic";

  // Credits — mirror the original site exactly
  const badge = /Bounty winner/i.test(text)
    ? "bounty"
    : /Shared find/i.test(text)
      ? "shared"
      : /★\s*Creator|\bCreator\b/.test(text)
        ? "creator"
        : null;

  const creatorBlock = labelBlock($, root, "Original creator");
  const sharedBlock = labelBlock($, root, "Shared by");
  const madeByMeta = desc.match(/made by ([^.]+?)\./i)?.[1]?.trim();

  const creatorName =
    (creatorBlock && labelText($, root, "Original creator")) || madeByMeta || null;
  const creatorSlug = slugFromPainterHref(creatorBlock?.find("a[href*='/painter/']").attr("href"));
  const sharedA = sharedBlock?.find("a[href*='/painter/']").first();
  let sharedBy = sharedA?.length
    ? { slug: slugFromPainterHref(sharedA.attr("href")), name: clean(sharedA.text()) }
    : null;

  // Creator-badge schemes credit the painter profile directly ("made by X")
  let painter = sharedBy || (creatorSlug ? { slug: creatorSlug, name: creatorName } : null);
  if (!painter) {
    const a = root.find("a[href*='/painter/']").first();
    if (a.length) painter = { slug: slugFromPainterHref(a.attr("href")), name: clean(a.text()) };
  }
  if (sharedBy && badge !== "shared" && sharedBy.slug === creatorSlug) sharedBy = null;

  // Screenshots: full-size uploads (gallery links), falling back to og:image
  const imgs = new Set();
  root.find("a[href*='/wp-content/uploads/']").each((_, a) => {
    const h = $(a).attr("href");
    if (/\.(webp|png|jpe?g|avif)$/i.test(h)) imgs.add(new URL(h, BASE).href);
  });
  if (!imgs.size) {
    root.find("img[src*='/wp-content/uploads/']").each((_, i) => {
      imgs.add(new URL($(i).attr("src").replace(/-\d+x\d+(\.\w+)$/, "$1"), BASE).href);
    });
  }
  const og = meta("og:image");
  const images = og ? [og, ...[...imgs].filter((x) => x !== og)] : [...imgs];

  const upvotes = toNum(text.match(/▲\s*([\d,]+)\s*upvotes?/i)?.[1]);
  const copies = toNum(text.match(/(?:^|[\s·|])([\d,]+)\s+cop(?:ies|y)\b(?!\s+code)/)?.[1]);
  const added = text.match(/Added\s+([A-Z][a-z]+ \d{1,2}, \d{4})/)?.[1];
  const notes = labelText($, root, "Notes") || "";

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
    styles,
    description: notes || "",
    images,
    upvotes,
    copies,
    createdAt: added ? new Date(`${added} UTC`).toISOString().slice(0, 10) : null,
    credit: {
      badge,
      creatorName,
      creatorSlug,
      painterSlug: painter?.slug ?? null,
      painterName: painter?.name ?? null,
      sharedBySlug: sharedBy?.slug ?? null,
      sharedByName: sharedBy?.name ?? null,
    },
    sourceUrl: url,
  };
}

// ---------- 3. run ----------
async function main() {
  console.log("› Reading sitemap…");
  const urls = (await schemeUrls()).slice(0, LIMIT);
  console.log(`› ${urls.length} scheme pages`);

  const results = [];
  const problems = [];
  let debugSaved = 0;
  let debugPrinted = 0;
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
        if (DEBUG && debugPrinted < 2) {
          debugPrinted++;
          // print the scheme's main markup (scripts/styles stripped) so the parser can be checked in CI logs
          const $d = cheerio.load(html);
          $d("script, style, noscript, svg, header, footer, nav, link, meta").remove();
          const main = ($d("main").html() || $d("body").html() || "").replace(/\s+/g, " ").replace(/ (srcset|sizes|decoding|loading|width|height)="[^"]*"/g, "");
          console.log(`\n===== DEBUG ${url} =====\n${main.slice(0, 14000)}\n===== END DEBUG =====`);
        }
        const s = parseScheme(html, url);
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
  if (LIMIT !== Infinity) console.dir(schemes.slice(0, 3), { depth: 4 });
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("import-dow4painter.mjs")) {
  main().catch((e) => {
    console.error("✖", e.message);
    process.exit(1);
  });
}
