/* Atelier — model: joins the content files into one graph the pages can query. */
"use strict";
const PRODUCTS_ = window.PRODUCTS || [], PCATS_ = window.PCATS || [], PBRANDS_ = window.PBRANDS || [];
const PROJECTS_ = window.PROJECTS || [], DES_ = window.DES || [];
const XM_ = window.XM || { a: { items: [], groups: [], img: {}, gloss: [] }, g: { items: [], groups: [], img: {}, gloss: [] } };

DETAILS.forEach((d, i) => d.id = "d" + i);
HISTORY.forEach((h, i) => h.id = "h" + i);

// interior style eras (list order, prev/next)
const GROUPS = [["고전 · 역사 양식", ["baroque", "neoclass", "gustav", "biedermeier", "country", "arts", "shaker", "altbau", "paris"]], ["근대 운동 1890–1940", ["nouveau", "wien", "destijl", "bauhaus", "deco", "regency"]], ["미드센추리 · 전후 1940–1980", ["mcm", "scandi", "italian", "spaceage", "brutal", "memphis"]], ["현대 1980–", ["minimal", "industrial", "japandi", "organic", "contemporary", "maxi", "boho", "coastal", "farm"]], ["전통 · 지역", ["hanok", "wabi", "medit", "alpine"]]];
{ const g = new Set(GROUPS.flatMap(x => x[1])); GROUPS[3][1].push(...STYLES.filter(s => !g.has(s.id)).map(s => s.id)); }
const ORDER = GROUPS.flatMap(g => g[1]).filter(id => STYLES.some(s => s.id === id));
const styleById = id => STYLES.find(s => s.id === id);
const groupOf = id => GROUPS.find(g => g[1].includes(id))?.[0] || "";

// one list of "movements" across the three domains, for the feed and search
const COVER = (k, id, dflt) => (window.COVERS || {})[`${k}:${id}`] || dflt;
const MOVES = [
  ...ORDER.map(styleById).map(s => ({ k: "int", id: s.id, n: s.n, en: s.en, era: s.era, g: groupOf(s.id), sum: s.sum, cover: COVER("int", s.id, coverOfStyle(s)), href: `#/style/${s.id}`, pal: s.pal })),
  ...["a", "g"].flatMap(k => XM_[k].items.map(m => ({ k, id: m.id, n: m.n, en: m.en, era: m.era, g: m.g, sum: m.sum, cover: COVER(k, m.id, XM_[k].img[m.id]), href: `#/m/${k}/${m.id}` }))),
];
const moveByKey = (k, id) => MOVES.find(m => m.k === k && m.id === id);

// products + brands
const prodById = Object.fromEntries(PRODUCTS_.map(p => [p.id, p]));
const catById = Object.fromEntries(PCATS_.map(c => [c.id, c]));
const PGROUPS = [...new Set(PCATS_.map(c => c.g))];
const brandRow = n => BRANDS.find(b => b[0].toLowerCase() === String(n).toLowerCase());
const brandInfo = n => PBRANDS_.find(b => b.n.toLowerCase() === String(n).toLowerCase());
const brandAvail = n => (brandInfo(n)?.av || brandRow(n)?.[2] || "").trim();
const prodImg = p => p.img || "";
const prodsOfBrand = n => PRODUCTS_.filter(p => p.b.toLowerCase() === n.toLowerCase());

// people: match by surname tokens ("Charles & Ray Eames" → eames), so products/projects link to designer pages
const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const surnames = en => norm(en).split(/\s*(?:&|,|\band\b|\/)\s*/).map(x => x.trim().split(/\s+/).pop()).filter(x => x && x.length > 2);
const DES_KEYS = DES_.map(d => [d, surnames(d.en)]);
const desOfText = txt => { const t = norm(txt); return DES_KEYS.filter(([, ks]) => ks.some(k => new RegExp(`\\b${k}\\b`).test(t))).map(([d]) => d); };
const desById = id => DES_.find(d => d.id === id);
const prodsOfDes = d => { const ks = surnames(d.en); return PRODUCTS_.filter(p => p.d && ks.some(k => new RegExp(`\\b${k}\\b`).test(norm(p.d)))); };
const projsOfDes = d => { const ks = surnames(d.en); return PROJECTS_.filter(j => ks.some(k => new RegExp(`\\b${k}\\b`).test(norm(j.d)))); };
const projById = id => PROJECTS_.find(j => j.id === id);
// products named in a project's "prod" notes
// a product counts as "in" a project when a room item points at it (pid) or a listed piece names it
const itemIs = (it, p) => it.pid === p.id || (p.n.length > 2 && norm(it.n || "").includes(norm(p.n)));
const prodsInProject = j => PRODUCTS_.filter(p => (p.n.length > 2 && (j.prod || []).some(t => norm(t).includes(norm(p.n)))) || (j.rooms || []).some(r => (r.items || []).some(it => itemIs(it, p))));
const projsWithProd = p => PROJECTS_.filter(j => prodsInProject(j).includes(p));
// where exactly: [{ j, r, it }] for each room that holds the product (r is null for project-level mentions)
const prodSightings = p => PROJECTS_.flatMap(j => {
  const rs = (j.rooms || []).flatMap(r => (r.items || []).filter(it => itemIs(it, p)).map(it => ({ j, r, it })));
  return rs.length ? rs : prodsInProject(j).includes(p) ? [{ j, r: null, it: null }] : [];
});
const projCover = j => j.img?.[0]?.[0] || j.plan?.[0]?.[0];
const desCover = d => d.works?.[0]?.[0];

// videos: designer films (curated) + channel feed (data/videos.json, refreshed by GitHub Actions)
const VIDS = DES_.flatMap(d => (d.vid || []).map(([id, t, ch, ko]) => ({ id, t, ch, ko, des: d.id, kind: "video" })));
// construction how-to videos, each tied to a 시공 디테일 category
const BUILDVIDS = (window.BUILDVID || []).map(([id, t, ch, ko, cat]) => ({ id, t, ch, ko, cat, kind: "video" }));
let VFEED = [];
const vidFind = id => VIDS.find(v => v.id === id) || BUILDVIDS.find(v => v.id === id) || VFEED.find(v => v.id === id) || SHORTS.find(v => v.id === id);
const vthumb = v => `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
const getJSON = f => fetch(f, { cache: "no-cache" }).then(r => r.ok ? r.json() : { items: [] }).catch(() => ({ items: [] }));
const feedReady = getJSON("data/videos.json").then(j => { VFEED = (j.items || []).map(v => ({ ...v, kind: v.kind || "video" })); });
// short-form feeds for the Reel, rebuilt at deploy time (tools/fetch-shorts.js, fetch-tiktok.js, fetch-news.js)
const TOPIC_DOM = { int: "int", a: "a", g: "g", build: "build", interior: "int", design: "int", architecture: "a", art: "g" };
let SHORTS = [], TIKS = [], NEWS = [];
const reelReady = Promise.all([getJSON("data/shorts.json"), getJSON("data/tiktok.json"), getJSON("data/news.json"), feedReady]).then(([s, t, n]) => {
  SHORTS = (s.items || []).map(v => ({ ...v, kind: "short", dom: TOPIC_DOM[v.topic] || "int" }));
  VFEED.filter(v => v.kind === "short" && !SHORTS.some(x => x.id === v.id)).forEach(v => SHORTS.push({ ...v, dom: TOPIC_DOM[v.topic] || "int" }));
  TIKS = (t.items || []).map(v => ({ ...v, kind: "tiktok", dom: TOPIC_DOM[v.topic] || "int" }));
  NEWS = (n.items || []).map(v => ({ ...v, kind: "news", dom: TOPIC_DOM[v.topic] || "int" }));
});
const shortFind = id => SHORTS.find(v => v.id === id), tikFind = id => TIKS.find(v => v.id === id), newsFind = id => NEWS.find(v => v.id === id);

// counts for the masthead
const COUNT = { moves: MOVES.length, products: PRODUCTS_.length, projects: PROJECTS_.length, designers: DES_.length };
