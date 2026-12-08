// usage: node tools/review.js <media.json> <id> <kind:plans|inter|ext> [max] [listOut]
// prints compact candidate list; optionally writes thumbs list "id-kind-NN<TAB>path"
const fs = require("fs");
const [, , mf, id, kind = "plans", max = "20", listOut] = process.argv;
const r = JSON.parse(fs.readFileSync(mf, "utf8"))[id];
if (!r) { console.log("no", id); process.exit(); }
const SP = /(^|[_ (-])plans?([_ .,)-]|$)|grundriss|plattegrond|planta|pianta|floor.?plan|schnitt|section|coupe|pohja|půdorys|axonom|isometr|(^|[_ |])drawings?|도면|평면|平面/i;
const pool = kind === "plans" ? [...r.plans, ...r.inter, ...r.ext].filter(x => SP.test(decodeURIComponent(x[0].split("/").pop()) + " " + x[3]) && !/photo|exterior|interior|view|elevation/i.test(decodeURIComponent(x[0].split("/").pop()))) : r[kind];
const rows = pool.filter(x => kind === "plans" ? x[1] >= 400 : x[1] >= 800).slice(0, +max);
const lines = [];
rows.forEach((x, i) => {
  const n = String(i).padStart(2, "0");
  console.log(n, decodeURIComponent(x[0].split("/").pop()).slice(0, 70), x[1] + "x" + x[2], "|", x[3].slice(0, 40));
  lines.push(`${id}-${kind[0]}${n}\t${x[0]}`);
});
if (listOut) fs.appendFileSync(listOut, lines.join("\n") + "\n");
