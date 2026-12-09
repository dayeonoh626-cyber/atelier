// 빠른 Commons 탐색: node tools/scout.js <queries.txt> <out.json>
// queries.txt 각 줄 "id|검색어" → 파일 이름·크기 목록(실내/평면 키워드 우선)
const fs = require("fs");
const [, , qf, out] = process.argv;
const UA = { "User-Agent": "AtelierStudyApp/1.0 (personal study app)" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function api(params) {
  const url = "https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ format: "json", formatversion: "2", ...params });
  for (let t = 0; t < 8; t++) {
    await sleep(1000);
    try {
      const r = await fetch(url, { headers: UA }); const txt = await r.text();
      if (r.status === 200 && txt.startsWith("{")) return JSON.parse(txt);
      await sleep(Math.max(+(r.headers.get("retry-after") || 0) * 1000, 10000 * (t + 1)));
    } catch (e) { await sleep(5000); }
  }
  return {};
}
(async () => {
  const res = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : {};
  for (const line of fs.readFileSync(qf, "utf8").split(/\r?\n/).filter(Boolean)) {
    const [id, q] = line.split("|");
    if (res[id + "|" + q]) continue;
    const j = await api({ action: "query", generator: "search", gsrsearch: q, gsrnamespace: "6", gsrlimit: "50", prop: "imageinfo", iiprop: "size" });
    const rows = (j.query?.pages || []).sort((a, b) => a.index - b.index).filter(p => p.imageinfo).map(p => [p.title.slice(5), p.imageinfo[0].width, p.imageinfo[0].height]);
    res[id + "|" + q] = rows;
    fs.writeFileSync(out, JSON.stringify(res));
    const intr = rows.filter(r => /interior|innen|wohnung|apartment|room|kitchen|living|bath|bed|stair|plan|grundriss/i.test(r[0]));
    console.log(id, rows.length, "int/plan:", intr.length, "|", intr.slice(0, 4).map(r => r[0].slice(0, 50)).join(" ; "));
  }
})();
