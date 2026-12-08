// 디자이너 작품 이미지: tools/designers-works.json 의 Commons 카테고리(작품별) → 파일 경로 해석
// usage: node tools/fetch-designer-works.js   → tools/designers-works-resolved.json
// designers-works.json = { id: [ ["Commons 카테고리 또는 File:이름", "작품명 (연도) — 한 줄", 개수], ... ] }
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "designers-works.json"), OUT = path.join(__dirname, "designers-works-resolved.json");
const seed = JSON.parse(fs.readFileSync(SRC, "utf8"));
const res = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};
const UA = { "User-Agent": "AtelierStudyApp/1.0 (personal study app)" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let last = 0;
async function api(params) {
  const url = "https://commons.wikimedia.org/w/api.php?format=json&formatversion=2&" + new URLSearchParams(params);
  for (let t = 0; t < 25; t++) {
    const w = last + 600 - Date.now(); if (w > 0) await sleep(w); last = Date.now();
    try {
      const r = await fetch(url, { headers: UA });
      if (r.status === 429 || r.status >= 500) { await sleep(((+r.headers.get("retry-after") || 20) + 2) * 1000); continue; }
      return await r.json();
    } catch (e) { await sleep(3000 * (t + 1)); }
  }
  return null;
}
const PATH = /upload\.wikimedia\.org\/wikipedia\/commons\/(.+)$/;
// 작품이 아닌 파일(초상·묘·명판·서명·도면·지도 등) 제외
const BAD = /(portrait|porträt|retrato|ritratto|bildnis|self-portrait|grave|grab|tomb(?!a brion)|friedhof|plaque|gedenktafel|signature|unterschrift|stamp|briefmarke|coin|logo|\bmap\b|karte|grundriss|floor ?plan|lageplan|diagram|flag|wappen|icon|qr|postcard|banknote|book cover|nude|nudo|polaroid|headshot|lecture|press conference)/i;
const ok = p => {
  const ii = p.imageinfo && p.imageinfo[0]; if (!ii) return null;
  if (!/image\/(jpeg|png|webp)/.test(ii.mime || "")) return null;
  if (ii.width < 800 || ii.height < 400 || BAD.test(p.title)) return null;
  const m = (ii.url || "").split("?")[0].match(PATH); return m ? m[1] : null;
};
const spread = (a, n) => a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.floor(i * a.length / n)]);
(async () => {
  const only = process.argv.slice(2);
  for (const [id, rows] of Object.entries(seed)) {
    if (only.length ? !only.includes(id) : res[id]) continue;
    const out = [], seen = new Set();
    for (const [src, cap, n = 2] of rows) {
      let paths = [];
      if (/^File:/.test(src)) {
        const j = await api({ action: "query", titles: src, prop: "imageinfo", iiprop: "url|size|mime" });
        paths = ((j && j.query && j.query.pages) || []).map(ok).filter(Boolean);
      } else {
        const j = await api({ action: "query", generator: "categorymembers", gcmtitle: "Category:" + src, gcmtype: "file", gcmlimit: 200, prop: "imageinfo", iiprop: "url|size|mime" });
        const ps = ((j && j.query && j.query.pages) || []).sort((a, b) => a.title.localeCompare(b.title));
        paths = spread(ps.map(ok).filter(Boolean), n);
        if (!paths.length) console.log("  empty:", id, src);
      }
      for (const p of paths) if (!seen.has(p)) { seen.add(p); out.push([p, cap]); }
    }
    res[id] = out.slice(0, 20);
    fs.writeFileSync(OUT, JSON.stringify(res, null, 0));
    console.log(id, res[id].length);
  }
})();
