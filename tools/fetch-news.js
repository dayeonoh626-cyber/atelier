// Fetch design/architecture/art/building RSS + Atom feeds into data/news.json.
// Node 22+, no dependencies. usage: node tools/fetch-news.js
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const SOURCES = JSON.parse(fs.readFileSync(path.join(__dirname, "news-sources.json"), "utf8"));
const OUT = path.join(ROOT, "data", "news.json");
const UA = "AtelierStudyApp/1.0 (personal study app)";
const PER_SOURCE = 15;
const MAX_AGE = 30 * 86400;
const OG_CONCURRENCY = 4;
const OG_MAX = 200;

async function get(url, ms = 15000, accept = "*/*") {
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: accept }, redirect: "follow", signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.text();
}

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };
function decode(s) {
  return (s || "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") { const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) ? String.fromCodePoint(n) : m; }
    return ENT[e.toLowerCase()] ?? m;
  });
}
const uncdata = s => (s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
// Raw inner text of the first <tag>…</tag> (tag may contain a namespace prefix).
function tag(xml, name) {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return m ? uncdata(m[1]).trim() : "";
}
const attr = (el, a) => { const m = el.match(new RegExp(`\\s${a}\\s*=\\s*["']([^"']*)["']`, "i")); return m ? decode(m[1]) : ""; };
function clean(html, limit = 240) {
  let s = decode(decode(html).replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "));
  s = s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  s = s.replace(/\s*(The post .* appeared first on .*|Continue reading.*|Read more.*)$/i, "").trim();
  if (s.length > limit) { s = s.slice(0, limit - 1); s = s.slice(0, Math.max(s.lastIndexOf(" "), limit * 0.6)).replace(/[,.;:\s]+$/, "") + "…"; }
  return s;
}
function findImage(x) {
  let best = "", bw = -1;
  for (const m of x.matchAll(/<media:(?:content|thumbnail)\b[^>]*>/gi)) {
    const u = attr(m[0], "url"), medium = attr(m[0], "medium"), type = attr(m[0], "type");
    if (!u || (medium && medium !== "image") || (type && !type.startsWith("image"))) continue;
    const w = parseInt(attr(m[0], "width")) || 0;
    if (w > bw) { best = u; bw = w; }
  }
  if (best) return best;
  for (const m of x.matchAll(/<enclosure\b[^>]*>/gi)) if (/^image/i.test(attr(m[0], "type")) || /\.(jpe?g|png|webp)(\?|$)/i.test(attr(m[0], "url"))) return attr(m[0], "url");
  for (const m of x.matchAll(/<link\b[^>]*rel=["']enclosure["'][^>]*>/gi)) if (/^image/i.test(attr(m[0], "type"))) return attr(m[0], "href");
  for (const t of ["content:encoded", "description", "content", "summary"]) {
    const raw = decode(tag(x, t));
    const m = raw.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (m && !/feedburner|pixel|gravatar|\.gif(\?|$)/i.test(m[1])) return decode(m[1]);
  }
  return "";
}
function parseDate(s) { const t = Date.parse((s || "").trim()); return Number.isFinite(t) ? Math.floor(t / 1000) : 0; }

function parseFeed(xml, src) {
  const items = [];
  const blocks = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi), ...xml.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)].map(m => m[0]);
  for (const x of blocks) {
    const t = clean(tag(x, "title"), 300);
    let link = decode(tag(x, "link"));
    if (!/^https?:/.test(link)) {
      const alt = [...x.matchAll(/<link\b[^>]*>/gi)].map(m => m[0]).find(l => !/rel=["'](?!alternate)/i.test(l)) || "";
      link = attr(alt, "href");
    }
    link = link.replace(/[?&#]utm_[^#]*$/, "");
    if (!t || !/^https?:/.test(link)) continue;
    const ts = parseDate(tag(x, "pubDate") || tag(x, "published") || tag(x, "updated") || tag(x, "dc:date"));
    const d = clean(tag(x, "description") || tag(x, "summary") || tag(x, "content:encoded") || tag(x, "content"));
    let img = findImage(x);
    if (img.startsWith("//")) img = "https:" + img;
    items.push({ id: crypto.createHash("sha1").update(link).digest("hex").slice(0, 12), t, link, img, d: d === t ? "" : d, src: src.name, topic: src.topic, lang: src.lang, ts });
  }
  return items;
}

async function ogImage(url) {
  try {
    const h = (await get(url, 10000, "text/html")).slice(0, 300000);
    for (const re of [/<meta[^>]+property=["']og:image(?::url)?["'][^>]+content=["']([^"']+)/i, /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::url)?["']/i, /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)/i]) {
      const m = h.match(re); if (m) { const u = decode(m[1]); return u.startsWith("//") ? "https:" + u : u; }
    }
  } catch {}
  return "";
}
async function pool(list, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const k = i++; await fn(list[k]); } })); }

(async () => {
  const now = Math.floor(Date.now() / 1000);
  const all = [], failed = [];
  await pool(SOURCES, 6, async src => {
    try {
      const items = parseFeed(await get(src.url, 20000, "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"), src)
        .filter(a => a.ts && now - a.ts <= MAX_AGE && a.ts <= now + 86400)
        .sort((a, b) => b.ts - a.ts).slice(0, PER_SOURCE);
      if (!items.length) throw new Error("no recent items");
      all.push(...items);
    } catch (e) { failed.push(`${src.id} (${e.message})`); }
  });
  const missing = all.filter(a => !a.img).slice(0, OG_MAX);
  await pool(missing, OG_CONCURRENCY, async a => { a.img = await ogImage(a.link); });
  const seen = new Set();
  const items = all.filter(a => a.img && /^https?:/.test(a.img) && !seen.has(a.id) && seen.add(a.id)).sort((a, b) => b.ts - a.ts);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ updated: now, items }));
  const by = {}; for (const a of items) by[a.topic] = (by[a.topic] || 0) + 1;
  console.log(`news: ${items.length} items`, JSON.stringify(by), `(og lookups ${missing.length})`);
  if (failed.length) console.log("failed:", failed.join(", "));
})();
