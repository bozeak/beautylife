#!/usr/bin/env node
// Sanity checks for a generated site (`npm run generate` → .output/public).
// Run in CI and before every deploy; exits 1 if anything is wrong.
//
//   node scripts/verify-build.mjs [dir]
//
// Env:
//   BASE_URL    expected site URL (default https://beautylife.md)
//   DEPLOY_ENV  "production" (default) or "staging"; staging must block crawlers
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const dir = process.argv[2] || ".output/public";
const base = (process.env.BASE_URL || "https://beautylife.md").replace(/\/$/, "");
const env = process.env.DEPLOY_ENV || "production";

const errors = [];
const fail = (msg) => errors.push(msg);
const read = (p) => readFileSync(join(dir, p), "utf8");

if (!existsSync(dir)) {
  console.error(`Build directory not found: ${dir}`);
  process.exit(1);
}

// ── 1. Files that must exist ────────────────────────────────────────────────
const required = [
  "index.html", "ru/index.html", "en/index.html",
  "contacts/index.html", "ru/contacts/index.html", "en/contacts/index.html",
  "preturi/index.html", "ru/ceny/index.html", "en/prices/index.html",
  "404.html", "robots.txt", "llms.txt", "sitemap_index.xml",
  "__sitemap__/ro-MD.xml", "__sitemap__/ru-RU.xml", "__sitemap__/en-US.xml",
  "favicon.ico", "og-image.jpg", "logo.svg",
];
for (const f of required) {
  if (!existsSync(join(dir, f)) || statSync(join(dir, f)).size === 0) {
    fail(`missing or empty: ${f}`);
  }
}

// ── 2. Collect HTML pages ───────────────────────────────────────────────────
const walk = (d) =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = join(d, e.name);
    if (e.isDirectory()) return e.name === "_nuxt" || e.name === "_ipx" ? [] : walk(p);
    return [p];
  });
const files = walk(dir).map((p) => relative(dir, p).split(sep).join("/"));
const htmlFiles = files.filter((f) => f.endsWith(".html"));
// 200.html / 404.html are empty app shells; sitemap.xml/index.html is a redirect stub.
const isShell = (f) => f === "200.html" || f === "404.html" || /(^|\/)sitemap\.xml\//.test(f);
const pages = htmlFiles.filter((f) => !isShell(f));

if (pages.length < 24) fail(`expected at least 24 pages, found ${pages.length}`);

const fileExists = (urlPath) => {
  let p;
  try {
    p = decodeURIComponent(urlPath);
  } catch {
    return false;
  }
  p = p.replace(/^\/+/, "");
  const candidates = p === "" || p.endsWith("/") ? [`${p}index.html`] : [p, `${p}/index.html`];
  return candidates.some((c) => existsSync(join(dir, c)) && statSync(join(dir, c)).isFile());
};

// ── 3. Per-page checks ──────────────────────────────────────────────────────
for (const f of pages) {
  const html = read(f);

  if (/undefined\//.test(html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, (m) => (m.includes("__NUXT") ? "" : m)))) {
    fail(`${f}: contains "undefined/" (broken URL)`);
  }
  if (/localhost|127\.0\.0\.1/.test(html)) fail(`${f}: references localhost`);

  // JSON-LD must parse
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(m[1]);
    } catch (e) {
      fail(`${f}: invalid JSON-LD (${e.message})`);
    }
  }

  // exactly one <title> + <h1>, one canonical on our own host
  if (!/<title>[^<]{5,}<\/title>/.test(html)) fail(`${f}: missing <title>`);
  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (h1s !== 1) fail(`${f}: expected 1 <h1>, found ${h1s}`);
  const canon = [...html.matchAll(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
  if (canon.length !== 1) fail(`${f}: expected 1 canonical, found ${canon.length}`);
  else if (!canon[0].startsWith(base)) fail(`${f}: canonical ${canon[0]} is not on ${base}`);
  for (const m of html.matchAll(/hreflang="[^"]+"[^>]*>|<link[^>]*hreflang[^>]*>/g)) {
    const href = m[0].match(/href="([^"]+)"/)?.[1];
    if (href && !href.startsWith(base)) fail(`${f}: hreflang ${href} is not on ${base}`);
  }

  // internal links must resolve to a generated file
  for (const m of html.matchAll(/\shref="([^"]+)"/g)) {
    const href = m[1];
    if (/^(#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) continue; // anchors, mailto:, https:, …
    if (!href.startsWith("/")) continue;
    const path = href.split("#")[0].split("?")[0];
    if (path && !fileExists(path)) fail(`${f}: broken internal link ${href}`);
  }
}

// ── 4. Sitemaps, llms.txt, robots.txt ───────────────────────────────────────
for (const f of files.filter((x) => x.startsWith("__sitemap__/") && x.endsWith(".xml"))) {
  const locs = [...read(f).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (locs.length < 9) fail(`${f}: expected at least 9 URLs, found ${locs.length}`);
  for (const loc of locs) if (!loc.startsWith(base)) fail(`${f}: ${loc} is not on ${base}`);
}
if (existsSync(join(dir, "llms.txt"))) {
  const llms = read("llms.txt");
  if (!llms.startsWith("# ")) fail("llms.txt: must start with a '# ' title");
  if (!llms.includes(base)) fail(`llms.txt: does not reference ${base}`);
}
if (existsSync(join(dir, "robots.txt"))) {
  const robots = read("robots.txt");
  const blocksAll = /^\s*Disallow:\s*\/\s*$/m.test(robots);
  if (env === "staging" && !blocksAll) fail("robots.txt: staging must contain 'Disallow: /'");
  if (env !== "staging") {
    if (blocksAll) fail("robots.txt: production must not block crawlers");
    if (!robots.includes(`${base}/sitemap_index.xml`)) {
      fail(`robots.txt: must point at ${base}/sitemap_index.xml`);
    }
  }
}

// ── 5. version.json (written by the deploy workflow) ────────────────────────
if (existsSync(join(dir, "version.json"))) {
  try {
    const v = JSON.parse(read("version.json"));
    for (const k of ["sha", "env", "builtAt"]) if (!v[k]) fail(`version.json: missing "${k}"`);
    if (v.env !== env) fail(`version.json: env "${v.env}" does not match DEPLOY_ENV "${env}"`);
  } catch (e) {
    fail(`version.json: invalid JSON (${e.message})`);
  }
}

// ── Result ──────────────────────────────────────────────────────────────────
if (errors.length) {
  console.error(`\n✖ ${errors.length} problem(s) in ${dir} (${env}, ${base}):\n`);
  for (const e of errors.slice(0, 60)) console.error(`  - ${e}`);
  if (errors.length > 60) console.error(`  … and ${errors.length - 60} more`);
  process.exit(1);
}
console.log(`✔ ${pages.length} pages, ${files.length} files verified (${env}, ${base})`);
