// Find candidate "in situ" photos (the product inside a real interior) on Wikimedia Commons.
// usage: node tools/find-insitu.js > out.json   — candidates are reviewed by eye before going into js/data-insitu.js
const fs = require("fs"), path = require("path");
global.window = global;
require(path.join(__dirname, "../js/data-products.js"));
const UA = "AtelierStudyApp/1.0 (personal design-study app; contact via GitHub dayeonoh626-cyber/atelier)";
const API = "https://commons.wikimedia.org/w/api.php";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BAD = /logo|diagram|drawing|patent|sketch|catalog|catalogue|advert|poster|stamp|map|plan|chart|\.svg$|\.pdf$|\.tif/i;

async function search(q) {
  const u = `${API}?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=${encodeURIComponent(q)}&prop=imageinfo&iiprop=url|size&iiurlwidth=330`;
  for (let t = 0; t < 4; t++) {
    const r = await fetch(u, { headers: { "User-Agent": UA } }).catch(() => null);
    if (r?.status === 429) { await sleep(8000 * (t + 1)); continue; }
    if (!r?.ok) return [];
    const j = await r.json();
    return Object.values(j.query?.pages || {}).map(p => ({ t: p.title.replace(/^File:/, ""), th: p.imageinfo?.[0]?.thumburl, w: p.imageinfo?.[0]?.width, url: p.imageinfo?.[0]?.url }));
  }
  return [];
}

(async () => {
  const out = {};
  const only = process.argv[2] ? new Set(process.argv[2].split(",")) : null;
  for (const p of PRODUCTS) {
    if (only && !only.has(p.id)) continue;
    const name = p.n.replace(/\(.*?\)/g, "").trim(), sur = (p.d || "").split(/[ ,&]/).filter(Boolean).pop() || "";
    const qs = [`"${name}" interior`, `"${name}" ${sur} room`, `"${name}" living OR dining OR bedroom OR kitchen OR bathroom`];
    const seen = new Set(), c = [];
    for (const q of qs) {
      for (const x of await search(q)) if (x.th && !seen.has(x.t) && !BAD.test(x.t) && x.w >= 800) { seen.add(x.t); c.push(x); }
      await sleep(700);
    }
    if (c.length) out[p.id] = c.slice(0, 8);
    process.stderr.write(`${p.id} ${c.length}\n`);
  }
  process.stdout.write(JSON.stringify(out));
})();
