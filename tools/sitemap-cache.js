// 브랜드 사이트맵 수집기: 제품 URL을 추측하지 않고 공식 sitemap에서 찾기 위함
// usage: node tools/sitemap-cache.js <cacheDir> domain1 domain2 ...
// 결과: <cacheDir>/<domain>.txt (URL 한 줄씩)
const fs = require("fs"), path = require("path");
const [, , dir, ...domains] = process.argv;
const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "Accept-Language": "en,de;q=0.8" };
const zlib = require("zlib");
async function get(u) {
  try {
    const r = await fetch(u, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(25000) });
    if (!r.ok) return null;
    let buf = Buffer.from(await r.arrayBuffer());
    if (u.endsWith(".gz") || (buf[0] === 0x1f && buf[1] === 0x8b)) { try { buf = zlib.gunzipSync(buf); } catch {} }
    return buf.toString("utf8");
  } catch { return null; }
}
const locs = x => [...x.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/g)].map(m => m[1].replace(/&amp;/g, "&"));
const PREF = /(product|produkt|prod|item|shop|catalog|collection|en|int|de|global|page|post)/i;
const BADLOC = /\/(fr|it|es|nl|ja|jp|zh|cn|ru|pl|sv|da|no|fi|pt|tr|cs|hu|ko|kr|ar|he)[-_/.]|[-_](fr|it|es|nl|ja|zh|ru|pl|sv|da|pt|cs|hu)\.xml|image|video|blog|news|press/i;
(async () => {
  for (const d of domains) {
    const out = path.join(dir, d + ".txt");
    if (fs.existsSync(out)) { console.log(d, "cached", fs.readFileSync(out, "utf8").split("\n").length); continue; }
    let seeds = [];
    const rb = await get(`https://${d}/robots.txt`);
    if (rb) seeds = [...rb.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map(m => m[1]);
    if (!seeds.length) seeds = [`https://${d}/sitemap.xml`, `https://${d}/sitemap_index.xml`];
    const urls = new Set(), seen = new Set(); let queue = [...seeds], fetched = 0;
    while (queue.length && fetched < 60) {
      const sm = queue.shift(); if (seen.has(sm)) continue; seen.add(sm);
      const x = await get(sm); fetched++; if (!x) continue;
      const L = locs(x);
      if (/<sitemapindex/i.test(x)) {
        let kids = L.filter(u => !BADLOC.test(u));
        kids.sort((a, b) => PREF.test(b) - PREF.test(a));
        queue.push(...kids.slice(0, 40));
      } else L.forEach(u => urls.add(u));
    }
    fs.writeFileSync(out, [...urls].join("\n"));
    console.log(d, "sitemaps", fetched, "urls", urls.size);
  }
})();
