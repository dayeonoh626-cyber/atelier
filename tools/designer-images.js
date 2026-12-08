// 디자이너 작품 이미지 후보 수집 (Commons). usage: node designer-images.js seed.json out.json
const fs = require("fs");
const [, , src, out] = process.argv;
const seed = JSON.parse(fs.readFileSync(src, "utf8"));
const UA = { "User-Agent": "AtelierStudyApp/1.0 (personal study app)" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let last = 0;
async function api(host, params) {
  const url = `https://${host}/w/api.php?format=json&formatversion=2&` + new URLSearchParams(params);
  for (let t = 0; t < 25; t++) {
    const w = last + 1100 - Date.now(); if (w > 0) await sleep(w); last = Date.now();
    try { const r = await fetch(url, { headers: UA });
      if (r.status === 429 || r.status >= 500) { const ra = +r.headers.get("retry-after") || 20; await sleep((ra + 2) * 1000); continue; }
      return await r.json(); } catch (e) { await sleep(3000 * (t + 1)); }
  }
  return null;
}
const BAD = /(portrait|porträt|bildnis|selbstbildnis|self-portrait|grave|grab|tomb|cemetery|friedhof|plaque|gedenktafel|signature|unterschrift|stamp|briefmarke|coin|logo|map\b|karte|plan\b|plans\b|grundriss|floor ?plan|section|elevation|diagram|flag|coat of arms|wappen|icon|\bsign\b|qr|postcard|ansichtskarte|banknote|book cover|\bcover\b|headshot|\bat the\b|award|ceremony|conference|lecture|interview|press|meeting|wedding|birthplace|geburtshaus|statue of|bust of|büste|memorial|denkmal|street sign|\bstraße\b|strasse|\bstreet\b)/i;
const BADCAT = /(portraits?|photographs? of|people|grave|tomb|memorial|signature|caricature|statues of|busts of|named after|streets|awards?|exhibitions? about|family|stamps|in art|by year|births|deaths|audio|videos|texts|letters|books|documents|logos|maps|plans|drawings|sketches|writings|quotes|honou?rs|works about|events|honorary|stamps|banknotes|coins|wikidata|user:)/i;
const PATH = /upload\.wikimedia\.org\/wikipedia\/commons\/(.+)$/;
function okFile(p, cat) {
  const ii = p.imageinfo && p.imageinfo[0]; if (!ii) return null;
  if (!/image\/(jpeg|png|webp|tiff)/.test(ii.mime || "")) return null;
  if (/tiff/.test(ii.mime)) return null;
  if (ii.width < 800 || ii.height < 400) return null;
  if (BAD.test(p.title)) return null;
  const m = (ii.url || "").split("?")[0].match(PATH); if (!m) return null;
  return { p: m[1], t: p.title.replace(/^File:/, ""), c: cat.replace(/^Category:/, ""), w: ii.width, h: ii.height };
}
async function files(cat, n) {
  const g = await api("commons.wikimedia.org", { action: "query", generator: "categorymembers", gcmtitle: cat, gcmtype: "file", gcmlimit: 100, prop: "imageinfo", iiprop: "url|size|mime" });
  const L = ((g && g.query && g.query.pages) || []).map(p => okFile(p, cat)).filter(Boolean);
  return L.length <= n ? L : Array.from({ length: n }, (_, i) => L[Math.floor(i * L.length / n)]);
}
async function subcats(cat) {
  const s = await api("commons.wikimedia.org", { action: "query", list: "categorymembers", cmtitle: cat, cmtype: "subcat", cmlimit: 200 });
  return ((s && s.query && s.query.categorymembers) || []).map(x => x.title).filter(t => !BADCAT.test(t));
}
// 빠른 모드: CirrusSearch deepcat 으로 카테고리 트리 전체에서 한 번에 파일 검색
async function deep(cat, extra) {
  const g = await api("commons.wikimedia.org", { action: "query", generator: "search", gsrnamespace: 6, gsrlimit: 100,
    gsrsearch: `deepcat:"${cat.replace(/^Category:/, "")}" ${extra || ""}`.trim(), prop: "imageinfo|categories", iiprop: "url|size|mime", clshow: "!hidden", cllimit: "max" });
  const ps = (g && g.query && g.query.pages) || []; ps.sort((a, b) => a.index - b.index);
  return ps.map(p => okFile(p, ((p.categories || []).map(c => c.title).find(c => !BADCAT.test(c)) || cat))).filter(Boolean);
}
(async () => {
  const res = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : {};
  const todo = seed.filter(([id]) => !res[id]);
  const qOf = {}, e = { entities: {} };
  for (let i = 0; i < todo.length; i += 40) {
    const part = todo.slice(i, i + 40);
    const j = await api("en.wikipedia.org", { action: "query", redirects: 1, prop: "pageprops", ppprop: "wikibase_item", titles: part.map(r => r[1]).join("|") });
    const map = {}; ((j.query.normalized || []).concat(j.query.redirects || [])).forEach(n => map[n.from] = n.to);
    for (const [id, wp] of part) { let k = wp; for (let n = 0; n < 3 && map[k]; n++) k = map[k]; const p = j.query.pages.find(p => p.title === k); qOf[id] = p && p.pageprops && p.pageprops.wikibase_item; }
    const qs = part.map(r => qOf[r[0]]).filter(Boolean);
    const w = await api("www.wikidata.org", { action: "wbgetentities", props: "claims", ids: qs.join("|") });
    Object.assign(e.entities, w.entities);
  }
  for (const [id] of todo) {
    const q = qOf[id], c = q && e.entities[q] && e.entities[q].claims && e.entities[q].claims.P373;
    const cat = c && c[0].mainsnak.datavalue ? "Category:" + c[0].mainsnak.datavalue.value : null;
    const got = cat ? await deep(cat) : [];
    res[id] = { q, cat, imgs: got };
    console.log(id, cat ? cat.slice(9, 40) : "-", got.length);
    fs.writeFileSync(out, JSON.stringify(res));
  }
})();
