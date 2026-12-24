// Collect RECENT (2021+) reference projects from ArchDaily: homes, cafés, shops, museums.
// Official photos are hotlinked with credit + link back (user's decision, 2026-12-09); nothing is re-hosted.
// usage: node tools/fetch-recent.js            → tools/recent-raw.json (candidates with gallery, plans, room tags)
const fs = require("fs"), path = require("path");
const OUT = path.join(__dirname, "recent-raw.json");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36";
const API = "https://www.archdaily.com/search/api/v1/us/projects/";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIN_YEAR = 2021;

// [type label, category slug, countries to look in ("" = worldwide newest), how many to keep]
const PLAN = [
  ["주거", "apartment-interiors", ["south-korea", "germany", "austria", "denmark", "japan", ""], 9],
  ["주거", "house-interiors", ["south-korea", "germany", "austria", "japan", ""], 5],
  ["카페", "coffee-shop", ["south-korea", "japan", "germany", ""], 5],
  ["상업", "retail-interiors", ["south-korea", "germany", "japan", ""], 4],
  ["상업", "showroom", ["", "south-korea"], 2],
  ["상업", "bar", ["", "south-korea"], 1],
  ["뮤지엄", "museum", ["south-korea", "germany", "austria", "denmark", ""], 4],
];

async function get(url, json) {
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, Accept: json ? "application/json" : "text/html" }, signal: AbortSignal.timeout(30000) });
      if (r.status === 429) { await sleep(6000 * (t + 1)); continue; }
      if (!r.ok) return null;
      return json ? r.json() : r.text();
    } catch { await sleep(2000); }
  }
  return null;
}

const ROOMS = [["거실", /living room|lounge/i], ["주방", /kitchen/i], ["다이닝", /dining/i], ["침실", /bedroom/i], ["욕실", /bathroom|toilet|shower/i],
  ["드레스룸", /closet|dressing/i], ["서재·작업실", /study|office|workspace/i], ["현관·복도", /hall|corridor|entrance|lobby/i], ["계단", /stair/i],
  ["바·카운터", /\bbar\b|counter/i], ["전시실", /exhibition|gallery/i], ["테라스·정원", /terrace|garden|patio|balcony/i]];
const DRAW = /floor-plan|-plan$|-plans$|section|axonometric|elevation|diagram|drawing|sketch|isometric|detail/;

function parse(html) {
  const items = [], re = /<a\s+class='gallery-thumbs-link' href='([^']+)'[^>]*>[\s\S]*?<img alt='([^']*)'[^>]*src='(https:\/\/images\.adsttc\.com\/media\/images\/[^']+)'/g;
  let m;
  while ((m = re.exec(html))) {
    const href = m[1], kind = href.split("-").slice(-2).join("-").replace(/^.*?-(?=floor-plan$)/, "");
    const tags = (m[2].split(" - ").slice(1).join(" - ") || "");
    items.push({ u: m[3].replace("/medium_jpg/", "/large_jpg/"), href: "https://www.archdaily.com" + href, kind: DRAW.test(href) ? "plan" : "photo",
      draw: (href.match(/(floor-plan|plan|section|axonometric|elevation|diagram|isometric|detail)(?=$)/) || [])[1] || "", tags,
      room: (ROOMS.find(([, r]) => r.test(tags)) || [""])[0] });
  }
  const credit = (html.match(/<figcaption class='figcaption[^>]*>(©[^<]+)</) || [])[1] || "";
  html = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ");
  const paras = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(x => x[1]).filter(x => x.replace(/<[^>]+>/g, "").length > 120);
  const body = paras.join(" ")
    .replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ").trim().replace(/^[\s\S]*?(?=Text description provided)/, "").replace(/ Project gallery See all[\s\S]*/, "").slice(0, 2600);
  return { items, credit: credit.trim(), body };
}

if (require.main === module) (async () => {
  const seen = new Set(), out = [];
  for (const [type, cat, countries, keep] of PLAN) {
    const pool = [];
    for (const c of countries) {
      for (let page = 1; page <= 2; page++) {
        const j = await get(`${API}${c ? `country/${c}/` : ""}categories/${cat}?page=${page}`, true); await sleep(800);
        for (const r of (j && j.results) || []) {
          const y = parseInt(r.year, 10);
          if (y >= MIN_YEAR && !seen.has(r.document_id)) pool.push({ r, c });
        }
      }
    }
    // prefer the countries listed first, then popularity; one project per office
    const order = new Map(countries.map((c, i) => [c, i])), offices = new Set();
    pool.sort((a, b) => (order.get(a.c) - order.get(b.c)) || ((b.r.popularity_score || 0) - (a.r.popularity_score || 0)));
    let kept = 0;
    for (const { r } of pool) {
      if (kept >= keep * 2) break;                     // fetch extra; the review step drops the weak ones
      const off = (r.offices || []).map(o => o.name).join(", ");
      if (seen.has(r.document_id) || offices.has(off)) continue;
      const html = await get(r.url.split("?")[0], false); await sleep(1200);
      if (!html) continue;
      const g = parse(html), photos = g.items.filter(i => i.kind === "photo");
      if (photos.length < 8) continue;
      seen.add(r.document_id); offices.add(off); kept++;
      out.push({ id: r.document_id, type, cat, n: r.title, off, y: r.year, loc: r.location, area: r.project_area,
        src: r.url.split("?")[0], credit: g.credit || (r.photographers || []).map(p => "© " + p.name).join(", "),
        meta: r.meta_description, body: g.body, items: g.items });
      process.stderr.write(`${type} ${r.year} ${r.title} · ${r.location} · ${photos.length} photos, ${g.items.length - photos.length} drawings\n`);
    }
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(out.length, "projects →", OUT);
})();
module.exports = { get, parse, sleep, API, MIN_YEAR };
