// 제품별 실제 판매처(KR·DE·AT) 찾기 + 판매처 제품 사진(og:image) 확보
// usage: node tools/match-stockists.js <cacheDir>
//  입력: js/data-products.js, tools/products-seed.json(k), <cacheDir>/sm/*.txt (tools/sitemap-cache.js로 수집한
//        www.connox.de / www.connox.at / www.innometsa.com / www.hpix.co.kr 사이트맵)
//  판정: 판매처 제품 페이지가 HTTP 200 이고, 페이지 제목에 제품명 토큰 + (KR은 본문에 브랜드명)이 있어야 채택
//  출력: tools/products-stockists.json {id:{de,at,kr,img}}  → build-products.js가 병합
const fs = require("fs"), path = require("path");
const CACHE = process.argv[2];
global.window = {}; require(path.join(__dirname, "..", "js", "data-products.js"));
const seed = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(__dirname, "products-seed.json"), "utf8")).products.map(p => [p.id, p]));
const sm = d => { const f = path.join(CACHE, "sm", d + ".txt"); return fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n").filter(Boolean) : []; };
const CX = sm("www.connox.de").filter(u => u.includes("/products/"));
const KR = [...sm("www.innometsa.com"), ...sm("www.hpix.co.kr")].filter(u => u.includes("/product/"));
const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36", "Accept-Language": "de,en;q=0.8" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SLUG = { "Carl Hansen & Søn": "carl-hansen", "&Tradition": "tradition", "Vitra/Akari": "vitra", "Hansgrohe / Axor": "axor", "Louis Poulsen": "louis-poulsen", "Fritz Hansen": "fritz-hansen", "Ingo Maurer": "ingo-maurer", "String Furniture": "string", "Lyngby Porcelæn": "lyngby", "Kähler": "kahler", "Royal Copenhagen": "royal-copenhagen", "DCW éditions": "dcw", "Jan Kath": "jan-kath", "Santa & Cole": "santa-cole", "Michael Anastassiades": "michael-anastassiades" };
const slugOf = b => SLUG[b] || b.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const KRB = { "Louis Poulsen": "louis ?poulsen|루이스 ?폴센", "&Tradition": "tradition|앤트레디션", "Carl Hansen & Søn": "carl ?hansen|칼한센", "Fritz Hansen": "fritz ?hansen|프리츠 ?한센", "Vitra/Akari": "vitra|비트라" };
const out = fs.existsSync(path.join(__dirname, "products-stockists.json")) ? JSON.parse(fs.readFileSync(path.join(__dirname, "products-stockists.json"), "utf8")) : {};
async function get(u) {
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(u, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(25000) });
      if (r.status === 429) { await sleep(8000 * (t + 1)); if (t === 2) return { s: 429 }; continue; }
      if (!r.ok) return { s: r.status };
      const x = await r.text();
      const meta = n => { const m = x.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*>`, "i")); if (!m) return ""; const c = m[0].match(/content=["']([^"']*)["']/i); return c ? c[1].replace(/&amp;/g, "&") : ""; };
      return { s: 200, f: r.url, t: ((x.match(/<title[^>]*>([^<]*)/i) || [])[1] || "").trim(), og: meta("og:image"), body: x.slice(0, 300000) };
    } catch { await sleep(1500); }
  }
  return { s: 0 };
}
const low = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").normalize("NFC");
(async () => {
  let nDe = 0, nKr = 0;
  for (const p of Object.values(seed)) {
    if (out[p.id] && out[p.id].done) { continue; }
    if (out[p.id] && !out[p.id].done) delete out[p.id];
    const sd = seed[p.id] || {}; const o = { done: 1 };
    const k = new RegExp(sd.ck || sd.k || p.n.toLowerCase().split(" ")[0], "i");
    const nameTok = low(p.n).replace(/['’]/g, "").split(/[^a-z0-9]+/).filter(w => w.length > 1 && !/^(the|chair|table|lamp)$/.test(w));
    const titleOk = t => { const tl = low(t).replace(/['’]/g, ""); return nameTok.slice(0, 2).every(w => tl.includes(w)) || (sd.k && new RegExp(sd.k, "i").test(tl.replace(/[^a-z0-9]+/g, "-"))); };
    // DE · AT (Connox)
    const bs = slugOf(p.b);
    const c = CX.filter(u => { const s = u.split("/products/")[1] || ""; return s.startsWith(bs + "-") && k.test(s.slice(bs.length)); }).sort((a, b) => a.length - b.length).slice(0, 3);
    for (const u of c) {
      const r = await get(u); await sleep(1500); if (r.s === 429) o.done = 0;
      if (r.s === 200 && titleOk(r.t)) {
        o.de = r.f || u;
        const ua = o.de.replace("www.connox.de", "www.connox.at"); const ra = await get(ua); if (ra.s === 200) o.at = ra.f || ua;
        if (r.og && /^https:/.test(r.og)) o.img = r.og;
        nDe++; break;
      }
    }
    // KR (이노메싸 · 에이치픽스) — 제품 페이지 본문에 브랜드명이 있어야 채택
    const kb = new RegExp(KRB[p.b] || low(p.b).split(/[ /(]/)[0].replace(/[^a-z0-9]/g, ".?"), "i");
    const kc = KR.filter(u => { let s; try { s = decodeURIComponent(u.split("/product/")[1] || ""); } catch { s = u; } return k.test(low(s)); }).sort((a, b) => a.length - b.length).slice(0, 3);
    for (const u of kc) {
      const r = await get(u); await sleep(300);
      if (r.s === 200 && (titleOk(r.t) || k.test(low(r.t))) && kb.test(low(r.body))) { o.kr = r.f || u; nKr++; break; }
    }
    out[p.id] = o;
    fs.writeFileSync(path.join(__dirname, "products-stockists.json"), JSON.stringify(out).replace(/\},"/g, "},\n\""));
    process.stdout.write((o.de ? "D" : "-") + (o.at ? "A" : "-") + (o.kr ? "K" : "-") + " ");
  }
  console.log("\nDE", nDe, "KR", nKr);
})();
