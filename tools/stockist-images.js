// 판매처(Connox) 제품 페이지의 대표 사진(og:image 또는 JSON-LD image)을 products-stockists.json에 기록
// usage: node tools/stockist-images.js [all]   — 기본: 아직 사진이 없는 제품만, 3초 간격(요청 제한 대비)
const fs = require("fs"), path = require("path");
const F = path.join(__dirname, "products-stockists.json");
const S = JSON.parse(fs.readFileSync(F, "utf8"));
const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36", "Accept-Language": "de" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let n = 0;
  for (const [id, e] of Object.entries(S)) {
    if (!e.de || e.img || e.noimg) continue;
    let x = null;
    for (let t = 0; t < 4; t++) {
      const r = await fetch(e.de, { headers: UA }).catch(() => null);
      if (r && r.status === 429) { await sleep(20000 * (t + 1)); continue; }
      if (r && r.ok) x = await r.text();
      break;
    }
    if (x) {
      const m = x.match(/<meta[^>]+property=["']og:image["'][^>]*content=["']([^"']+)/i) || x.match(/<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:image/i) || x.match(/"image"\s*:\s*\[?\s*"(https:[^"]+)"/);
      if (m) { e.img = m[1].replace(/&amp;/g, "&"); n++; } else e.noimg = 1;
      fs.writeFileSync(F, JSON.stringify(S).replace(/\},"/g, "},\n\""));
    }
    process.stdout.write(e.img ? "+" : "-");
    await sleep(3000);
  }
  console.log("\nimages", n);
})();
