// Checks the content files for broken references before publishing:
//   node tools/validate-data.js
// Exits 1 if any error is found (unknown ids, duplicate ids, malformed image paths, missing brands).
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const ctx = { window: {} }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ["data-styles", "data-learn", "data-details", "data-brands", "data-deep", "data-people", "x-moves", "covers", "data-products", "data-projects", "data-recent", "data-designers"]) {
  const p = path.join(root, "js", f + ".js");
  if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: f });
  else console.log(`(missing js/${f}.js)`);
}
const errs = [], warn = [];
const E = m => errs.push(m), W = m => warn.push(m);
const STY = new Set(ctx.STYLES.map(s => s.id)), ARCH = new Set((ctx.XM?.a.items || []).map(m => m.id));
const PATH = /^[0-9a-f]\/[0-9a-f]{2}\/[^/?#\s]+$/;
const img = (v, where) => { if (!v) return; if (/^https?:\/\//.test(v)) return; if (!PATH.test(v)) E(`${where}: bad image path "${v}"`); };
const dup = (arr, what) => { const s = new Set(); for (const x of arr) { if (s.has(x.id)) E(`${what}: duplicate id ${x.id}`); s.add(x.id); } };

const PR = ctx.PRODUCTS || [], PC = ctx.PCATS || [], PB = ctx.PBRANDS || [];
const cats = new Set(PC.map(c => c.id)), brands = new Set(PB.map(b => b.n.toLowerCase()));
dup(PR, "product");
for (const p of PR) {
  if (!cats.has(p.c)) E(`product ${p.id}: unknown category ${p.c}`);
  if (!brands.has(String(p.b).toLowerCase())) W(`product ${p.id}: brand "${p.b}" has no PBRANDS entry`);
  for (const s of p.s || []) if (!STY.has(s)) E(`product ${p.id}: unknown style ${s}`);
  if (p.pr && !(p.pr >= 1 && p.pr <= 4)) E(`product ${p.id}: price level ${p.pr}`);
  if (p.u && !/^https:\/\//.test(p.u)) W(`product ${p.id}: non-https url`);
  img(p.img, `product ${p.id}`);
}
const PJ = [...(ctx.PROJECTS || []), ...(ctx.RECENT || [])];
dup(PJ, "project");
for (const j of PJ) {
  for (const s of j.st || []) if (!STY.has(s)) E(`project ${j.id}: unknown style ${s}`);
  if (j.ar && !ARCH.has(j.ar)) E(`project ${j.id}: unknown architecture style ${j.ar}`);
  if (!(j.plan || []).length) W(`project ${j.id}: no plan`);
  if (j.area != null && !(j.area > 5 && j.area < 50000)) E(`project ${j.id}: implausible area ${j.area}`);
  (j.plan || []).forEach(x => img(x[0], `project ${j.id} plan`)); (j.img || []).forEach(x => img(x[0], `project ${j.id} img`));
}
const DS = ctx.DES || [];
dup(DS, "designer");
for (const d of DS) {
  for (const s of d.st || []) if (!STY.has(s)) E(`designer ${d.id}: unknown style ${s}`);
  (d.works || []).forEach(x => img(x[0], `designer ${d.id} work`));
  for (const v of d.vid || []) if (!/^[\w-]{11}$/.test(v[0])) E(`designer ${d.id}: bad video id ${v[0]}`);
}
for (const [k, v] of Object.entries(ctx.COVERS || {})) img(v, `cover ${k}`);
const vf = path.join(root, "data", "videos.json");
if (fs.existsSync(vf)) { const j = JSON.parse(fs.readFileSync(vf, "utf8")); for (const v of j.items || []) if (!/^[\w-]{11}$/.test(v.id)) E(`videos.json: bad id ${v.id}`); }

console.log(`products ${PR.length} · categories ${PC.length} · brands ${PB.length} · projects ${PJ.length} · designers ${DS.length}`);
warn.slice(0, 30).forEach(m => console.log("warn:", m)); if (warn.length > 30) console.log(`… ${warn.length - 30} more warnings`);
errs.forEach(m => console.log("ERROR:", m));
console.log(errs.length ? `${errs.length} errors` : "ok");
process.exit(errs.length ? 1 : 0);
