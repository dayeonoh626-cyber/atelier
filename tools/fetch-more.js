// Adds MORE recent (2021+) ArchDaily projects to tools/recent-raw.json, one category per process:
//   node tools/fetch-more.js <type> <category-slug> <keep> <out.json> <country,country,…>   ("" = worldwide)
// then: node tools/fetch-more.js --merge <out.json…>
// Same rule as fetch-recent.js: official photos are linked with credit, never re-hosted.
const fs = require("fs"), path = require("path");
const RAW = path.join(__dirname, "recent-raw.json");
const { get, parse, sleep, API, MIN_YEAR } = require("./fetch-recent.js");
const A = process.argv.slice(2);
if (A[0] === "--merge") {
  const raw = JSON.parse(fs.readFileSync(RAW, "utf8")), seen = new Set(raw.map(r => String(r.id)));
  for (const f of A.slice(1)) for (const r of JSON.parse(fs.readFileSync(f, "utf8"))) if (!seen.has(String(r.id))) { seen.add(String(r.id)); raw.push(r); }
  fs.writeFileSync(RAW, JSON.stringify(raw, null, 1)); console.log(raw.length, "candidates"); process.exit(0);
}
const [type, cat, keep, outF, cs = ""] = A;
(async () => {
  const have = JSON.parse(fs.readFileSync(RAW, "utf8")), seen = new Set(have.map(r => String(r.id))), offices = new Set(have.map(r => r.off)), out = [];
  const lists = await Promise.all(cs.split(",").map(async c => {
    const j = await get(`${API}${c ? `country/${c}/` : ""}categories/${cat}?page=1`, true);
    return ((j && j.results) || []).filter(r => parseInt(r.year, 10) >= MIN_YEAR);
  }));
  // round-robin over the countries so no single one fills the list
  const pool = []; for (let i = 0; lists.some(l => l[i]); i++) for (const l of lists) if (l[i]) pool.push(l[i]);
  for (const r of pool) {
    if (out.length >= +keep) break;
    const off = (r.offices || []).map(o => o.name).join(", ");
    if (seen.has(String(r.document_id)) || offices.has(off)) continue;
    const html = await get(r.url.split("?")[0], false); await sleep(700);
    if (!html) continue;
    const g = parse(html), photos = g.items.filter(i => i.kind === "photo");
    if (photos.length < 8) continue;
    seen.add(String(r.document_id)); offices.add(off);
    out.push({ id: r.document_id, type, cat, n: r.title, off, y: r.year, loc: r.location, area: r.project_area, src: r.url.split("?")[0],
      credit: g.credit || (r.photographers || []).map(p => "© " + p.name).join(", "), meta: r.meta_description, body: g.body, items: g.items });
    fs.writeFileSync(outF, JSON.stringify(out));
  }
  console.log(cat, out.length, "of", pool.length);
})();
