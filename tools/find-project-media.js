// 레퍼런스 프로젝트 후보 미디어 수집기 (Commons 전용, 요청 최소화 버전)
// usage: node tools/find-project-media.js <candidates.json> <out.json> [id,id,...]
//  candidates: [{id, w:"wiki title", lang?, q:["extra search"], cat:"override Commons category"}]
//  per project: wiki pageprops → Wikidata P373 → 3 Commons searches with deepcat + imageinfo + categories
//  out: {id:{qid,coord,cat,ko,plans:[[path,w,h,cats]],inter:[...],ext:[...]}}
const fs = require("fs");
const [, , src, out, only] = process.argv;
const UA = { "User-Agent": "AtelierStudyApp/1.0 (personal study app)" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let last = 0;
async function api(host, params) {
  const url = `https://${host}/w/api.php?` + new URLSearchParams({ format: "json", formatversion: "2", ...params });
  for (let t = 0; t < 10; t++) {
    const wait = last + 3000 - Date.now(); if (wait > 0) await sleep(wait); last = Date.now();
    try {
      const r = await fetch(url, { headers: UA });
      const txt = await r.text();
      if (r.status === 200 && txt.startsWith("{")) return JSON.parse(txt);
      const ra = +(r.headers.get("retry-after") || 0);
      await sleep(Math.max(ra * 1000, 15000 * (t + 1)));
    } catch (e) { await sleep(5000 * (t + 1)); }
  }
  throw new Error("api failed " + host);
}
const C = "commons.wikimedia.org";
const PLAN = /(^|[_ (:-])plans?([_ .,)|-]|$)|grundriss|plattegrond|planta|pianta|floor.?plan|schnitt|section|coupe|pohja|půdorys|axonom|isometr|(^|[_ |])drawings?|도면|평면|平面/i;
const INT = /interior|innen|inside|living|kitchen|küche|room|stair|treppe|salon|wohn|bath|bed|hall|dining|library|study|fireplace|kamin|furniture|möbel|intérieur|interieur|sala|cocina|olohuone|keittiö|실내|内部/i;
const BAD = /\b(map|karte|logo|portrait|signature|stamp|briefmarke|coin|ticket|flag|locator|book|cover|plaque)\b/i;
async function search(q, n = 50) {
  const j = await api(C, { action: "query", generator: "search", gsrsearch: q, gsrnamespace: "6", gsrlimit: String(n), prop: "imageinfo|categories", iiprop: "url|size", clshow: "!hidden", cllimit: "max" });
  return (j.query?.pages || []).sort((a, b) => a.index - b.index);
}
(async () => {
  const cands = JSON.parse(fs.readFileSync(src, "utf8"));
  const res = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : {};
  const sel = only ? only.split(",") : null;
  for (const c of cands) {
    if (sel ? !sel.includes(c.id) : res[c.id]) continue;
    try {
      const r = { qid: null, coord: null, cat: c.cat || null };
      if (c.w) {
        const j = await api((c.lang || "en") + ".wikipedia.org", { action: "query", prop: "pageprops|coordinates", titles: c.w, redirects: "1" });
        const pg = j.query?.pages?.[0];
        r.qid = pg?.pageprops?.wikibase_item || null;
        if (pg?.coordinates) r.coord = [pg.coordinates[0].lat, pg.coordinates[0].lon];
      }
      if (r.qid) {
        const j = await api("www.wikidata.org", { action: "wbgetentities", ids: r.qid, props: "claims|sitelinks", sitefilter: "kowiki" });
        const e = j.entities?.[r.qid];
        if (!r.cat) r.cat = e?.claims?.P373?.[0]?.mainsnak?.datavalue?.value || null;
        const co = e?.claims?.P625?.[0]?.mainsnak?.datavalue?.value; if (co && !r.coord) r.coord = [co.latitude, co.longitude];
        r.ko = e?.sitelinks?.kowiki?.title;
        const ar = e?.claims?.P2046?.[0]?.mainsnak?.datavalue?.value; if (ar) r.wdArea = ar.amount + " " + ar.unit.split("/").pop();
      }
      const seen = new Map();
      const scope = r.cat ? `deepcat:"${r.cat}" ` : "";
      const qs = r.cat ? [scope + "plan OR grundriss OR plattegrond OR planta OR pianta OR drawing OR section OR půdorys OR pohja", scope + "interior OR innen OR living OR room OR kitchen OR stair OR intérieur OR interieur", scope.trim()] : [];
      for (const q of [...qs, ...(c.q || [])]) for (const p of await search(q)) {
        const ii = p.imageinfo?.[0]; if (!ii || seen.has(p.title)) continue;
        if (!/\.(jpe?g|png|svg|gif|tiff?|webp)$/i.test(p.title) || BAD.test(p.title)) continue;
        const cats = (p.categories || []).map(x => x.title.slice(9)).join("|");
        seen.set(p.title, [ii.url.split("?")[0].replace("https://upload.wikimedia.org/wikipedia/commons/", ""), ii.width, ii.height, cats.slice(0, 120), /deepcat/.test(q) ? 1 : 0]);
      }
      r.plans = []; r.inter = []; r.ext = [];
      for (const [t, row] of seen) {
        const nm = t + " " + row[3];
        if (PLAN.test(nm)) r.plans.push(row);
        else if (INT.test(nm)) r.inter.push(row);
        else if (row[4]) r.ext.push(row);
      }
      res[c.id] = r;
      fs.writeFileSync(out, JSON.stringify(res));
      console.log(c.id, r.cat, "P", r.plans.length, "I", r.inter.length, "E", r.ext.length);
    } catch (e) { console.log("FAILED", c.id, e.message); }
  }
  console.log("END");
})();
