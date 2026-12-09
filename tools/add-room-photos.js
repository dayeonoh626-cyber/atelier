// 방별 사진 추가·태깅: node tools/add-room-photos.js <media.json> <spec.json>
// spec: {id: [[방id, "정규식", 최대개수, "캡션"], ...]}
//  - media.json(find-project-media 결과)에서 정규식에 맞는 파일을 찾아 picks 에 "I|파일|캡션|방id" 로 추가
//  - 이미 picks 에 있는 같은 파일은 방id만 채움
const fs = require("fs"), path = require("path");
const [, , mf, sf] = process.argv;
const M = JSON.parse(fs.readFileSync(mf, "utf8")), SPEC = JSON.parse(fs.readFileSync(sf, "utf8"));
const pf = path.join(__dirname, "projects-picks.txt");
let lines = fs.readFileSync(pf, "utf8").split(/\r?\n/);
const norm = s => s.replace(/_/g, " ");
for (const id in SPEC) {
  const r = M[id]; if (!r) { console.log("no media", id); continue; }
  const names = [...r.plans, ...r.inter, ...r.ext].filter(x => x[1] >= 800).map(x => norm(decodeURIComponent(x[0].split("/").pop())));
  let start = lines.indexOf("#" + id);
  if (start < 0) { lines.push("#" + id); start = lines.length - 1; }
  let end = start + 1; while (end < lines.length && !lines[end].startsWith("#")) end++;
  const block = lines.slice(start + 1, end);
  for (const [room, re, n, cap] of SPEC[id]) {
    const rx = new RegExp(re, "i"); let added = 0;
    for (let i = 0; i < block.length; i++) {
      const p = block[i].split("|");
      if (p[0] === "I" && rx.test(norm(p[1])) && !p[3]) { p[3] = room; p[4] = p[4] || ""; block[i] = p.slice(0, 5).join("|"); added++; }
    }
    for (const nm of names) {
      if (added >= n) break;
      if (!rx.test(nm) || block.some(l => norm(l.split("|")[1] || "") === nm)) continue;
      block.push(`I|${nm}|${cap}|${room}|`); added++;
    }
    if (!added) console.log("none", id, room, re);
  }
  lines.splice(start + 1, end - start - 1, ...block);
}
fs.writeFileSync(pf, lines.join("\n"));
