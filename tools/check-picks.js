// usage: node tools/check-picks.js <outdir> [id,id] [--plans-only]
// tools/projects-picks.txt 를 읽어 각 이미지의 330px 썸네일을 <outdir>/<id>/ 에 받음 (육안 검증용)
// 형식:  #id  /  P|파일명|캡션  /  I|파일명|캡션[|방id[|볼 점]]  /  R|파일명|캡션|방id (방 단위 도면)  /  D|파일명|캡션|볼 점 (디테일)
const fs = require("fs"), path = require("path"), cpath = require("./cpath");
const [, , dir, only, flag] = process.argv;
const UA = { "User-Agent": "AtelierStudyApp/1.0 (personal study app)" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function parse() {
  const out = {}; let cur = null;
  for (const l of fs.readFileSync(path.join(__dirname, "projects-picks.txt"), "utf8").split(/\r?\n/)) {
    if (l.startsWith("# ")) continue;
    if (l.startsWith("#")) { cur = l.slice(1).trim(); out[cur] = []; }
    else if (/^[PIRD]\|/.test(l) && cur) { const [k, f, c, r, x] = l.split("|"); out[cur].push({ k, f: f.trim(), c: (c || "").trim(), r: (r || "").trim(), x: (x || "").trim() }); }
  }
  return out;
}
module.exports = parse;
if (require.main === module) (async () => {
  const picks = parse(); const sel = only && only !== "all" ? only.split(",") : Object.keys(picks);
  for (const id of sel) {
    const d = path.join(dir, id); fs.mkdirSync(d, { recursive: true });
    let n = { P: 0, I: 0 };
    for (const p of picks[id] || []) {
      n[p.k] = n[p.k] || 0; const i = n[p.k]++; if (flag === "--plans-only" && p.k !== "P") continue;
      const cp = cpath(p.f), name = cp.split("/").pop();
      const svg = /\.svg$/i.test(name), tif = /\.tiff?$/i.test(name), pdf = /\.pdf$/i.test(name);
      const url = `https://upload.wikimedia.org/wikipedia/commons/thumb/${cp}/330px-${pdf ? "page1-" : ""}${name}${svg ? ".png" : tif || pdf ? ".jpg" : ""}`;
      const f = path.join(d, `${p.k}${i}_${cp.split("/")[1]}${cp.length % 97}${svg || /\.png$/i.test(name) ? ".png" : ".jpg"}`);
      if (fs.existsSync(f)) continue;
      let ok = false;
      for (let t = 0; t < 10 && !ok; t++) {
        await sleep(1500);
        try {
          const r = await fetch(url, { headers: UA });
          if (r.status === 429 || r.status >= 500) { await sleep(Math.max(+(r.headers.get("retry-after") || 0) * 1000, 8000 * (t + 1))); continue; }
          if (!r.ok) { console.log("FAIL", r.status, id, p.k + i, p.f); break; }
          fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); ok = true;
        } catch (e) { await sleep(2000); }
      }
      if (!ok && !fs.existsSync(f)) console.log("MISS", id, p.k + i, p.f.slice(0, 60));
    }
  }
  console.log("done");
})();
