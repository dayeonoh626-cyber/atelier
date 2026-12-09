// projects-text.json + projects-picks.txt + 좌표 → projects-seed.json → (build-projects.js) js/data-projects.js
// usage: node tools/merge-seed.js [coords.json]
//  - era: "classic"(기본) | "recent". recent 는 자유 라이선스 평면이 없으면 planUrl(공식 발표 페이지 URL, "도면 보기")로 대신할 수 있음.
//  - 캡션이 "?" 인 사진은 제외(미검증). 평면 1장 이상 + 사진 4장 이상인 프로젝트만 포함.
const fs = require("fs"), path = require("path"), cpath = require("./cpath"), parse = require("./check-picks");
const T = JSON.parse(fs.readFileSync(path.join(__dirname, "projects-text.json"), "utf8"));
const coordsFile = process.argv[2] || path.join(__dirname, "projects-coords.json");
const CO = fs.existsSync(coordsFile) ? JSON.parse(fs.readFileSync(coordsFile, "utf8")) : {};
const picks = parse();
const seed = [], skipped = [];
for (const id of Object.keys(T)) {
  const t = T[id], pk = picks[id] || [];
  const plan = pk.filter(p => p.k === "P" && p.c && p.c !== "?").map(p => [cpath(p.f), p.c]);
  const img = pk.filter(p => p.k === "I" && p.c && p.c !== "?").map(p => [cpath(p.f), p.c]);
  if ((!plan.length && !t.planUrl) || img.length < 4) { skipped.push(`${id}(P${plan.length}/I${img.length})`); continue; }
  const ok = p => p.c && p.c !== "?";
  const I = pk.filter(p => p.k === "I" && ok(p));
  let rooms;
  if (t.rooms) rooms = t.rooms.map(r => {
    const ri = I.filter(p => p.r === r.id).map(p => [cpath(p.f), p.c, p.x || ""]);
    const rp = pk.find(p => p.k === "R" && p.r === r.id && ok(p));
    const o = { id: r.id, n: r.n, en: r.en, area: r.area, plan: rp ? [cpath(rp.f), rp.c] : undefined, t: r.t, img: ri, items: (r.items || []).map(it => ({ ...it, img: it.img && !it.img.includes("/") ? cpath(it.img) : it.img })) };
    for (const k in o) if (o[k] === undefined || (Array.isArray(o[k]) && !o[k].length && k !== "img")) delete o[k];
    return o;
  }).filter(r => r.img.length || (r.items || []).length);
  const det = pk.filter(p => p.k === "D" && ok(p)).map(p => [cpath(p.f), p.c, p.r || ""]);
  const co = CO[id] || [];
  seed.push({ id, era: t.era || "classic", n: t.n, en: t.en, d: t.d, y: t.y, loc: t.loc, cc: t.cc, lat: t.lat ?? co[1] ?? undefined, lng: t.lng ?? co[2] ?? undefined, type: t.type, area: t.area, an: t.an, st: t.st, ar: t.ar, t: t.t, pts: t.pts, prod: t.prod || [], plan, planUrl: t.planUrl, img: img.slice(0, 12), rooms: rooms && rooms.length ? rooms : undefined, det: det.length ? det : undefined, visit: t.visit, wiki: t.wiki });
}
fs.writeFileSync(path.join(__dirname, "projects-seed.json"), JSON.stringify(seed, null, 1));
console.log("seed", seed.length, skipped.length ? "skipped: " + skipped.join(" ") : "");
