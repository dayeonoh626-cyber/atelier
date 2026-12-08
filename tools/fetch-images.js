// 대량 레퍼런스 이미지 수집기
// usage: node fetch-images.js <refs.txt> <out.js> [--nopeople] [--art]
//  1) refs.txt 의 각 위키백과 문서 → 문서에 실린 Commons 이미지 전부
//  2) Wikidata P373 → Commons 카테고리의 파일 + 관련 하위 카테고리(interior, paintings by …)
//  Commons 파일만 사용(전부 자유 라이선스). 출력: window.REFS={id:{c:[캡션],i:[[경로,캡션idx,파일설명]]}}
const fs = require("fs");
const [, , src, out, ...opts] = process.argv;
const NOPPL = opts.includes("--nopeople"), ART = opts.includes("--art");
const PER_ITEM = +((opts.find(o => o.startsWith("--max=")) || "--max=40").slice(6));
const UA = { "User-Agent": "StudyAppRefs/2.0 (educational, non-commercial)" };
const PERSON = /\(born \d|\d{4}\s*[–-]\s*\d{4}\)|\b(architect|designer|painter|artist|sculptor|king|queen|monarch|politician|photographer|businessman|businesswoman|engraver|printmaker|illustrator)\b/i;
const BADNAME = /(logo|map|karte|plan\b|plans\b|grundriss|lageplan|floor ?plan|section|schnitt|elevation|flag|coat[_ ]of[_ ]arms|wappen|icon|diagram|signature|unterschrift|stamp|briefmarke|coin|münze|locator|location|chart|graph|scheme|schema|drawing of plan|qr|commons-|wikidata|disambig|text|letter|brief|document|ticket|poster for|book cover|\bcover\b|warning|\bsign\b|schild|bells|glocken|cloches?|grue|crane|\bkran|bomb|baustelle|construction site|banknote|geldschein|trafik|\bbus\b|\btram|bahnhof|plaque|gedenktafel)/i;
const SUBCAT = ART ? /(paintings by|works by|drawings by|prints by|frescos? by|sculptures by|gemälde|in (the )?(museum|gallery))/i
                   : /(interior|innen|inside|nave|ceiling|decke|hall|room|saal|zimmer|furniture|möbel|details?)/i;
const rows = fs.readFileSync(src, "utf8").split(/\r?\n/).filter(l => l.includes(":")).map(l => {
  const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).split(";").map(x => x.trim()).filter(Boolean).map(x => x.split("~"))];
});
const titles = [...new Set(rows.flatMap(r => r[1].map(x => x[0])))];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function api(host, params) {
  const url = `https://${host}/w/api.php?format=json&formatversion=2&` + new URLSearchParams(params);
  for (let t = 0; t < 7; t++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (r.status === 429 || r.status >= 500) { await sleep(2500 * (t + 1)); continue; }
      return await r.json();
    } catch (e) { await sleep(2000 * (t + 1)); }
  }
  return null;
}
const PATH = /upload\.wikimedia\.org\/wikipedia\/commons\/(.+)$/;
const okFile = p => {
  const ii = p.imageinfo && p.imageinfo[0]; if (!ii) return null;
  if (!/image\/(jpeg|png|webp)/.test(ii.mime || "")) return null;
  if (ii.width < 1000 || ii.height < 500) return null;
  if (BADNAME.test(p.title)) return null;
  const m = (ii.url || "").split("?")[0].match(PATH); if (!m) return null; // shared(Commons)만
  return [m[1], p.title.replace(/^File:/, "").replace(/\.\w+$/, "").replace(/_/g, " ").slice(0, 70)];
};
const spread = (a, n) => a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.floor(i * a.length / n)]);
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } })); }

(async () => {
  // 1) 문서 해석: 리다이렉트, 대표 이미지, 설명, Wikidata ID
  const info = {};
  for (let i = 0; i < titles.length; i += 50) {
    const b = titles.slice(i, i + 50);
    const j = await api("en.wikipedia.org", { action: "query", redirects: 1, prop: "pageimages|description|pageprops", piprop: "name", ppprop: "wikibase_item", titles: b.join("|") });
    if (!j) continue;
    const map = {}; (j.query.normalized || []).forEach(n => map[n.from] = n.to); (j.query.redirects || []).forEach(n => map[n.from] = n.to);
    for (const t of b) { let k = t; for (let n = 0; n < 3 && map[k]; n++) k = map[k];
      const p = (j.query.pages || []).find(p => p.title === k); if (!p || p.missing) continue;
      const person = PERSON.test(p.description || "");
      if (NOPPL && person) continue;
      info[t] = { title: k, lead: p.pageimage, q: p.pageprops && p.pageprops.wikibase_item, person }; }
  }
  // 2) Wikidata P373 (Commons 카테고리)
  const qs = [...new Set(Object.values(info).map(x => x.q).filter(Boolean))], cat = {};
  for (let i = 0; i < qs.length; i += 50) {
    const j = await api("www.wikidata.org", { action: "wbgetentities", props: "claims", ids: qs.slice(i, i + 50).join("|") });
    for (const [q, e] of Object.entries((j && j.entities) || {})) { const c = e.claims && e.claims.P373; if (c && c[0].mainsnak.datavalue) cat[q] = c[0].mainsnak.datavalue.value; }
  }
  // 3) 문서별 이미지
  const imgs = {}; let done = 0;
  await pool(Object.keys(info), 4, async t => {
    const I = info[t], got = [];
    const a = await api("en.wikipedia.org", { action: "query", generator: "images", titles: I.title, gimlimit: 60, prop: "imageinfo", iiprop: "url|size|mime" });
    let art = ((a && a.query && a.query.pages) || []).map(p => [p, okFile(p)]).filter(x => x[1]);
    art.sort((x, y) => (y[0].title === "File:" + I.lead) - (x[0].title === "File:" + I.lead));
    got.push(...art.slice(0, 6).map(x => x[1]));
    const c = I.q && cat[I.q];
    if (c) {
      const g = await api("commons.wikimedia.org", { action: "query", generator: "categorymembers", gcmtitle: "Category:" + c, gcmtype: "file", gcmlimit: 120, prop: "imageinfo", iiprop: "url|size|mime" });
      got.push(...spread(((g && g.query && g.query.pages) || []).map(okFile).filter(Boolean), 12));
      const s = await api("commons.wikimedia.org", { action: "query", list: "categorymembers", cmtitle: "Category:" + c, cmtype: "subcat", cmlimit: 100 });
      const subs = ((s && s.query && s.query.categorymembers) || []).filter(x => SUBCAT.test(x.title)).slice(0, 3);
      for (const sc of subs) {
        const g2 = await api("commons.wikimedia.org", { action: "query", generator: "categorymembers", gcmtitle: sc.title, gcmtype: "file", gcmlimit: 80, prop: "imageinfo", iiprop: "url|size|mime" });
        got.push(...spread(((g2 && g2.query && g2.query.pages) || []).map(okFile).filter(Boolean), 8));
      }
    }
    imgs[t] = got;
    if (++done % 25 === 0) console.log("progress", done, "/", Object.keys(info).length);
  });
  // 4) 항목별 합치기: 각 문서의 대표 이미지 먼저, 그다음 라운드로빈
  const REFS = {}, stat = [];
  for (const [id, list] of rows) {
    const L = list.filter(([t]) => imgs[t] && imgs[t].length), seen = new Set(), c = [], out = [];
    const lists = L.map(([t, cap]) => { c.push(cap || t); return imgs[t]; });
    for (let r = 0; out.length < PER_ITEM && lists.some(l => l.length > r); r++)
      lists.forEach((l, ci) => { const x = l[r]; if (x && !seen.has(x[0]) && out.length < PER_ITEM) { seen.add(x[0]); out.push([x[0], ci, x[1]]); } });
    REFS[id] = { c, i: out }; stat.push(out.length);
  }
  fs.writeFileSync(out, "// 레퍼런스 이미지 — Wikimedia Commons(자유 라이선스). i=[commons 경로, 캡션 index, 파일 설명]\nwindow.REFS=Object.assign(window.REFS||{}," + JSON.stringify(REFS) + ");\n");
  console.log("items", stat.length, "images", stat.reduce((a, b) => a + b, 0), "min", Math.min(...stat), "avg", (stat.reduce((a, b) => a + b, 0) / stat.length).toFixed(1));
  console.log("thin:", rows.map(r => r[0]).filter((id, k) => stat[k] < 12).map((id) => id + "=" + REFS[id].i.length).join(" "));
})();
