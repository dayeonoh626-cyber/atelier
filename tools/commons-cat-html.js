// Commons 카테고리 HTML 페이지에서 파일(경로·크기)과 하위 카테고리를 읽는다 (API 레이트리밋 회피용, 1 req/s)
// usage: node tools/commons-cat-html.js out.json "Cat A|Cat B" ...   → out.json 에 누적 {cat:{subs:[],files:[[path,w,h]]}}
const fs = require("fs");
const [, , OUT, ...args] = process.argv;
const res = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};
const UA = { "User-Agent": "AtelierStudyApp/1.0 (personal study app)" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dec = s => s.replace(/&amp;/g, "&").replace(/&#039;/g, "'").replace(/&quot;/g, '"');
async function page(cat) {
  const url = "https://commons.wikimedia.org/wiki/Category:" + encodeURIComponent(cat.replace(/ /g, "_"));
  for (let t = 0; t < 6; t++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (r.status === 404) return null;
      if (r.status === 429 || r.status >= 500) { await sleep(((+r.headers.get("retry-after") || 10) + 1) * 1000); continue; }
      return await r.text();
    } catch (e) { await sleep(3000); }
  }
  return null;
}
(async () => {
  for (const arg of args) for (const cat of arg.split("|").map(s => s.trim()).filter(Boolean)) {
    if (res[cat]) continue;
    const h = await page(cat); await sleep(1000);
    if (!h || /noarticletext|There is currently no text in this page/.test(h) && !/gallerybox/.test(h)) { res[cat] = { missing: true, subs: [], files: [] }; console.log("missing:", cat); continue; }
    const subBlock = (h.split('id="mw-subcategories"')[1] || "").split('id="mw-pages"')[0].split('id="mw-category-media"')[0].split('id="catlinks"')[0];
    const subs = [...subBlock.matchAll(/href="\/wiki\/Category:[^"]+" title="Category:([^"]+)"/g)].map(m => dec(m[1]));
    const files = [];
    for (const box of h.split('class="gallerybox"').slice(1)) {
      const m = box.match(/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/thumb\/([0-9a-f]\/[0-9a-f]{2}\/[^\/"?]+)\//);
      const w = box.match(/data-file-width="(\d+)"/), hh = box.match(/data-file-height="(\d+)"/);
      if (!m || !/\.(jpe?g|png|webp)$/i.test(m[1])) continue;
      files.push([m[1], w ? +w[1] : 0, hh ? +hh[1] : 0]);
    }
    res[cat] = { subs: [...new Set(subs)], files };
    fs.writeFileSync(OUT, JSON.stringify(res));
  }
  fs.writeFileSync(OUT, JSON.stringify(res));
})();
