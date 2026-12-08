// Re-verify the YouTube Shorts seed via oEmbed and write data/shorts.json (dead/unembeddable ids dropped).
// Node 22+, no dependencies. usage: node tools/fetch-shorts.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SEED = JSON.parse(fs.readFileSync(path.join(__dirname, "shorts-seed.json"), "utf8"));
const OUT = path.join(ROOT, "data", "shorts.json");
const UA = "AtelierStudyApp/1.0 (personal study app)";
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function oembed(id) {
  const url = `https://www.youtube.com/oembed?url=https://www.youtube.com/shorts/${id}&format=json`;
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(15000) });
      if (r.status === 429) { await sleep(5000 * (t + 1)); continue; }
      return r.ok ? { status: 200, j: await r.json() } : { status: r.status };
    } catch { await sleep(2000); }
  }
  return { status: 0 };
}

(async () => {
  const items = [], dropped = [];
  for (const v of SEED) {
    const o = await oembed(v.id);
    await sleep(800);
    // A network failure (status 0) keeps the seed entry; only a real 4xx drops it.
    if (o.status !== 200 && o.status !== 0) { dropped.push(`${v.id} ${o.status}`); continue; }
    items.push({ id: v.id, t: o.j?.title || v.t, ch: o.j?.author_name || v.ch, topic: v.topic, kind: "short" });
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ updated: Math.floor(Date.now() / 1000), items }));
  const by = {}; for (const a of items) by[a.topic] = (by[a.topic] || 0) + 1;
  console.log(`shorts: ${items.length}/${SEED.length}`, JSON.stringify(by));
  if (dropped.length) console.log("dropped:", dropped.join(", "));
})();
