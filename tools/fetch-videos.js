// Watch 피드: tools/channels.json 의 YouTube 채널 RSS → data/videos.json
// usage: node tools/fetch-videos.js   (Node 18+, 의존성 없음 · GitHub Action 에서 주기 실행)
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const CH = JSON.parse(fs.readFileSync(path.join(__dirname, "channels.json"), "utf8"));
const OUT = path.join(ROOT, "data", "videos.json");
const UA = { "User-Agent": "AtelierStudyApp/1.0 (personal study app)" };
const MAX_PER_CHANNEL = 15;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'" };
const unesc = s => (s || "").replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
  if (e[0] === "#") { const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return isNaN(n) ? m : String.fromCodePoint(n); }
  return ENT[e] ?? m;
});
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`)); return m ? unesc(m[1].trim()) : ""; };
const attr = (xml, name, a) => { const m = xml.match(new RegExp(`<${name}\\s[^>]*${a}="([^"]*)"`)); return m ? unesc(m[1]) : ""; };

// 설명의 첫 문단만: 링크·해시태그·스폰서/구독 안내 제거, 220자 이내
function cleanDesc(s) {
  const paras = (s || "").replace(/\r/g, "").split(/\n\s*\n/);
  for (let p of paras) {
    p = p.replace(/https?:\/\/\S+/g, "").replace(/(^|\s)#[\p{L}\p{N}_]+/gu, " ").replace(/(^|\s)@[\w.]+/g, " ")
      .split("\n").filter(l => !/(subscribe|구독|follow us|sponsor|협찬|instagram|facebook|tiktok|newsletter|▶|►|👉)/i.test(l)).join(" ")
      .replace(/\s+/g, " ").trim();
    if (p.length < 25) continue;
    if (p.length > 220) p = p.slice(0, 219).replace(/\s+\S*$/, "").replace(/[,.;:–-]+$/, "") + "…";
    return p;
  }
  return "";
}

async function get(url) {
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (r.ok) return await r.text();
      if (r.status === 404) return null;
    } catch (e) { /* retry */ }
    await sleep(1500 * (t + 1));
  }
  return null;
}

(async () => {
  const items = [], fails = [];
  for (const c of CH) {
    const xml = await get("https://www.youtube.com/feeds/videos.xml?channel_id=" + c.id);
    await sleep(400);
    if (!xml) { fails.push(c.name); continue; }
    const entries = xml.split("<entry>").slice(1, MAX_PER_CHANNEL + 1);
    for (const e of entries) {
      const id = tag(e, "yt:videoId"); if (!id) continue;
      const link = attr(e, "link", "href");
      const ts = Math.floor(Date.parse(tag(e, "published")) / 1000) || 0;
      items.push({
        id, t: tag(e, "title"), ch: c.name, topic: c.topic, lang: c.lang, ts,
        kind: link.includes("/shorts/") ? "short" : "video",
        views: +attr(e, "media:statistics", "views") || 0,
        d: cleanDesc(tag(e, "media:description")),
      });
    }
  }
  items.sort((a, b) => b.ts - a.ts);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ updated: Math.floor(Date.now() / 1000), items }));
  console.log(`videos.json: ${items.length} items from ${CH.length - fails.length}/${CH.length} channels` + (fails.length ? ` · failed: ${fails.join(", ")}` : ""));
  if (fails.length === CH.length) process.exit(1);
})();
