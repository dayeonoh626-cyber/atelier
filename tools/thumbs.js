// usage: node tools/thumbs.js <list.txt> <outdir> [px]
// list.txt: one line per image "label<TAB>commons/path"; downloads thumbs as <label>.jpg/png
const fs = require("fs"), path = require("path");
const [, , list, dir, px = "330"] = process.argv;
const UA = { "User-Agent": "AtelierStudyApp/1.0 (personal study app)" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(dir, { recursive: true });
(async () => {
  for (const line of fs.readFileSync(list, "utf8").split(/\r?\n/).filter(Boolean)) {
    const [label, p] = line.split("\t");
    const name = p.split("/").pop();
    const svg = /\.svg$/i.test(name), tif = /\.tiff?$/i.test(name);
    const url = `https://upload.wikimedia.org/wikipedia/commons/thumb/${p}/${px}px-${name}${svg ? ".png" : tif ? ".jpg" : ""}`;
    const ext = svg || /\.png$/i.test(name) ? ".png" : ".jpg";
    const f = path.join(dir, label + ext);
    if (fs.existsSync(f)) continue;
    let ok = false;
    for (let t = 0; t < 5 && !ok; t++) {
      await sleep(550);
      try {
        const r = await fetch(url, { headers: UA });
        if (r.status === 429 || r.status >= 500) { await sleep(3000 * (t + 1)); continue; }
        if (!r.ok) { console.log("FAIL", r.status, label); break; }
        fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); ok = true;
      } catch (e) { await sleep(2000); }
    }
  }
})();
