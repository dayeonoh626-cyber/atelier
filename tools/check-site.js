// Opens the site in a browser and checks the pages the weekly update touches. ~30 s.
//   node tools/check-site.js [base-url] [screenshot-dir]     default: the local index.html
// Exits 1 on a script error, sideways overflow, missing content, or if the newest weekly issue is not the one in this folder.
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), vm = require("vm");
const base = process.argv[2] || "file://" + path.join(__dirname, "../index.html"), shots = process.argv[3];
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ["data-recent", "data-boards", "data-weekly"]) vm.runInContext(fs.readFileSync(path.join(__dirname, "../js", f + ".js"), "utf8"), ctx);
const W = ctx.WEEKLY[0], bad = [];
(async () => {
  const b = await chromium.launch();
  await Promise.all([1280, 390].map(async w => {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }); p.setDefaultTimeout(15000);
    p.on("pageerror", e => bad.push(`${w} script error: ${e.message}`));
    const need = async (hash, sel, n, name) => {
      await p.goto(base + hash, { waitUntil: "domcontentloaded" }); await p.waitForTimeout(500);
      const got = await p.locator(sel).count(), ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (got < n) bad.push(`${w} ${name}: ${got} of ${n}`); if (ov > 0) bad.push(`${w} ${name}: ${ov}px sideways overflow`);
      if (shots) { await p.waitForTimeout(2500); await p.screenshot({ path: path.join(shots, `${name}-${w}.png`) }); }
      console.log(w, name, got);
    };
    await need("#/", ".wk-bar", 1, "feed");
    await need("#/weekly/" + W.d, ".wk-trends article", W.trends.length, "weekly");
    const t = await p.locator("h1").innerText(); if (t !== W.t) bad.push(`${w} newest issue shows "${t}"`);
    for (const [s, n] of [[".jcard", W.ref.length], [".wk-board", W.boards.length]]) { const c = await p.locator(s).count(); if (c !== n) bad.push(`${w} weekly ${s}: ${c} of ${n}`); }
    if (shots) { await p.evaluate(() => document.querySelector(".wk-boards")?.scrollIntoView()); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(shots, `weekly2-${w}.png`) }); }
    await need("#/ref", "#refGrid > *", 36, "ref");
    await need("#/ref/all/all/all/" + encodeURIComponent("glass block"), "#refGrid > *", 3, "ref-search");
    await need("#/ref/all/all/all/" + encodeURIComponent("해외 트렌드"), "#refGrid > *", 36, "ref-keyword");
    await need("#/mood", ".mbr", ctx.BOARDS.length, "mood");
    const tx = await p.evaluate(async () => {
      const u = [...new Set([...document.querySelectorAll(".mb-board .cut, .mbr-m img")].map(i => i.src))];
      const ok = await Promise.all(u.map(s => new Promise(f => { const i = new Image(); i.onload = () => f(true); i.onerror = () => f(false); i.src = s; })));
      return [u.length, ok.filter(x => !x).length]; });
    if (!tx[0] || tx[1]) bad.push(`${w} material swatches: ${tx[1]} of ${tx[0]} did not load`);
    console.log(w, "swatches", tx[0]);
    await need("#/mood/mine", ".mb-head", 1, "mine");
    if (W.ref[0]) await need("#/project/" + W.ref[0], ".gal", 6, "project");
    if (W.boards.length) { const id = W.boards[W.boards.length - 1], g = ctx.BOARDS.find(x => x.p === id).g;
      await need(`#/mood/ref/${encodeURIComponent(g)}/${id}`, "#b-" + id, 1, "board-link"); }
  }));
  await b.close(); bad.forEach(x => console.log("ERROR", x)); console.log(bad.length ? `${bad.length} problems` : "ok"); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log("ERROR", e.message); process.exit(1); });
