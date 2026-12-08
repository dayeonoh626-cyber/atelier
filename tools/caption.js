// picks 캡션 일괄 수정: node tools/caption.js <edits.txt>
// edits.txt 각 줄: "파일명 일부 => 새 캡션"   (새 캡션이 "-" 이면 그 줄 삭제)
const fs = require("fs"), path = require("path");
const pf = path.join(__dirname, "projects-picks.txt");
let lines = fs.readFileSync(pf, "utf8").split(/\r?\n/);
for (const e of fs.readFileSync(process.argv[2], "utf8").split(/\r?\n/).filter(x => x.includes(" => "))) {
  const [key, cap] = e.split(" => ").map(s => s.trim());
  const i = lines.findIndex(l => /^[PI]\|/.test(l) && l.split("|")[1].includes(key));
  if (i < 0) { console.log("not found:", key); continue; }
  if (cap === "-") lines.splice(i, 1);
  else { const p = lines[i].split("|"); lines[i] = `${p[0]}|${p[1]}|${cap}`; }
}
fs.writeFileSync(pf, lines.join("\n"));
