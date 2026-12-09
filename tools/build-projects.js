// tools/projects-seed.json → js/data-projects.js (window.PROJECTS)
// usage: node tools/build-projects.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "projects-seed.json"), "utf8"));
const ORDER = ["id", "era", "n", "en", "d", "y", "loc", "cc", "lat", "lng", "type", "area", "an", "st", "ar", "t", "pts", "prod", "plan", "planUrl", "img", "rooms", "det", "visit", "wiki"];
const q = v => JSON.stringify(v);
const lines = seed.map(p => {
  const head = [], body = [];
  for (const k of ORDER) {
    if (p[k] === undefined || p[k] === null || p[k] === "") continue;
    const s = `${k}:${q(p[k])}`;
    (["t", "pts", "prod", "plan", "planUrl", "img", "rooms", "det", "visit", "wiki"].includes(k) ? body : head).push(s);
  }
  return "{" + head.join(",") + ",\n" + body.join(",\n") + "}";
});
const out = "// 레퍼런스 프로젝트: 실제 주거·인테리어 사례 (평면도 + 실내 사진, 모두 Wikimedia Commons 자유 라이선스)\n" +
  "// era: classic|recent · planUrl: 자유 라이선스 평면이 없는 최근 프로젝트의 공식 도면 페이지(\"도면 보기\" 외부 링크)\n" +
  "// 생성: node tools/build-projects.js (원본: tools/projects-seed.json). 이미지 경로는 upload.wikimedia.org/wikipedia/commons/ 이하.\n" +
  "window.PROJECTS=[\n" + lines.join(",\n") + "\n];\n";
fs.writeFileSync(path.join(root, "js", "data-projects.js"), out);
console.log("wrote", seed.length, "projects");
