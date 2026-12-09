// picks 캡션 일괄 수정: node tools/caption.js <edits.txt>
// edits.txt 각 줄: "파일명 일부 => 새 캡션" (새 캡션이 "-" 이면 그 줄 삭제)
//              또는 "파일명 일부 @ 방id | 볼 점" (방 지정·관찰 포인트; 캡션 유지)
const fs = require("fs"), path = require("path");
const pf = path.join(__dirname, "projects-picks.txt");
let lines = fs.readFileSync(pf, "utf8").split(/\r?\n/);
const find = key => lines.findIndex(l => /^[PIRD]\|/.test(l) && l.split("|")[1].includes(key.trim()));
for (const e of fs.readFileSync(process.argv[2], "utf8").split(/\r?\n/)) {
  if (e.includes(" @ ")) {
    const [key, rest] = e.split(" @ "); const [room, note] = rest.split(" | ").map(x => (x || "").trim());
    const i = find(key); if (i < 0) { console.log("not found:", key); continue; }
    const p = lines[i].split("|"); lines[i] = [p[0], p[1], p[2], room, note || ""].join("|");
  } else if (e.includes(" => ")) {
    const [key, cap] = e.split(" => ").map(s => s.trim());
    const i = find(key); if (i < 0) { console.log("not found:", key); continue; }
    if (cap === "-") lines.splice(i, 1);
    else { const p = lines[i].split("|"); p[2] = cap; lines[i] = p.join("|"); }
  }
}
fs.writeFileSync(pf, lines.join("\n"));
