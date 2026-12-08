// 이미지 없는 제품의 Wikimedia Commons 후보 찾기 (사람이 썸네일을 보고 확정 → products-seed.json의 img)
// usage: node tools/find-product-images.js <outDir> [ids comma]
//  출력: <outDir>/cands.json {id:[path...]}, <outDir>/th/<id>#<i>.jpg (200px), <outDir>/list.txt
const fs = require("fs"), path = require("path");
const [, , out, only, mode] = process.argv; // mode "titles" = 검색만(썸네일 생략)
global.window = {}; require(path.join(__dirname, "..", "js", "data-products.js"));
const seed = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(__dirname, "products-seed.json"), "utf8")).products.map(p => [p.id, p]));
const UA = { "User-Agent": "AtelierStudyApp/1.0 (personal study app)" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BAD = /(logo|icon|portrait|signature|map\b|diagram|plan\b|grave|stamp|coin|poster|book|catalog|advert|bird \(|flycatcher|DPLA|LCCN|geograph|panoramio)/i;
fs.mkdirSync(path.join(out, "th"), { recursive: true });
async function api(params) {
  const u = "https://commons.wikimedia.org/w/api.php?format=json&formatversion=2&" + new URLSearchParams(params);
  for (let t = 0; t < 6; t++) {
    try { const r = await fetch(u, { headers: UA }); if (r.status === 429) { await sleep(5000 * (t + 1)); continue; } const j = await r.json(); await sleep(700); return j; } catch { await sleep(3000); }
  }
  return null;
}
(async () => {
  const ids = only ? new Set(only.split(",")) : null;
  const todo = window.PRODUCTS.filter(p => ids ? ids.has(p.id) : !p.img);
  const cands = {}, lines = [];
  for (const p of todo) {
    const sp = seed[p.id] || {};
    const sur = (p.d || "").split(/[,&]/)[0].trim().split(" ").pop();
    const qs = [...new Set([sp.q, `${p.n} ${sur}`.trim(), `${p.n} ${p.b.split(/[ (/]/)[0]}`].filter(Boolean))];
    const got = [];
    for (const q of qs) {
      const j = await api({ action: "query", generator: "search", gsrsearch: q, gsrnamespace: 6, gsrlimit: 8, prop: "imageinfo", iiprop: "url|size|mime", iiurlwidth: 200 });
      const ps = ((j && j.query && j.query.pages) || []).sort((a, b) => a.index - b.index);
      for (const x of ps) {
        const ii = x.imageinfo && x.imageinfo[0]; if (!ii || !/jpeg|png/.test(ii.mime) || ii.width < 800 || BAD.test(x.title)) continue;
        const pth = ii.url.split("?")[0].replace(/^.*\/wikipedia\/commons\//, "");
        if (!got.find(g => g.p === pth)) got.push({ p: pth, th: ii.thumburl });
      }
      if (got.length >= 4) break;
    }
    cands[p.id] = got.slice(0, 5).map(g => g.p);
    if (mode === "titles") { process.stdout.write("."); continue; }
    for (let i = 0; i < Math.min(4, got.length); i++) {
      const f = path.join(out, "th", `${p.id}#${i}.jpg`);
      if (!fs.existsSync(f)) {
        for (let t = 0; t < 6; t++) {
          const r = await fetch(got[i].th, { headers: UA }).catch(() => null);
          if (r && r.status === 429) { await sleep(6000 * (t + 1)); continue; }
          if (r && r.ok) fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
          break;
        }
        await sleep(900);
      }
      if (fs.existsSync(f)) lines.push(`${p.id}#${i}|${f}`);
    }
    process.stdout.write(p.id + ":" + got.length + " ");
  }
  fs.writeFileSync(path.join(out, "cands.json"), JSON.stringify(cands, null, 0));
  fs.writeFileSync(path.join(out, "list.txt"), lines.join("\n"));
  console.log("\nproducts", todo.length, "thumbs", lines.length);
})();
