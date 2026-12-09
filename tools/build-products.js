// 제품 카탈로그 빌더
// usage: node tools/build-products.js <cacheDir>
//  입력: tools/products-seed.json (제품, 손으로 작성), tools/brands-seed.json (브랜드),
//        <cacheDir>/sm/<domain>.txt (tools/sitemap-cache.js 결과)
//  1) 제품 URL: 시드의 u → 공식 sitemap에서 k(정규식)와 일치하는 URL 후보 → HTTP 200 + 페이지 제목/본문에 제품명 확인
//     실패 시 브랜드 홈페이지 + uh:1
//  2) 이미지: q가 있으면 Wikimedia Commons 검색(가로 ≥ 800) → 시드의 img(수동 확정)가 우선
//     없으면 검증된 제품 페이지의 og:image (Referer 없이 200 확인) → 없으면 생략
//  출력: js/data-products.js, <cacheDir>/review.json
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const CACHE = process.argv[2] || path.join(ROOT, "tools", ".cache");
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "products-seed.json"), "utf8")).products;
const brands = JSON.parse(fs.readFileSync(path.join(__dirname, "brands-seed.json"), "utf8"));
const over = fs.existsSync(path.join(__dirname, "products-overrides.json")) ? JSON.parse(fs.readFileSync(path.join(__dirname, "products-overrides.json"), "utf8")) : {};
const ST = fs.existsSync(path.join(__dirname, "products-stockists.json")) ? JSON.parse(fs.readFileSync(path.join(__dirname, "products-stockists.json"), "utf8")) : {};
const BR = Object.fromEntries(brands.map(b => [b.n, b]));
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const WUA = "AtelierStudyApp/1.0 (personal study app)";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cfile = path.join(CACHE, "http-cache.json");
const hc = fs.existsSync(cfile) ? JSON.parse(fs.readFileSync(cfile, "utf8")) : {};
const save = () => fs.writeFileSync(cfile, JSON.stringify(hc));

// 페이지 확인: {s:status, f:finalUrl, t:title, og:ogImage, h:hit(boolean, 제품명 포함)}
const dec = s => s.replace(/&amp;/g, "&").replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d));
async function page(u, re) {
  const key = "P " + u;
  if (!hc[key]) {
    let o = { s: 0 };
    try {
      const r = await fetch(u, { headers: { "User-Agent": UA, "Accept-Language": "en,de;q=0.8", Accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(25000) });
      o.s = r.status; o.f = r.url;
      if (r.ok) {
        const x = (await r.text()).slice(0, 600000);
        const meta = n => { const m = x.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*>`, "i")); if (!m) return ""; const c = m[0].match(/content=["']([^"']*)["']/i); return c ? c[1].replace(/&amp;/g, "&") : ""; };
        o.t = ((x.match(/<title[^>]*>([^<]*)/i) || [])[1] || "").trim().slice(0, 200);
        o.ot = meta("og:title").slice(0, 200);
        o.og = meta("og:image") || meta("twitter:image") || meta("og:image:secure_url");
        o.imgs = [...new Set([...x.matchAll(/(?:src|data-src)=["']([^"'\s]+\.(?:jpe?g|png|webp)(?:\?[^"'\s]*)?)["']/gi)].map(m => m[1]))].slice(0, 80);
        o.body = x.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 40000);
        if (/just a moment|attention required|access denied|captcha/i.test(o.t)) o.s = 403;
      }
    } catch (e) { o.e = String(e.message || e).slice(0, 80); }
    if (o.s && o.s !== 429 && o.s < 500) hc[key] = o; else { await sleep(1500); return { ...o, h: false }; } // 429·5xx·네트워크 오류는 캐시하지 않음
    await sleep(250);
  }
  const o = hc[key];
  const tt = norm(dec((o.t || "") + " " + (o.ot || "")).replace(/['’]/g, "")); const ts = tt.replace(/[^a-z0-9ㄱ-힝]+/g, "-");
  return { ...o, h: !!(o.s === 200 && re && (re.test(tt) || re.test(ts))) };
}
async function head(u) {
  const key = "I " + u;
  if (hc[key] === undefined) {
    let s = 0;
    try { const r = await fetch(u, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(20000) }); s = r.status; const ct = r.headers.get("content-type") || ""; if (r.ok && !/image|octet-stream/.test(ct)) s = 415; await r.arrayBuffer().catch(() => {}); } catch { s = 0; }
    hc[key] = s; await sleep(150);
  }
  return hc[key];
}
let wq = Promise.resolve();
function wapi(params) { const r = wq.then(() => wapi0(params)); wq = r.catch(() => {}); return r; }
async function wapi0(params) {
  const url = "https://commons.wikimedia.org/w/api.php?format=json&formatversion=2&" + new URLSearchParams(params);
  const key = "W " + url;
  if (hc[key]) return hc[key];
  for (let t = 0; t < 6; t++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": WUA } });
      if (r.status === 429 || r.status >= 500) { await sleep(3000 * (t + 1)); continue; }
      const j = await r.json(); hc[key] = j; await sleep(600); return j;
    } catch { await sleep(2000 * (t + 1)); }
  }
  return null;
}
const BADF = /(logo|icon|portrait|signature|map\b|diagram|drawing|plan\b|grave|stamp|coin|\.svg|\.pdf|\.tif)/i;
async function commons(q) {
  const j = await wapi({ action: "query", generator: "search", gsrsearch: q + " filetype:bitmap", gsrnamespace: 6, gsrlimit: 12, prop: "imageinfo", iiprop: "url|size|mime" });
  if (!j || !j.query) return [];
  return j.query.pages.sort((a, b) => a.index - b.index).filter(p => {
    const ii = p.imageinfo && p.imageinfo[0];
    return ii && ii.width >= 800 && /jpeg|png|webp/.test(ii.mime) && !BADF.test(p.title);
  }).map(p => ({ t: p.title, p: decodeURI(p.imageinfo[0].url.split("?")[0]).replace(/^.*\/wikipedia\/commons\//, ""), raw: p.imageinfo[0].url.split("?")[0].replace(/^.*\/wikipedia\/commons\//, ""), w: p.imageinfo[0].width }));
}
const LOCPREF = [/\/(en|en-int|int|en-gb|en-de|de-en|global|ww)(\/|$)/i, /\/de(-de|-at)?(\/|$)/i, /\/en-[a-z]{2}(\/|$)/i];
function rank(u) {
  let s = 0; LOCPREF.forEach((r, i) => { if (r.test(u)) s += 30 - i * 10; });
  if (/product|produkt|produkte|products|collection|kollektion/i.test(u)) s += 5;
  if (/\?|#/.test(u)) s -= 10;
  if (/(blog|news|journal|stories|magazine|press|inspiration|projects?|referenz|download|pdf|\.jpg|\.png|jobs|career)/i.test(u)) s -= 25;
  return s - u.length / 40;
}
const smCache = {};
function smUrls(dom) {
  if (smCache[dom]) return smCache[dom];
  const f = path.join(CACHE, "sm", dom + ".txt");
  return (smCache[dom] = fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n").filter(Boolean) : []);
}
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").normalize("NFC").replace(/ø/g, "o").replace(/æ/g, "ae").replace(/ß/g, "ss");

(async () => {
  const review = [], outA = [];
  const one = async (p0, idx) => {
    const p = { ...p0, ...(over[p0.id] || {}) };
    const b = BR[p.b]; if (!b) { console.log("NO BRAND", p.b); return; }
    // 페이지 제목에 들어가야 할 이름 패턴: k 정규식 또는 n의 첫 핵심 단어
    const krx = new RegExp(p.k || esc(norm(p.n).split(/\s+/)[0]), "i");
    const nameRx = new RegExp(p.tk || [p.k, norm(p.n).replace(/['’]/g, "").replace(/[^a-z0-9 ]/g, " ").trim().split(/\s+/).filter(w => w.length > 1).slice(0, 2).map(esc).join(".{0,3}")].filter(Boolean).join("|"), "i");
    let url = null, pg = null, tried = [];
    const cands = [];
    if (p.u) cands.push(p.u);
    for (const d of b.dom || []) {
      const L = smUrls(d).filter(u => { try { return krx.test(norm(decodeURIComponent(new URL(u).pathname))); } catch { return false; } });
      const ns = norm(p.n).replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const bonus = u => { const pa = norm(decodeURIComponent(u)).replace(/[^a-z0-9/]+/g, "-"); return (pa.includes(ns) ? 50 : 0) + (pa.replace(/\/$/, "").endsWith(ns) ? 20 : 0); };
      L.sort((a, c) => rank(c) + bonus(c) - rank(a) - bonus(a)); cands.push(...L.slice(0, 4).map(u => u.replace(/^https?:\/\/\d+\.\d+\.\d+\.\d+/, "https://" + d)));
    }
    for (const u of [...new Set(cands)].slice(0, 5)) {
      const r = await page(u, nameRx); tried.push(r.s + " " + u);
      let pathOk = false; try { const pa = norm(decodeURIComponent(new URL(u).pathname)).replace(/['’]/g, "").replace(/[^a-z0-9/]+/g, "-"); const ns2 = norm(p.n).replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); pathOk = ns2.length > 3 && pa.includes(ns2) || (krx.test(pa) && nameRx.test(norm(dec(r.body || "")))); } catch {}
      const titleOk = r.h || pathOk || (p.u === u && r.s === 200 && !p.strict);
      if (r.s === 200 && titleOk) {
        const fu = r.f || u; const home = new URL(fu).pathname.replace(/\/(en|de|int|en-[a-z]+|de-[a-z]+)?\/?$/i, "") === "";
        if (!home) { url = fu; pg = r; break; }
      }
    }
    const o = { id: p.id, c: p.c, n: p.n, ko: p.ko };
    if (p.d) o.d = p.d; if (p.y) o.y = p.y;
    Object.assign(o, { b: p.b, o: p.o, m: p.m, pr: p.pr });
    if (p.s && p.s.length) o.s = p.s;
    o.t = p.t;
    if (url) o.u = url.split("#")[0]; else { o.u = b.u; o.uh = 1; }
    // 이미지
    let img = null;
    if (p.img) { img = p.img; o.img = p.img; o.is = p.is || "c"; }
    else if (p.q && !p.noc) {
      const cs = await commons(p.q);
      const pick = cs[p.qi || 0];
      if (pick) { o.img = pick.raw; o.is = "c"; img = pick; }
      review.push({ id: p.id, q: p.q, cands: cs.slice(0, 5).map(c => c.raw) });
    }
    if (!o.img && pg && pg.og && !p.noog) {
      let og = pg.og.replace(/^http:\/\//, "https://"); if (og.startsWith("//")) og = "https:" + og; else if (og.startsWith("/")) og = new URL(og, url).href;
      if (/^https?:/.test(og) && !/logo|placeholder|default|share-image|og-image\.(png|jpg)$/i.test(og)) {
        const s = await head(og);
        if (s === 200) { o.img = og.replace(/&amp;/g, "&"); o.is = "o"; }
      }
    }
    // og가 없을 때: 공식 페이지 안의 이미지 중 파일명에 제품 키가 들어간 것(예: Mutina …_rombini.jpg)
    if (!o.img && pg && pg.imgs && !p.noog) {
      const kal = (p.k || "").split("|")[0].replace(/[^a-z0-9]/gi, "").toLowerCase();
      const fn = s => { try { return norm(decodeURIComponent(s.split("/").pop().split("?")[0])); } catch { return ""; } };
      const cand = pg.imgs.map(s => s.replace(/&amp;/g, "&")).find(s => krx.test(fn(s)) || (kal.length > 3 && fn(s).replace(/[^a-z0-9]/g, "").includes(kal)));
      if (cand) { const iu = new URL(cand, url).href.replace(/^http:\/\//, "https://"); if (await head(iu) === 200) { o.img = iu; o.is = "o"; } }
    }
    const st = ST[p.id] || {};
    if (!o.img && st.img && !p.nost) { o.img = st.img.replace(/^http:\/\//, "https://"); o.is = "o"; }
    const buy = {}; for (const c of ["kr", "de", "at"]) if (st[c]) buy[c] = st[c]; if (Object.keys(buy).length) o.buy = buy;
    outA[idx] = o;
    if (!url) review.push({ id: p.id, fail: tried });
    console.log((url ? "OK " : "-- ") + (o.is || "-") + " " + p.id + (url ? "" : "  [" + tried.length + " tried]"));
    save();
  };
  let next = 0; const N = 6;
  await Promise.all(Array.from({ length: N }, async () => { while (next < seed.length) { const i = next++; await one(seed[i], i); } }));
  const dropped = outA.filter(o => o && !o.img).map(o => o.id); // 사진을 확인할 수 없는 제품은 싣지 않음
  fs.writeFileSync(path.join(CACHE, "dropped-noimg.txt"), dropped.join("\n"));
  const out = outA.filter(o => o && o.img);
  // 출력
  const cats = JSON.parse(fs.readFileSync(path.join(__dirname, "products-cats.json"), "utf8"));
  const used = new Set(out.map(p => p.b));
  global.window = {}; require(path.join(ROOT, "js", "data-brands.js"));
  const DB = Object.fromEntries(window.BRANDS.map(r => [r[0], r]));
  // data-brands.js에 없는 브랜드의 판매국 (보수적으로: 국내 정식 유통이 확실하지 않으면 DE AT만)
  const AV = { "Artek": "KR DE AT", "String Furniture": "KR DE AT", "Vitsœ": "DE AT", "Montana": "DE AT", "Kartell": "KR DE AT", "Gubi": "KR DE AT", "Nemo": "DE AT", "DCW éditions": "DE AT", "Lyngby Porcelæn": "DE AT", "Venini": "DE AT", "Kähler": "DE AT", "Marimekko": "KR DE AT", "Svenskt Tenn": "DE AT", "Alessi": "KR DE AT", "Royal Copenhagen": "KR DE AT", "Junghans": "DE AT", "Rosendahl": "DE AT", "Orac Decor": "DE AT", "NMC": "DE AT", "Morris & Co": "DE AT", "Dinesen": "DE AT", "Vola": "DE AT", "TOTO": "KR DE AT", "Quooker": "DE AT", "Smeg": "KR DE AT", "Hoppe": "DE AT" };
  const pb = brands.filter(b => used.has(b.n)).map(b => { const { dom, ...r } = b;
    r.av = r.av || (DB[b.n] ? DB[b.n][2] : AV[b.n]) || "DE AT";
    r.kr = r.kr || (/KR/.test(r.av) ? "국내 정식 수입·판매처 있음 — 공식 사이트 매장 찾기(스토어·딜러 로케이터)에서 가까운 매장 확인" : "국내 정식 유통 확인 안 됨 — 유럽 공식 온라인숍·딜러를 통한 해외 구매");
    const bp = out.filter(p => p.b === b.n);
    const hasDe = bp.some(p => p.buy && p.buy.de), hasAt = bp.some(p => p.buy && p.buy.at);
    r.de = r.de || (hasDe ? "Connox(connox.de) 제품별 판매 · 브랜드 공식 매장·딜러" : "브랜드 공식 홈페이지·독일 공식 딜러(Händlersuche)");
    r.at = r.at || (hasAt ? "Connox(connox.at) 제품별 판매 · 브랜드 공식 매장·딜러" : "브랜드 공식 홈페이지·오스트리아 공식 딜러(Händlersuche)");
    r.sig = bp.slice(0, 3).map(p => p.n);   // 이 카탈로그에 실린 대표 제품
    return r; });
  const line = o => JSON.stringify(o).replace(/"([a-z]+)":/g, "$1:");
  const js = "// 제품 카탈로그 · 생성: tools/build-products.js (시드: tools/products-seed.json, tools/brands-seed.json)\n" +
    "// u: 공식 제품 페이지(HTTP 200 + 제품명 확인) · uh:1 = 제품 페이지 검증 실패로 브랜드 홈 · img/is: c=Wikimedia Commons 경로, o=공식 og:image\n" +
    "window.PCATS=[" + cats.map(line).join(",") + "];\nwindow.PRODUCTS=[\n" + out.map(line).join(",\n") + "\n];\nwindow.PBRANDS=[\n" + pb.map(line).join(",\n") + "\n];\n";
  fs.writeFileSync(path.join(ROOT, "js", "data-products.js"), js);
  fs.writeFileSync(path.join(CACHE, "review.json"), JSON.stringify(review, null, 1));
  console.log("products", out.length, "brands", pb.length);
})();
