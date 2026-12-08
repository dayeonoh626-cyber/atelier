// usage: node fetch-refs.js <refs.txt> <out.js>
// 각 줄 "id: Wikipedia Title~캡션; ..." → en.wikipedia pageimages(무료 라이선스만) → window.REFS
const fs = require("fs");
const [, , src, out, opt] = process.argv; const NOPPL = opt === "--nopeople";
const PERSON = /\(born \d|\d{4}\s*[\u2013-]\s*\d{4}\)|\b(architect|designer|painter|artist|sculptor|king|queen|monarch|politician|photographer|businessman|businesswoman|engraver|printmaker|illustrator)\b/i;
const rows = fs.readFileSync(src, "utf8").split(/\r?\n/).filter(l => l.includes(":")).map(l => {
  const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).split(";").map(x => x.trim()).filter(Boolean).map(x => x.split("~"))];
});
const titles = [...new Set(rows.flatMap(r => r[1].map(x => x[0])))];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BAD = /(logo|map|flag|coat_of_arms|signature|locator|diagram|plan\b|\.svg$|\.tif$)/i;
(async () => {
  const res = {};
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const url = "https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages|description&piprop=thumbnail|name&pithumbsize=960&pilicense=free&titles=" + encodeURIComponent(batch.join("|"));
    let j;
    for (let t = 0; t < 6; t++) {
      const r = await fetch(url, { headers: { "User-Agent": "StudyAppRefs/1.0 (educational, non-commercial)" } });
      if (r.status === 429 || r.status >= 500) { await sleep(3000 * (t + 1)); continue; }
      j = await r.json(); break;
    }
    if (!j) { console.error("FAILED batch", i); continue; }
    const map = {}; (j.query.normalized || []).forEach(n => map[n.from] = n.to); (j.query.redirects || []).forEach(n => map[n.from] = n.to);
    const pages = Object.values(j.query.pages || {});
    for (const t of batch) {
      let k = t; for (let n = 0; n < 3 && map[k]; n++) k = map[k];
      const p = pages.find(p => p.title === k);
      if (p && p.thumbnail && p.pageimage && !BAD.test(p.pageimage) && !(NOPPL && PERSON.test(p.description || ""))) res[t] = [p.thumbnail.source, p.pageimage];
    }
    await sleep(800);
  }
  const REFS = {}; const miss = [];
  for (const [id, list] of rows) {
    const seen = new Set();
    REFS[id] = list.filter(([t]) => { const r = res[t]; if (!r) { miss.push(id + ":" + t); return false; } if (seen.has(r[1])) return false; seen.add(r[1]); return true; })
      .map(([t, c]) => [res[t][0], res[t][1], c || t, t]);
  }
  fs.writeFileSync(out, "// 레퍼런스 이미지 — Wikipedia 대표 이미지(무료 라이선스) · [src, commons 파일명, 캡션, 위키 문서]\nwindow.REFS=" + JSON.stringify(REFS) + ";\n");
  const cnt = Object.values(REFS).map(a => a.length);
  console.log("titles", titles.length, "found", Object.keys(res).length, "| per item min", Math.min(...cnt), "avg", (cnt.reduce((a, b) => a + b, 0) / cnt.length).toFixed(1));
  console.log("thin:", Object.entries(REFS).filter(([, a]) => a.length < 3).map(([k, a]) => k + "=" + a.length).join(" "));
})();
