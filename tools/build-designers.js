// js/data-designers.js 생성: 텍스트(designers-text*.js) + 작품 이미지(designers-works-resolved.json) + 영상(designers-videos.json)
// usage: node tools/build-designers.js
const fs = require("fs"), path = require("path");
const T = p => path.join(__dirname, p);
const text = [...require(T("designers-text.js")), ...require(T("designers-text2.js"))];
const works = JSON.parse(fs.readFileSync(T("designers-works-resolved.json"), "utf8"));
const vids = JSON.parse(fs.readFileSync(T("designers-videos.json"), "utf8"));   // {id:[[vid,title,channel]]}
const sum = Object.assign({}, ...["designers-vsum1.json", "designers-vsum2.json"].map(f => JSON.parse(fs.readFileSync(T(f), "utf8"))));
const ORDER = JSON.parse(fs.readFileSync(T("designers-seed.json"), "utf8")).map(r => r[0]);
const ST = new Set("scandi japandi mcm bauhaus wien biedermeier deco nouveau minimal industrial wabi hanok medit paris country farm brutal memphis maxi boho coastal gustav alpine baroque neoclass organic regency contemporary altbau italian spaceage destijl shaker arts".split(" "));
// 작품 이미지를 Commons에서 확인할 수 없는 해외 현역 디자이너는 제외(한국 디자이너는 영상·텍스트로 유지)
const SKIP = new Set(["vanduysen", "wearstler", "mahdavi", "toogood"]);
// dom: a=건축가, g=작가(아트), int=인테리어·가구·조명·텍스타일
const A = "lecorbusier mies loos aalto saarinen barragan scarpa ando pawson zumthor hadid kimchungup kimswoogeun seunghsang choiwook rietveld".split(" ");
const G = "noguchi bertoia".split(" ");
const dom = id => A.includes(id) ? "a" : G.includes(id) ? "g" : "int";
const out = [], warn = [];
for (const id of ORDER) {
  const d = text.find(x => x.id === id); if (!d || SKIP.has(id)) continue;
  const w = works[id] || [];
  const v = (vids[id] || []).slice(0, 8).map(([k, t, ch]) => [k, t, ch, sum[k] || ""]);
  if (!v.length && !w.length) { warn.push(id + ": no media"); continue; }
  v.forEach(x => { if (!x[3]) warn.push(id + ": no summary " + x[0]); });
  (d.st || []).forEach(s => { if (!ST.has(s)) warn.push(id + ": bad st " + s); });
  if (w.length < 6) warn.push(id + ": works " + w.length);
  out.push({ ...d, dom: dom(id), works: w, vid: v });
}
const head = "// 디자이너 작품·영상 — tools/build-designers.js 로 생성. works=[Commons 경로, 캡션], vid=[YouTube id, 원제, 채널, 한 줄 요약]\n";
fs.writeFileSync(path.join(__dirname, "..", "js", "data-designers.js"),
  head + "window.DES=[\n" + out.map(o => JSON.stringify(o)).join(",\n") + "\n];\n");
console.log("designers", out.length, "works", out.reduce((a, o) => a + o.works.length, 0), "videos", out.reduce((a, o) => a + o.vid.length, 0));
if (warn.length) console.log("warn:", warn.join(" | "));
