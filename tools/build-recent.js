// tools/recent-raw.json (fetch-recent.js) + tools/recent-text.json (Korean text, picked projects) → js/data-recent.js
// Official ArchDaily photos are hotlinked with photographer credit and a link to the project page.
const fs = require("fs"), path = require("path");
const R = require("./recent-raw.json"), T = require("./recent-text.json");
const CC = { "South Korea": "KR", Germany: "DE", Austria: "AT", Japan: "JP", Mexico: "MX", Denmark: "DK" };
const MAIN = { 아파트: "공간 전체", 단독: "공간 전체", 다세대: "공간 전체", 카페: "홀 · 좌석", 매장: "매장", 쇼룸: "매장", 바: "바", 뮤지엄: "전시 · 공용 공간", 미술관: "전시 · 공용 공간" };
const DRAW = { "floor-plan": "평면도", plan: "평면도", section: "단면도", axonometric: "액소노메트릭", elevation: "입면도", diagram: "다이어그램", isometric: "아이소메트릭", detail: "상세도" };
const EN = { "공간 전체": "Whole space", 거실: "Living room", 주방: "Kitchen", 다이닝: "Dining", 침실: "Bedroom", 욕실: "Bathroom", 드레스룸: "Closet", "서재·작업실": "Study", "현관·복도": "Hall", 계단: "Stairs", "바·카운터": "Bar", 전시실: "Gallery", "테라스·정원": "Terrace", 외관: "Exterior", "홀 · 좌석": "Seating", 매장: "Shop floor", 바: "Bar", "전시 · 공용 공간": "Galleries & public" };

const out = [];
for (const [id, t] of Object.entries(T)) {
  const r = R.find(x => x.id === id); if (!r) { console.warn("missing", id); continue; }
  const by = r.credit ? `${r.credit.replace(/^©\s*/, "Photo: ")} / ArchDaily` : "ArchDaily";
  const photos = r.items.filter(i => i.kind === "photo"), draws = r.items.filter(i => i.kind === "plan");
  const main = Object.entries(MAIN).find(([k]) => t.type.includes(k))?.[1] || "공간 전체";
  const roomOf = i => i.room || (/Exterior/.test(i.tags) ? "외관" : main);
  const order = [main, "거실", "주방", "다이닝", "침실", "드레스룸", "욕실", "서재·작업실", "바·카운터", "전시실", "현관·복도", "계단", "테라스·정원", "외관"];
  const groups = new Map();
  for (const i of photos) { const k = roomOf(i); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); }
  const rooms = [...groups.entries()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
    .map(([n, xs]) => ({ id: (EN[n] || n).toLowerCase().replace(/[^a-z]+/g, "-"), n, en: EN[n] || "", img: xs.slice(0, 10).map(i => [i.u, n, i.tags.replace(/Interior Photography,?\s*|Exterior Photography,?\s*/g, "").trim(), by]) }));
  const area = parseFloat(r.area) || undefined;
  const [name, office] = r.n.split(" / ");
  out.push({
    id: "ad" + id, n: t.n, en: name.trim(), d: (office || r.off).trim(), y: String(r.y), loc: r.loc.trim(), cc: CC[r.loc.split(",").pop().trim()] || "",
    type: t.type, era: "recent", st: t.st, ar: undefined, area, t: t.t, pts: t.pts, src: r.src,
    plan: draws.map(i => [i.u, DRAW[i.draw] || "도면", "", "Drawing: " + (office || r.off).trim() + " / ArchDaily"]),
    img: photos.filter(i => roomOf(i) !== "외관").slice(0, 12).map(i => [i.u, i.tags.replace(/Interior Photography,?\s*/g, "").trim(), "", by]),
    rooms,
  });
}
const body = "// 최근 5년(2021–) 레퍼런스: 집·카페·매장·뮤지엄. 생성: tools/build-recent.js (원본: tools/recent-raw.json, 글: tools/recent-text.json)\n" +
  "// 사진·도면은 ArchDaily 공식 이미지를 출처·사진가 표기와 함께 링크로 보여줘요(재호스팅하지 않음).\nwindow.RECENT = " + JSON.stringify(out) + ";\n";
fs.writeFileSync(path.join(__dirname, "../js/data-recent.js"), body);
console.log(out.length, "projects,", out.reduce((a, p) => a + p.rooms.length, 0), "rooms,", out.reduce((a, p) => a + p.rooms.reduce((b, r) => b + r.img.length, 0), 0), "room photos,", out.reduce((a, p) => a + p.plan.length, 0), "drawings");
