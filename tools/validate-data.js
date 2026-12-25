// Checks the content files for broken references before publishing:
//   node tools/validate-data.js
// Exits 1 if any error is found (unknown ids, duplicate ids, malformed image paths, missing brands).
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const ctx = { window: {} }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ["data-styles", "data-learn", "data-details", "data-brands", "data-deep", "data-people", "x-moves", "covers", "data-products", "data-projects", "data-recent", "data-designers", "data-sites", "data-boards", "data-textures", "data-cutouts", "data-weekly"]) {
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
// weekly issues, sites, brands, reference boards
const ids = new Set(PJ.map(j => j.id)), bset = new Set((ctx.BOARDS || []).map(b => b.p)), sites = (ctx.SITES || []).flatMap(g => g[2]), bn = new Set((ctx.BRANDS || []).map(b => b[0]));
const twice = (a, what) => a.filter((x, i) => a.indexOf(x) !== i).forEach(x => E(`${what} listed twice: ${x}`));
twice(sites.map(s => s[1].replace(/\/$/, "")), "site url"); twice((ctx.BRANDS || []).map(b => b[0]), "brand");
for (const s of sites) if (!/^https?:\/\//.test(s[1]) || !s[2]) E(`site ${s[0]}: url or description missing`);
for (const b of ctx.BRANDS || []) if (!(ctx.BRAND_CATS || []).includes(b[1]) || !/^https?:\/\//.test(b[5])) E(`brand ${b[0]}: category or url`);
for (const b of ctx.BOARDS || []) if (!ids.has(b.p) || b.det.length !== 2 || b.real.length < 4 || b.chips.length !== 3 || b.pal.length !== 5) E(`board ${b.p}: incomplete`);
const tex = new Set((ctx.TEXTURES || []).map(t => t.id)), mat = ctx.MAT_TEX || {};
for (const t of tex) if (!fs.existsSync(path.join(root, "data/tx", t + ".jpg"))) E(`texture ${t}: no image`);
const cuts = ctx.CUTS || {};
for (const t of tex) if (!cuts[t]) E(`texture ${t}: no collage piece (tools/build-cutouts.py)`);
for (const t of [...Object.keys(cuts), ...Object.keys(ctx.PROPS || {})]) if (!cuts[t] || !fs.existsSync(path.join(root, "data/cut", t + ".webp"))) E(`collage piece ${t}: no image`);
for (const [k, v] of Object.entries(mat)) if (v && !tex.has(v)) E(`material ${k}: unknown texture ${v}`);
for (const b of ctx.BOARDS || []) {
  for (const m of b.m) if (!(m in mat)) E(`board ${b.p}: material "${m}" has no texture (MAT_TEX in tools/build-textures.py)`);
  if (b.m.filter(m => mat[m]).length < 2) E(`board ${b.p}: fewer than 2 material swatches`);
}
const WK = ctx.WEEKLY || []; twice(WK.map(w => w.d), "weekly issue");
WK.forEach((w, i) => { if (!/^\d{4}-\d\d-\d\d$/.test(w.d) || (i && w.d >= WK[i - 1].d)) E(`weekly ${w.d}: date format or order (newest first)`);
  if (!w.trends.length) E(`weekly ${w.d}: no trends`);
  for (const t of w.trends) if (!t.t || !t.d || !(t.src || []).length || t.src.some(s => !/^https:\/\//.test(s[1]))) E(`weekly ${w.d}: "${t.t}" needs text and an https source`);
  for (const x of w.ref) if (!ids.has(x)) E(`weekly ${w.d}: unknown project ${x}`); for (const x of w.boards) if (!bset.has(x)) E(`weekly ${w.d}: no board ${x}`);
  for (const x of w.sites) if (!sites.some(s => s[0] === x)) E(`weekly ${w.d}: unknown site ${x}`); for (const x of w.brands) if (!bn.has(x)) E(`weekly ${w.d}: unknown brand ${x}`); });
const vf = path.join(root, "data", "videos.json");
if (fs.existsSync(vf)) { const j = JSON.parse(fs.readFileSync(vf, "utf8")); for (const v of j.items || []) if (!/^[\w-]{11}$/.test(v.id)) E(`videos.json: bad id ${v.id}`); }

console.log(`products ${PR.length} · categories ${PC.length} · brands ${PB.length} · projects ${PJ.length} · designers ${DS.length}`);
warn.slice(0, 30).forEach(m => console.log("warn:", m)); if (warn.length > 30) console.log(`… ${warn.length - 30} more warnings`);
errs.forEach(m => console.log("ERROR:", m));
console.log(errs.length ? `${errs.length} errors` : "ok");
process.exit(errs.length ? 1 : 0);
