// 수집한 이미지의 500px 썸네일을 미리 한 번씩 요청해 Wikimedia 캐시에 생성해 둔다(첫 방문 때 429 방지).
// usage: node warm-thumbs.js <refs.js> [<refs.js> ...]   — 천천히(초당 1건 미만) 돌린다
const CU = "https://upload.wikimedia.org/wikipedia/commons/thumb/";
const paths = [];
for (const f of process.argv.slice(2)) { global.window = {}; require(require("path").resolve(f)); for (const v of Object.values(window.REFS)) v.i.forEach(x => paths.push(x[0])); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let ok = 0, fail = 0;
  for (const [k, p] of [...new Set(paths)].entries()) {
    const n = p.split("/").pop(), url = `${CU}${p}/500px-${n}`;
    for (let t = 0; t < 4; t++) {
      const r = await fetch(url, { headers: { "User-Agent": "StudyAppRefs/2.0 (educational, non-commercial)" } }).catch(() => null);
      if (r && r.ok) { ok++; await r.arrayBuffer(); break; }
      if (t === 3) fail++;
      await sleep(r && r.status === 429 ? 15000 * (t + 1) : 3000);
    }
    await sleep(900);
    if (k % 200 === 0) console.log("warm", k, "/", paths.length, "ok", ok, "fail", fail);
  }
  console.log("done ok", ok, "fail", fail);
})();
