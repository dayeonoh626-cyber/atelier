// Commons 파일명 → upload 경로("a/ab/Name.jpg", URL 인코딩)  (MD5 해시 규칙)
// require("./cpath")(name)  또는  node tools/cpath.js "File name.jpg"
const crypto = require("crypto");
function cpath(name) {
  const n = name.replace(/^File:/, "").trim().replace(/ /g, "_");
  const n2 = n.charAt(0).toUpperCase() + n.slice(1);
  const h = crypto.createHash("md5").update(n2, "utf8").digest("hex");
  const enc = encodeURIComponent(n2).replace(/[()!*']/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  return `${h[0]}/${h.slice(0, 2)}/${enc}`;
}
module.exports = cpath;
if (require.main === module) console.log(cpath(process.argv[2]));
