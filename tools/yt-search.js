// YouTube 검색 후보 수집. usage: node yt-search.js seed.json out.json
const fs = require("fs");
const [, , src, out] = process.argv;
const seed = JSON.parse(fs.readFileSync(src, "utf8"));
const H = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36", "Accept-Language": "en-US,en;q=0.9", Cookie: "CONSENT=YES+1; SOCS=CAI" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const txt = o => o ? (o.simpleText || (o.runs || []).map(r => r.text).join("")) : "";
function walk(o, acc) { if (!o || typeof o !== "object") return; if (o.videoRenderer) acc.push(o.videoRenderer); for (const k in o) walk(o[k], acc); }
async function search(q) {
  for (let t = 0; t < 3; t++) {
    try { const r = await fetch("https://www.youtube.com/results?hl=en&gl=US&search_query=" + encodeURIComponent(q), { headers: H });
      const h = await r.text(); const m = h.match(/var ytInitialData = (\{.*?\});<\/script>/s); if (!m) { await sleep(3000); continue; }
      const acc = []; walk(JSON.parse(m[1]), acc);
      return acc.slice(0, 12).map(v => ({ id: v.videoId, t: txt(v.title), ch: txt(v.ownerText), len: txt(v.lengthText), v: txt(v.viewCountText).replace(/ views?/, "") }));
    } catch (e) { await sleep(3000); }
  }
  return [];
}
(async () => {
  const res = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : {};
  for (const [id, , , qs] of seed) {
    if (res[id]) continue;
    const seen = new Set(), L = [];
    for (const q of qs) { for (const v of await search(q)) if (!seen.has(v.id)) { seen.add(v.id); L.push(v); } await sleep(900); }
    res[id] = L; fs.writeFileSync(out, JSON.stringify(res));
  }
  console.log("done", Object.keys(res).length);
})();
