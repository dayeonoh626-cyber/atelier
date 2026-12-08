// Re-verify the TikTok seed and refresh titles + thumbnails (TikTok cover URLs expire).
// Node 22+, no dependencies. usage: node tools/fetch-tiktok.js
// TikTok's oEmbed now answers 200 with only a player iframe, even for ids that do not exist,
// so existence is checked on the public video page (webapp.video-detail statusCode 0).
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SEED = JSON.parse(fs.readFileSync(path.join(__dirname, "tiktok-seed.json"), "utf8"));
const OUT = path.join(ROOT, "data", "tiktok.json");
const UA = "AtelierStudyApp/1.0 (personal study app)";
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url, json) {
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" }, signal: AbortSignal.timeout(20000) });
      if (r.status === 429) { await sleep(5000 * (t + 1)); continue; }
      if (!r.ok) return { status: r.status };
      return { status: 200, body: json ? await r.json() : await r.text() };
    } catch { await sleep(2000); }
  }
  return { status: 0 };
}

function detail(html) {
  const m = (html || "").match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return null;
  try {
    const d = JSON.parse(m[1]).__DEFAULT_SCOPE__["webapp.video-detail"];
    return { code: d.statusCode, s: d.itemInfo?.itemStruct };
  } catch { return null; }
}
const title = desc => (desc || "").replace(/\s+/g, " ").trim().replace(/(\s#[^\s#]+)+\s*$/, "").trim().slice(0, 200);

(async () => {
  const items = [], dropped = [];
  for (const v of SEED) {
    const oe = await get("https://www.tiktok.com/oembed?url=" + encodeURIComponent(v.url), true);
    await sleep(1000);
    if (oe.status !== 200 || !oe.body?.html) { dropped.push(`${v.id} oembed ${oe.status}`); continue; }
    const page = await get(v.url, false);
    await sleep(1000);
    const d = detail(page.body);
    if (d && d.code !== 0) { dropped.push(`${v.id} status ${d.code}`); continue; }
    const s = d?.s;
    if (s && (s.privateItem || s.secret || s.isProhibited || s.takeDown)) { dropped.push(`${v.id} private`); continue; }
    items.push({
      id: v.id,
      t: title(s?.desc || oe.body.title) || v.t || "",
      author: s?.author?.uniqueId || oe.body.author_unique_id || v.author,
      url: v.url,
      thumb: s?.video?.originCover || s?.video?.cover || oe.body.thumbnail_url || "",
      topic: v.topic,
      kind: "tiktok",
    });
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ updated: Math.floor(Date.now() / 1000), items }));
  const by = {}; for (const a of items) by[a.topic] = (by[a.topic] || 0) + 1;
  console.log(`tiktok: ${items.length}/${SEED.length}`, JSON.stringify(by), `no-thumb ${items.filter(a => !a.thumb).length}`);
  if (dropped.length) console.log("dropped:", dropped.join(", "));
})();
