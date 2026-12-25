/* Atelier — 무드보드
   #/mood[/ref/<g>]  참고 무드보드: 실제 공간의 재료·컬러 보드 + 같은 공간의 완성 사진 (js/data-boards.js)
   #/mood/mine       내 무드보드: 저장한 보드 갤러리 (새로 만들기 · 스타일로 시작 · 복제 · 삭제 · 백업/불러오기)
   #/mood/<id>       편집기: 왼쪽 재료함 · 가운데 보드 · 오른쪽 선택 항목/보드 정보, 위 도구 막대
   State: S.mood = { boards: [{ id, n, t, ar, bg, items: [{ id, k, r, x, y, w, h, z }] }], cur }
   k: "p" product id · "i" image (Commons path or URL; crop: [x%, y%, share of width, photo ratio] shows one close-up piece of it) · "c" colour hex · "t" text. x/y/w/h are % of the board. */
S.mood = S.mood || { boards: [], cur: null };
const MB = { tab: "p", q: "", cat: "all", sel: null, undo: [], redo: [], saved: 0 };
const uid = () => Math.random().toString(36).slice(2, 9);
const ARS = { "4:3": [4, 3], "1:1": [1, 1], "4:5": [4, 5], "3:4": [3, 4] };
const GROUNDS = [["white", "흰 회벽"], ["grey", "콘크리트"], ["warm", "따뜻한 미장"], ["sand", "리넨"], ["dark", "짙은 미장"]], groundSrc = g => `data/cut/ground-${g}.jpg`;
const BGS = [["#F7F5F0", "종이"], ["#FFFFFF", "흰색"], ["#E9E4DA", "웜그레이"], ["#D8D2C6", "리넨"], ["#26231F", "차콜"]];
const boardById = id => S.mood.boards.find(x => x.id === id);
const curBoard = () => {
  let b = boardById(S.mood.cur);
  if (!b) { b = S.mood.boards[0] || newBoard("첫 무드보드"); S.mood.cur = b.id; }
  return b;
};
function newBoard(n, items = []) {
  const b = { id: uid(), n, t: Date.now(), ar: "4:3", bg: "#F7F5F0", items };
  S.mood.boards.unshift(b); S.mood.cur = b.id; save(); return b;
}
// item kind "m" = material swatch (id in js/data-textures.js; n = the name printed under it)
const FINISH_CATS = () => PCATS_.filter(c => c.g === "마감재").map(c => c.id);
const TEX = Object.fromEntries((window.TEXTURES || []).map(t => [t.id, t])), texSrc = id => TEX[id] ? `data/tx/${id}.jpg` : cutSrc(id);
const cutSrc = id => window.CUTS?.[id] ? `data/cut/${id}.webp` : "", matName = it => it.n || TEX[it.r]?.n || window.PROPS?.[it.r] || "재질";
const imgOf = it => it.k === "m" ? cutSrc(it.r) || texSrc(it.r) : it.k === "p" ? prodImg(prodById[it.r] || {}) : it.r;
const shown = u => !u ? "" : cpath(u) ? src(u, 640) : u;
const dark = hex => { const h = hex.replace("#", ""); const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); return (r * 299 + g * 587 + b * 114) / 1000 < 110; };

// ── history + saving. Every change is kept in localStorage at once; the status shows when.
const snap = b => JSON.stringify({ items: b.items, bg: b.bg, ar: b.ar, bgi: b.bgi || "" });
function change(b, fn) {
  MB.undo.push(snap(b)); if (MB.undo.length > 60) MB.undo.shift(); MB.redo = [];
  fn(); b.t = Date.now(); save(); MB.saved = Date.now(); mbStatus();
}
function restore(b, from, to) {
  if (!from.length) return; to.push(snap(b)); Object.assign(b, JSON.parse(from.pop())); b.t = Date.now(); save(); MB.saved = Date.now(); MB.sel = null; mbRender();
}
const when = t => { const s = (Date.now() - t) / 1000; return s < 45 ? "방금" : s < 3600 ? `${Math.round(s / 60)}분 전` : s < 86400 ? `${Math.round(s / 3600)}시간 전` : new Date(t).toLocaleDateString("ko-KR"); };
function mbStatus() { const el = $("#mbSaved"); if (el) { el.innerHTML = `${ico("check", 14)} 저장됨 · ${when(MB.saved || curBoard().t)}`; el.classList.remove("pulse"); void el.offsetWidth; el.classList.add("pulse"); } }

// default size per kind; new items cascade so they never land exactly on top of each other
function addItem(k, r, at) {
  const b = curBoard(), n = b.items.length, [aw, ah] = ARS[b.ar || "4:3"];
  const base = { p: [22, 22 * aw / ah], i: [32, 24 * aw / ah], c: [10, 10 * aw / ah], m: [30, 30 / (window.CUTS?.[r] || 1) * aw / ah], t: [28, 9] }[k];
  if (k === "m" && base[1] > 46) { base[0] *= 46 / base[1]; base[1] = 46; }
  const it = { id: uid(), k, r, w: base[0], h: Math.min(60, base[1]), z: Math.max(0, ...b.items.map(i => i.z)) + 1 };
  it.x = at ? Math.max(0, Math.min(100 - it.w, at[0] - it.w / 2)) : 5 + (n * 8) % 58;
  it.y = at ? Math.max(0, Math.min(100 - it.h, at[1] - it.h / 2)) : 6 + (n * 11) % 50;
  change(b, () => b.items.push(it)); MB.sel = it.id; return it;
}
function addToBoard(k, r, label) {
  addItem(k, r); const b = curBoard();
  toast(`“${b.n}”에 담았어요`);
  if (label) $$(`[data-mbadd="${CSS.escape(label)}"]`).forEach(x => x.classList.add("on"));
}

// a material crop: the photo is scaled up so that a square piece around (x, y) fills the item. The box ratio is k = w/h.
const cropCSS = ([x, y, s, ar], k) => { const sw = k >= 1 ? s : s * k, sh = sw * ar / k, W = 1 / sw, H = 1 / sh, cl = v => Math.max(0, Math.min(1, v)); // share of photo width / height shown
  return `position:absolute;object-fit:fill;max-width:none;flex:none;width:${(W * 100).toFixed(1)}%;height:${(H * 100).toFixed(1)}%;left:${(-cl((x / 100 - sw / 2) / Math.max(1e-6, 1 - sw)) * (W - 1) * 100).toFixed(1)}%;top:${(-cl((y / 100 - sh / 2) / Math.max(1e-6, 1 - sh)) * (H - 1) * 100).toFixed(1)}%`; };
const itemRatio = (it, b) => { const [aw, ah] = ARS[b?.ar || "4:3"]; return it.w * aw / (it.h * ah); };

// ── a board, rendered. `live` adds ids/handles for the editor; previews are plain.
const itemHTML = (it, live, b) => {
  const p = it.k === "p" && prodById[it.r];
  const body = it.k === "c" ? it.f ? `<span class="mb-chip"><i style="background:${esc(it.r)}"></i><img src="data/cut/chip.webp" alt="" draggable="false"></span>` : `<span class="sw${it.o ? " disc" : ""}" style="background:${esc(it.r)}"></span>${it.o ? "" : `<small>${esc(it.r)}</small>`}`
    : it.k === "t" ? `<span class="mb-note"${live ? ` contenteditable="true" spellcheck="false" data-mbtext` : ""}>${esc(it.r)}</span>`
    : it.k === "m" ? `<img class="cut" src="${esc(imgOf(it))}" alt="${esc(matName(it))}" draggable="false" loading="lazy"${it.a ? ` style="transform:rotate(${+it.a}deg)"` : ""}>`
    : it.crop ? `<span class="mb-crop"><img src="${esc(shown(it.r))}" style="${cropCSS(it.crop, itemRatio(it, b))}" alt="재료 조각" draggable="false" loading="lazy" referrerpolicy="no-referrer" onerror="imgRetry(this)"></span>`
    : `<img src="${esc(shown(imgOf(it)))}" alt="${esc(p ? p.n : "")}" draggable="false" loading="lazy" referrerpolicy="no-referrer" onerror="imgRetry(this)">${p && live ? `<small>${esc(p.b)} · ${esc(p.n)}</small>` : ""}`;
  return `<div class="mb-it k-${it.k}${it.f ? " frayed" : it.o ? " round" : ""}${live && MB.sel === it.id ? " sel" : ""}" ${live ? `data-it="${it.id}" tabindex="0"` : ""} style="left:${it.x}%;top:${it.y}%;width:${it.w}%;height:${it.h}%;z-index:${it.z}">${body}${live ? `<span class="mb-rs" data-rs aria-hidden="true"></span>` : ""}</div>`;
};
const boardHTML = (b, live) => `<div class="mb-board${(b.bgi ? b.bgi === "dark" : dark(b.bg || "#F7F5F0")) ? " on-dark" : ""}"${live ? ` id="mbBoard"` : ""} style="--arw:${ARS[b.ar || "4:3"][0]};--arh:${ARS[b.ar || "4:3"][1]};aspect-ratio:${(b.ar || "4:3").replace(":", " / ")};background:${esc(b.bg || "#F7F5F0")}${b.bgi ? ` url(${groundSrc(b.bgi)}) center / cover` : ""}">${b.items.length ? b.items.map(it => itemHTML(it, live, b)).join("") : live ? `<div class="mb-empty">${ico("board", 30)}<p><b>왼쪽 재료함에서 눌러 담거나 끌어다 놓으세요</b>옮기기: 끌기 · 크기: 모서리 · 지우기: Delete · 되돌리기: Ctrl+Z</p></div>` : ""}</div>`;

// ── 내 무드보드 (gallery)
const STARTERS = () => STYLES.filter(s => s.pal && PRODUCTS_.filter(p => (p.s || []).includes(s.id) && p.img).length >= 3).slice(0, 12);
function fromStyle(id) {
  const s = STYLES.find(x => x.id === id); if (!s) return;
  const ps = shuffle(PRODUCTS_.filter(p => (p.s || []).includes(id) && p.img), Date.now() % 997).slice(0, 5);
  const pic = PROJECTS_.find(j => (j.st || []).includes(id) && (j.img || []).length)?.img[0][0];
  const b = newBoard(s.n + " 무드보드"), items = [];
  if (pic) items.push({ k: "i", r: pic });
  ps.forEach(p => items.push({ k: "p", r: p.id }));
  s.pal.forEach(c => items.push({ k: "c", r: c }));
  items.push({ k: "t", r: s.n + " · " + (s.en || "") });
  b.items = items.map((x, n) => ({ id: uid(), ...x, x: 0, y: 0, w: 20, h: 20, z: n + 1 }));
  autoLayout(b); save(); location.hash = "#/mood/" + b.id;
}
const moodHead = (on, t) => `<header class="page-head fade mb-head"><div><div class="eyebrow">Moodboards</div><h1>${on === "mine" ? "내 무드보드" : "무드보드"}</h1><p>${t}</p></div>
    <div class="row"><button class="btn" data-mbnew>${ico("board", 16)} 새 무드보드</button><a class="btn line" href="#/render">인테리어 이미지 만들기</a></div></header>
  <nav class="chips mb-switch" aria-label="무드보드 종류"><a class="chip ${on === "ref" ? "on" : ""}" href="#/mood"${on === "ref" ? ` aria-current="page"` : ""}>참고 무드보드 <span class="n">${REFB().length}</span></a><a class="chip ${on === "mine" ? "on" : ""}" href="#/mood/mine"${on === "mine" ? ` aria-current="page"` : ""}>내 무드보드 <span class="n">${S.mood.boards.length}</span></a></nav>`;

// ── 참고 무드보드: a board composed from a real, finished space next to photos of that space
const adu = u => u.replace("@", "https://images.adsttc.com/media/images/");
const REFB = () => (window.BOARDS || []).filter(b => projById(b.p)).sort((a, b) => WK_NEW.has(b.p) - WK_NEW.has(a.p));
const refPool = s => PRODUCTS_.filter(p => p.img && p.s?.includes(s) && !FINISH_CATS().includes(p.c));
const refProducts = j => shuffle(refPool((j.st || []).find(s => refPool(s).length > 1) || "contemporary"), [...j.id].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % 997).slice(0, 2);
// ── collage: samples of the space's materials laid over each other on a plaster or linen ground, with a photo of the space, a dried
// branch, frayed cloth chips in its colours. Pieces keep their own proportions: a slot is a centre, a width, a turn (deg) and an order.
const refMats = b => [...new Map(b.m.filter(x => TEX[(window.MAT_TEX || {})[x]]).map(x => [MAT_TEX[x], x])).values()].slice(0, 4);
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return (r * 299 + g * 587 + b * 114) / 1000; };
const sat = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return (Math.max(...c) - Math.min(...c)) / Math.max(1, Math.max(...c)); };
const SOFT = /^(fabric|linen|carpet|leather|tatami|rattan)/, FLAT = /^(plaster|concrete|paint|floor|wood|oak|walnut|ash|ply|timber|parquet|slats)/;
// photo [x, y, w, h]; mats [cx, cy, w, turn] back to front; leaf / prop [cx, cy, w, turn]; chips [x, y, w, columns]; disc [cx, cy, w]
const COLLAGE = [
  { cloth: [25, 50, 54], photo: [50, 5, 42, 33], mats: [[78, 72, 50, 0], [84, 41, 36, 0], [36, 57, 38, 0], [58, 52, 29, 0]], leaf: [38, 44, 50, -8], prop: [13, 10, 10], chips: [5, 87, 9, 5] },
  { cloth: [66, 29, 58], photo: [9, 21, 33, 50], mats: [[74, 50, 42, 0], [52, 73, 46, 0], [83, 80, 32, 0], [47, 45, 25, 0]], leaf: [26, 32, 46, -16], prop: [88, 13, 11], chips: [3, 50, 9.5, 1], disc: [76, 70, 34] },
  { cloth: [63, 75, 62], photo: [44, 6, 48, 37], mats: [[25, 28, 50, 0], [28, 70, 44, 0], [79, 58, 34, 0], [51, 49, 28, 0]], leaf: [80, 38, 48, 14], prop: [11, 92, 10], chips: [50, 88.5, 9, 5] },
  { cloth: [76, 31, 58], photo: [7, 8, 41, 41], mats: [[29, 73, 54, 0], [76, 74, 44, 0], [59, 43, 32, 0], [40, 55, 26, 0]], leaf: [82, 58, 48, 10], prop: [12, 56, 10], chips: [89, 5, 9, 1], disc: [47, 84, 28] },
];
const CLOTHS = { linen: "#D9CDB8", "fabric-grey": "#A3A19D", "fabric-blue": "#6F8496", "cloth-navy": "#2B3550", "cloth-sage": "#8C9880", "cloth-brown": "#6A4A38", "cloth-ochre": "#B98A4A", "cloth-char": "#3C3B3D", "fabric-red": "#8F2A2A", "fabric-pink": "#D9A3A0" };
const near = (h, o) => { const v = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), [r, g, b] = v(h), d = c => { const [x, y, z] = v(c); return 2 * (r - x) ** 2 + 4 * (g - y) ** 2 + 3 * (b - z) ** 2; }; return Object.keys(o).map(k => [d(o[k]), k]).sort((p, q) => p[0] - q[0])[0]; };
function refItems(b) {
  const seed = [...b.p].reduce((a, c) => a * 33 + c.charCodeAt(0) >>> 0, 11), L = COLLAGE[(seed >>> 3) % COLLAGE.length], R = window.CUTS || {}, [aw, ah] = ARS["4:5"];
  const put = (o, x, y, w, h, z) => ({ id: uid(), ...o, x: +x.toFixed(2), y: +y.toFixed(2), w: +w.toFixed(2), h: +h.toFixed(2), z });
  const fit = (o, [cx, cy, w, a = 0], z) => { const h = w / (R[o.r] || 1) * aw / ah, k = Math.min(1, w * 1.12 / h); return put({ ...o, ...(a ? { a } : {}) }, cx - w * k / 2, cy - h * k / 2, w * k, h * k, z); };
  // soft things lie at the back, the hard and colourful samples on top. A cloth in one of the space's colours joins when it has none of its own
  const id = n => MAT_TEX[n], all = refMats(b), own = all.find(n => CLOTHS[id(n)]), ms = all.filter(n => n !== own).sort((p, q) => SOFT.test(id(q)) - SOFT.test(id(p)) || FLAT.test(id(q)) - FLAT.test(id(p)));
  const warm = b.pal.reduce((t, c) => t + parseInt(c.slice(1, 3), 16) - parseInt(c.slice(5, 7), 16), 0) / b.pal.length, dk = b.pal.reduce((t, c) => t + lum(c), 0) / b.pal.length;
  const main = [...b.pal].sort((p, q) => sat(q) * (lum(q) > 40) - sat(p) * (lum(p) > 40))[0], cloth = own ? { r: id(own), n: own } : { r: b.pal.slice(1).map(c => near(c, CLOTHS)).sort((p, q) => p[0] - q[0])[0][1] };
  const green = b.m.some(x => /식물|식재|초록|녹색|세이지|연두|올리브/.test(x)), leaf = green ? ["euc-sage", "olive"][seed % 2] : warm > 34 ? ["euc-rust", "olive-dry", "thistle-dry", "thistle-blue"][seed % 4] : ["thistle-blue", "olive", "euc-sage"][seed % 3];
  const ball = b.m.some(x => /황동|금빛/.test(x)) ? "ball-brass" : b.m.some(x => /조명|펜던트|유리/.test(x)) ? "ball-opal" : ["ball-steel", warm > 40 ? "ball-brass" : "ball-steel", "ball-opal"][(seed >>> 5) % 3];
  const chips = b.pal.slice(0, 5), [px, py, pw, n] = L.chips, ph = pw * aw / ah;
  return { bgi: dk < 84 ? "dark" : warm > 60 ? "sand" : warm > 26 ? "warm" : seed % 2 ? "grey" : "white", items: [
    fit({ k: "m", ...cloth }, L.cloth, 1), put({ k: "i", r: adu(b.det[0]) }, ...L.photo, 2),
    ...ms.map((n, i) => fit({ k: "m", r: id(n), n }, L.mats[ms.length < 4 ? [[3], [0, 3], [0, 2, 3]][ms.length - 1][i] : i], 3 + i)),
    ...(L.disc ? [put({ k: "c", r: main, o: 1 }, L.disc[0] - L.disc[2] / 2, L.disc[1] - L.disc[2] * aw / ah / 2, L.disc[2], L.disc[2] * aw / ah, 7)] : []),
    ...chips.map((c, i) => put({ k: "c", r: c, f: 1 }, px + (n > 1 ? i * pw * .82 : i % 2 * .5), py + (n > 1 ? i % 2 * .5 : i * ph * .82), pw, ph, 8 + i)),
    fit({ k: "m", r: ball }, L.prop, 14), fit({ k: "m", r: leaf }, L.leaf, 15),
  ] };
}
const refBoard = b => ({ n: projById(b.p).n, ar: "4:5", bg: "#E4DFD6", ...refItems(b) });
const REF_G = ["웜 우드", "컬러", "콘크리트·메탈", "자연", "클래식"];
function moodRefs(g = "all") {
  const all = REFB(), xs = all.filter(b => g === "all" || b.g === g);
  return moodHead("ref", "실제로 완성된 공간의 재질과 컬러를 보드로 정리하고, 그 공간의 사진을 바로 옆에 두었어요. 마음에 드는 보드는 내 무드보드로 가져와 고칠 수 있어요.") + weeklyBar() +
    chips([["all", "전체", all.length], ...REF_G.map(x => [x, x, all.filter(b => b.g === x).length])], g, v => v === "all" ? "#/mood" : `#/mood/ref/${enc(v)}`, "rail") +
    `<div class="mbr-list">${xs.map(b => { const j = projById(b.p), cr = j.img[0]?.[3] || "", ps = refProducts(j);
      return `<article class="mbr" id="b-${b.p}"><header><div><h2><a href="#/project/${j.id}">${esc(j.n)}</a></h2><span class="muted small">${esc([j.type, j.d, j.y].filter(Boolean).join(" · "))}</span></div>
        <div class="row"><button class="btn sm" data-mbtake="${b.p}">${ico("board", 14)} 내 무드보드로 가져오기</button><a class="btn line sm" href="#/project/${j.id}">공간 자세히</a></div></header>
        <div class="mbr-pair"><figure><div class="mb-prev bare">${boardHTML(refBoard(b))}</div></figure>
        <figure><div class="mbr-real" data-lbset>${b.real.map((u, n) => `<button class="fr" data-full="${esc(adu(u))}" data-desc="${esc(j.n)}" data-cap="${esc(j.type)}" data-credit="${esc(cr)}" data-srcurl="${esc(j.src)}" aria-label="${esc(j.n)} 완성 사진 ${n + 1} 크게 보기"><img class="ld" src="${esc(n ? adu(u).replace("/large_jpg/", "/medium_jpg/") : adu(u))}" alt="${esc(j.n)} 완성 사진 ${n + 1}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="imgOk(this)" onerror="imgRetry(this)"></button>`).join("")}</div>
          <figcaption>완성된 공간 · <a href="${esc(j.src)}" target="_blank" rel="noopener">${esc(cr)}</a></figcaption>
          <p class="mbr-t">${esc(j.t || "")}</p>
          <div class="mbr-m">${b.m.map(x => { const t = texSrc((window.MAT_TEX || {})[x]); return `<span>${t ? `<img src="${esc(t)}" alt="" loading="lazy">` : ""}${esc(x)}</span>`; }).join("")}</div>
          <div class="mbr-pal" aria-label="컬러">${b.pal.map(c => `<button data-copy="${esc(c)}" title="${esc(c)} 복사" style="background:${esc(c)}"></button>`).join("")}</div>
          <div class="mbr-p"><span class="muted small">비슷한 스타일의 제품</span>${ps.map(p => `<a href="#/p/${p.id}">${esc(p.b)} · ${esc(p.ko || p.n)}</a>`).join("")}</div></figure></div></article>`; }).join("")}</div>
    <p class="muted small mbr-note">보드는 완성된 공간의 공식 사진에서 컬러와 재료를 읽어 Atelier가 구성한 것으로, 설계자가 만든 원본 무드보드는 아니에요. 재질 샘플은 그 공간의 재료와 가장 비슷한 질감을 고른 것이고, 마른 가지와 소품, 재료 목록에 없는 천은 분위기를 위해 더한 것이며, 실제로 시공된 제품은 아니에요 (3D 렌더링, 표면 스캔: <a href="https://polyhaven.com/textures" target="_blank" rel="noopener">Poly Haven</a> · <a href="https://ambientcg.com" target="_blank" rel="noopener">ambientCG</a>, CC0). 함께 적은 제품은 비슷한 스타일의 추천이고, 그 공간에 실제로 쓰인 제품은 아닐 수 있어요.</p>`;
}
function takeRef(id) {
  const b = REFB().find(x => x.p === id), j = projById(id); if (!b) return;
  const nb = newBoard(j.n + " 참고 보드"); Object.assign(nb, refBoard(b), { n: j.n + " 참고 보드" }); save(); location.hash = "#/mood/" + nb.id; toast("내 무드보드에 복사했어요. 자유롭게 고쳐 보세요");
}

function moodGallery() {
  const bs = S.mood.boards;
  return moodHead("mine", "제품·재질·마감재·컬러·실제 공간 사진을 한 장에 조합해 저장해 두고, 언제든 다시 열어 고치거나 이미지로 만들어요.") + `
  <section class="section"><div class="section-head"><h2>저장한 보드 <span class="muted small">${bs.length}</span></h2>
    <div class="row"><button class="btn line sm" data-mbexport>${ico("out", 14)} 백업 파일로 저장</button><label class="btn line sm">불러오기<input type="file" accept="application/json" data-mbimport hidden></label></div></div>
    ${bs.length ? `<div class="mb-gal">${bs.map(b => `<article class="mb-card">
      <a href="#/mood/${b.id}" class="mb-prev" aria-label="${esc(b.n)} 열기">${boardHTML(b)}</a>
      <div class="mb-meta"><a href="#/mood/${b.id}"><b>${esc(b.n)}</b></a><small>${b.items.length}개 항목 · ${when(b.t)} 수정</small></div>
      <div class="mb-acts"><button data-mbdupid="${b.id}" aria-label="${esc(b.n)} 복제">복제</button><button data-mbdelid="${b.id}" aria-label="${esc(b.n)} 삭제">삭제</button></div>
    </article>`).join("")}</div>` : empty("board", "아직 저장한 무드보드가 없어요", "새 무드보드를 만들거나, 아래 스타일 중 하나로 시작해 보세요.")}</section>
  <section class="section">${sh("스타일로 시작하기")}<p class="muted">스타일의 팔레트, 그 스타일의 제품, 실제 공간 사진 한 장을 담은 보드로 시작해요.</p>
    <div class="mb-starters">${STARTERS().map(s => `<button data-mbstyle="${s.id}"><span class="pal">${s.pal.map(c => `<i style="background:${c}"></i>`).join("")}</span><b>${esc(s.n)}</b><small>${esc(s.en || "")}</small></button>`).join("")}</div></section>`;
}

// ── 편집기
const MB_TABS = [["p", "제품", "furniture"], ["m", "재질", "style"], ["f", "마감재", "materials"], ["c", "컬러", "color"], ["i", "사진", "space"], ["s", "저장함", "bookmark"]];
function library() {
  const q = fold(MB.q), match = p => !q || fold([p.n, p.ko, p.b, p.d].join(" ")).includes(q);
  let body = "";
  if (MB.tab === "p" || MB.tab === "f") {
    const fin = FINISH_CATS(), pool = PRODUCTS_.filter(p => (MB.tab === "f") === fin.includes(p.c));
    const cats = PCATS_.filter(c => pool.some(p => p.c === c.id));
    const xs = pool.filter(p => (MB.cat === "all" || p.c === MB.cat) && match(p)).slice(0, 90);
    body = `<input class="mb-q" type="search" placeholder="이름 · 브랜드 · 디자이너" value="${esc(MB.q)}" data-mbq aria-label="재료 검색">
      <div class="mb-cats">${[["all", "전체"], ...cats.map(c => [c.id, c.n])].map(([v, n]) => `<button class="${MB.cat === v ? "on" : ""}" data-mbcat="${v}">${esc(n)}</button>`).join("")}</div>
      <div class="mb-src">${xs.map(p => `<button draggable="true" data-mbp="${p.id}" title="${esc(p.b + " · " + p.n)}">${fr(prodImg(p), p.n, { cls: "contain", empty: typo(p.n, p.b) })}<small>${esc(p.ko || p.n)}</small></button>`).join("") || `<p class="muted small">맞는 제품이 없어요.</p>`}</div>`;
  } else if (MB.tab === "m") {
    const all = [...(window.TEXTURES || []), ...Object.entries(window.PROPS || {}).map(([id, n]) => ({ id, n, g: "식물 · 소품" }))], gs = [...new Set(all.map(t => t.g))];
    body = `<p class="muted small" style="margin:0 0 10px">나무 · 돌 · 천 샘플과 마른 가지, 소품이에요. 눌러서 담고 겹쳐 놓으면 콜라주가 돼요.</p>${gs.map(g => `<h4 class="mb-tg">${esc(g)}</h4><div class="mb-src">${all.filter(t => t.g === g).map(t => `<button draggable="true" data-mbm="${t.id}" title="${esc(t.n)}"><span class="fr ok${cutSrc(t.id) ? " cutout" : ""}"><img src="${cutSrc(t.id) || texSrc(t.id)}" alt="" loading="lazy"></span><small>${esc(t.n)}</small></button>`).join("")}</div>`).join("")}`;
  } else if (MB.tab === "c") {
    const pals = [...(window.PALETTES || []).map(p => [p.n, p.c]), ...STYLES.filter(s => s.pal).map(s => [s.n, s.pal])];
    body = `<label class="mb-pick"><span>직접 고르기</span><input type="color" value="#C8B79E" data-mbcolor></label>
      ${pals.map(([n, cs]) => `<div class="mb-pal"><div class="h"><small>${esc(n)}</small><button data-mbpal="${esc(cs.join(","))}">전부 담기</button></div><div class="sws">${cs.map(c => `<button draggable="true" data-mbc="${esc(c)}" style="background:${esc(c)}" aria-label="${esc(c)} 담기"></button>`).join("")}</div></div>`).join("")}`;
  } else if (MB.tab === "i") {
    const imgs = PROJECTS_.flatMap(j => [...(j.rooms || []).flatMap(r => (r.img || []).map(x => [x[0], `${j.n} · ${r.n}`])), ...(j.img || []).map(x => [x[0], j.n])]);
    const ins = Object.entries(window.INSITU || {}).flatMap(([id, xs]) => xs.map(x => [x[0], (prodById[id] || {}).n || ""]));
    const seen = new Set(), xs = [...imgs, ...ins].filter(([p, c]) => !seen.has(p) && seen.add(p) && (!q || fold(c).includes(q))).slice(0, 120);
    body = `<input class="mb-q" type="search" placeholder="집 · 방 · 제품 이름" value="${esc(MB.q)}" data-mbq aria-label="사진 검색">
      <div class="mb-src pics">${xs.map(([p, c]) => `<button draggable="true" data-mbi="${esc(p)}" title="${esc(c)}">${fr(p, c, { w: 330 })}</button>`).join("")}</div>`;
  } else {
    const ps = Object.keys(S.bm).filter(k => k.startsWith("p:")).map(k => prodById[k.slice(2)]).filter(Boolean);
    body = ps.length ? `<div class="mb-src">${ps.map(p => `<button draggable="true" data-mbp="${p.id}">${fr(prodImg(p), p.n, { cls: "contain", empty: typo(p.n, p.b) })}<small>${esc(p.ko || p.n)}</small></button>`).join("")}</div>`
      : `<p class="muted small">제품 카드의 저장 버튼으로 담아둔 제품이 여기 모여요.</p>`;
  }
  return `<div class="mb-tabs" role="tablist">${MB_TABS.map(([v, n, i]) => `<button role="tab" aria-selected="${MB.tab === v}" class="${MB.tab === v ? "on" : ""}" data-mbtab="${v}">${ico(i, 18)}<span>${n}</span></button>`).join("")}</div>
    <div class="mb-body">${body}</div>`;
}

// right panel: the selected item, or the board's buying list
function inspector(b) {
  const it = b.items.find(i => i.id === MB.sel);
  if (it) {
    const p = it.k === "p" && prodById[it.r];
    const title = p ? `<span class="eyebrow">${esc(p.b)}</span><h3>${esc(p.ko || p.n)}</h3><p class="muted small">${esc([p.d, p.y].filter(Boolean).join(", "))}</p><a class="ext small" href="#/p/${p.id}">제품 정보 · 구매처 →</a>`
      : it.k === "c" ? `<span class="eyebrow">컬러</span><h3>${esc(it.r)}</h3><label class="mb-pick"><span>색 바꾸기</span><input type="color" value="${esc(it.r)}" data-mbrecolor></label>`
      : it.k === "t" ? `<span class="eyebrow">메모</span><p class="muted small">보드 위 글자를 눌러 바로 고칠 수 있어요.</p>`
      : it.k === "m" ? `<span class="eyebrow">재질</span><p style="margin:2px 0 4px"><b>${esc(matName(it))}</b></p><p class="muted small">${TEX[it.r] ? "비슷한 재질 샘플" : "콜라주 소품"}${TEX[it.r]?.src ? ` · <a href="${esc(TEX[it.r].src)}" target="_blank" rel="noopener">표면 스캔 출처</a>` : ""}</p>`
      : `<span class="eyebrow">사진</span><p class="muted small">${esc(fileOf(it.r) || "이미지")}</p>`;
    return `<div class="mb-insp"><div class="mb-insp-h">${title}</div>
      <div class="mb-ctl"><span class="small muted">순서</span><div><button data-mbz="top" title="맨 앞">맨 앞</button><button data-mbz="up">앞으로</button><button data-mbz="down">뒤로</button><button data-mbz="bottom">맨 뒤</button></div></div>
      <div class="mb-ctl"><span class="small muted">크기</span><div><button data-mbsize="0.85">작게</button><button data-mbsize="1.18">크게</button></div></div>
      ${it.k === "m" ? `<div class="mb-ctl"><span class="small muted">돌리기</span><div><button data-mbturn="-15">왼쪽으로</button><button data-mbturn="15">오른쪽으로</button></div></div>` : ""}
      ${it.k === "c" ? `<div class="mb-ctl"><span class="small muted">모양</span><div>${[["", "색 칸"], ["f", "천 조각"], ["o", "원"]].map(([v, n]) => `<button class="${(it.f ? "f" : it.o ? "o" : "") === v ? "on" : ""}" data-mbform="${v}">${n}</button>`).join("")}</div></div>` : ""}
      <div class="row"><button class="btn line sm" data-mbdupit>복제</button><button class="btn line sm danger" data-mbdel>삭제</button></div>
      <button class="mb-desel small" data-mbdesel>선택 해제 · 보드 정보 보기</button></div>`;
  }
  const ps = [...new Set(b.items.filter(i => i.k === "p").map(i => i.r))].map(id => prodById[id]).filter(Boolean);
  const cs = [...new Set(b.items.filter(i => i.k === "c").map(i => i.r))];
  return `<div class="mb-insp"><span class="eyebrow">보드 정보</span>
    <div class="mb-ctl"><span class="small muted">비율</span><div>${Object.keys(ARS).map(a => `<button class="${(b.ar || "4:3") === a ? "on" : ""}" data-mbar="${a}">${a}</button>`).join("")}</div></div>
    <div class="mb-ctl"><span class="small muted">배경</span><div class="bgs">${BGS.map(([c, n]) => `<button class="${!b.bgi && (b.bg || "#F7F5F0") === c ? "on" : ""}" data-mbbg="${c}" style="background:${c}" title="${n}" aria-label="배경 ${n}"></button>`).join("")}</div><div class="bgs">${GROUNDS.map(([g, n]) => `<button class="${b.bgi === g ? "on" : ""}" data-mbground="${g}" style="background:url(${groundSrc(g)}) center / 160%" title="${n}" aria-label="배경 ${n}"></button>`).join("")}</div></div>
    <h4>제품 <span class="muted">${ps.length}</span></h4>
    ${ps.length ? `<ul class="mb-plist">${ps.map(p => `<li><a href="#/p/${p.id}">${fr(prodImg(p), p.n, { cls: "contain", empty: typo(p.n, p.b) })}<span><b>${esc(p.ko || p.n)}</b><small>${esc(p.b)}${p.pr ? " · " + "€".repeat(p.pr) : ""}</small><small>${flags(brandAvail(p.b))}</small></span></a></li>`).join("")}</ul>
      <button class="btn line sm" data-mbcopylist>제품 목록 복사</button>` : `<p class="muted small">보드에 담은 제품이 브랜드·가격대·구매 가능 국가와 함께 여기 정리돼요.</p>`}
    ${cs.length ? `<h4>컬러 <span class="muted">${cs.length}</span></h4><div class="mb-cols">${cs.map(c => `<button data-copy="${esc(c)}" title="복사"><span style="background:${esc(c)}"></span>${esc(c)}</button>`).join("")}</div>` : ""}
  </div>`;
}

function moodEditor(b) {
  return `<div class="mb-ed">
  <div class="mb-top">
    <a class="mb-back" href="#/mood/mine" aria-label="내 무드보드로">${ico("back", 18)}<span>내 무드보드</span></a>
    <input class="mb-name" value="${esc(b.n)}" data-mbname aria-label="보드 이름">
    <span class="mb-saved" id="mbSaved">${ico("check", 14)} 저장됨 · ${when(b.t)}</span>
    <span class="sp"></span>
    <button class="ib" data-mbundo title="되돌리기 (Ctrl+Z)" aria-label="되돌리기">${ico("back", 17)}</button>
    <button class="ib flip" data-mbredo title="다시 하기 (Ctrl+Shift+Z)" aria-label="다시 하기">${ico("back", 17)}</button>
    <button class="btn line sm" data-mbauto>자동 배치</button>
    <button class="btn line sm" data-mbnote>메모</button>
    <button class="btn line sm" data-mbsave>저장</button>
    <button class="btn line sm" data-mbpng>${ico("out", 14)} PNG</button>
    <a class="btn accent sm" href="#/render">이미지 만들기</a>
  </div>
  <div class="mb-panes">
    <aside class="mb-lib" id="mbLib" aria-label="재료함">${library()}</aside>
    <div class="mb-work" id="mbWork"><div class="mb-canvas" id="mbCanvas">${boardHTML(b, true)}</div></div>
    <aside class="mb-side" id="mbSide" aria-label="선택 항목과 보드 정보">${inspector(b)}</aside>
  </div></div>`;
}

P.mood = (id, g, at) => {
  if (!id || id === "ref") return moodRefs(g);
  if (id === "mine") return moodGallery();
  if (id && boardById(id)) { S.mood.cur = id; save(); return moodEditor(boardById(id)); }
  return empty("board", "이 무드보드를 찾을 수 없어요", "") + `<p style="text-align:center"><a class="btn" href="#/mood/mine">내 무드보드</a></p>`;
};

// ── editor plumbing
function mbRender(what = "all") {
  const b = curBoard();
  if (what === "all" || what === "board") { const c = $("#mbCanvas"); if (c) c.innerHTML = boardHTML(b, true); }
  if (what === "all" || what === "side") { const s = $("#mbSide"); if (s) s.innerHTML = inspector(b); }
  if (what === "lib") { const l = $("#mbLib"); if (l) l.innerHTML = library(); }
}
const select = id => { MB.sel = id; $$(".mb-it").forEach(x => x.classList.toggle("sel", x.dataset.it === id)); mbRender("side"); };
function autoLayout(b) {
  // photos and products in a loose grid, colours as a strip along the bottom, notes beside the strip
  const big = b.items.filter(i => i.k === "p" || i.k === "i" || i.k === "m"), cs = b.items.filter(i => i.k === "c"), ts = b.items.filter(i => i.k === "t");
  const cols = Math.max(2, Math.ceil(Math.sqrt(big.length * 1.4))), rows = Math.max(1, Math.ceil(big.length / cols)), H = cs.length || ts.length ? 78 : 94;
  big.forEach((it, n) => { const c = n % cols, r = Math.floor(n / cols), w = 96 / cols, h = (H - 3) / rows;
    Object.assign(it, { x: 2 + c * w + 0.6, y: 3 + r * h + 0.6, w: w - 1.2, h: h - 1.2, z: n + 1 }); });
  const sw = Math.min(11, 66 / Math.max(1, cs.length));
  cs.forEach((it, n) => Object.assign(it, { x: 2 + n * (sw + 1), y: 82, w: sw, h: 15, z: 100 + n }));
  const tx = cs.length ? Math.min(70, 3 + cs.length * (sw + 1)) : 3;
  ts.forEach((it, n) => Object.assign(it, { x: tx, y: 83 + n * 7, w: 96 - tx, h: 7, z: 200 + n }));
}
const boardPoint = e => { const R = $("#mbBoard").getBoundingClientRect(); return [(e.clientX - R.left) / R.width * 100, (e.clientY - R.top) / R.height * 100]; };

AFTER.mood = (id, g, at) => {
  if (id === "ref" && at) setTimeout(() => { const el = document.getElementById("b-" + at); if (el) scrollTo(0, scrollY + el.getBoundingClientRect().top - 80); }, 0); // from the weekly page
  const root = $("#view"), ed = () => !!$("#mbBoard"), gal = () => !!$(".mb-head");
  root.onclick = e => {
    const t = e.target;
    if (gal()) {
      if (t.closest("[data-mbnew]")) { const b = newBoard("새 무드보드 " + (S.mood.boards.length)); location.hash = "#/mood/" + b.id; return; }
      const tk = t.closest("[data-mbtake]"); if (tk) { takeRef(tk.dataset.mbtake); return; }
      const st = t.closest("[data-mbstyle]"); if (st) { fromStyle(st.dataset.mbstyle); return; }
      const du = t.closest("[data-mbdupid]"); if (du) { const o = boardById(du.dataset.mbdupid); newBoard(o.n + " 복사본", o.items.map(i => ({ ...i, id: uid() }))); Object.assign(curBoard(), { ar: o.ar, bg: o.bg }); save(); rerender(); toast("복제했어요"); return; }
      const de = t.closest("[data-mbdelid]"); if (de) { const o = boardById(de.dataset.mbdelid); if (confirm(`“${o.n}” 무드보드를 지울까요?`)) { S.mood.boards = S.mood.boards.filter(x => x !== o); if (S.mood.cur === o.id) S.mood.cur = null; save(); rerender(); } return; }
      if (t.closest("[data-mbexport]")) { const a = document.createElement("a"); a.download = `atelier-moodboards-${new Date().toISOString().slice(0, 10)}.json`; a.href = URL.createObjectURL(new Blob([JSON.stringify(S.mood.boards, null, 1)], { type: "application/json" })); a.click(); toast("백업 파일을 저장했어요"); return; }
      return;
    }
    if (!ed()) return;
    const b = curBoard();
    const tab = t.closest("[data-mbtab]"); if (tab) { MB.tab = tab.dataset.mbtab; MB.cat = "all"; MB.q = ""; mbRender("lib"); return; }
    const cat = t.closest("[data-mbcat]"); if (cat) { MB.cat = cat.dataset.mbcat; mbRender("lib"); return; }
    const p = t.closest("[data-mbp]"); if (p) { addItem("p", p.dataset.mbp); mbRender(); return; }
    const tn = t.closest("[data-mbturn]"), fm = t.closest("[data-mbform]"), gd = t.closest("[data-mbground]"), cur = b.items.find(i => i.id === MB.sel);
    if (tn && cur) { change(b, () => { cur.a = ((cur.a || 0) + +tn.dataset.mbturn) % 360; }); mbRender(); return; }
    if (fm && cur) { change(b, () => { delete cur.f; delete cur.o; if (fm.dataset.mbform) cur[fm.dataset.mbform] = 1; }); mbRender(); return; }
    if (gd) { change(b, () => { b.bgi = gd.dataset.mbground; }); mbRender(); return; }
    const mt = t.closest("[data-mbm]"); if (mt) { addItem("m", mt.dataset.mbm); mbRender(); return; }
    const im = t.closest("[data-mbi]"); if (im) { e.preventDefault(); e.stopPropagation(); addItem("i", im.dataset.mbi); mbRender(); return; }
    const c = t.closest("[data-mbc]"); if (c) { addItem("c", c.dataset.mbc); mbRender(); return; }
    const pal = t.closest("[data-mbpal]"); if (pal) { pal.dataset.mbpal.split(",").forEach(x => addItem("c", x)); mbRender(); return; }
    if (t.closest("[data-mbnote]")) { addItem("t", "메모를 입력하세요"); mbRender(); return; }
    if (t.closest("[data-mbauto]")) { change(b, () => autoLayout(b)); mbRender("board"); return; }
    if (t.closest("[data-mbundo]")) { restore(b, MB.undo, MB.redo); return; }
    if (t.closest("[data-mbredo]")) { restore(b, MB.redo, MB.undo); return; }
    if (t.closest("[data-mbsave]")) { b.t = Date.now(); save(); MB.saved = Date.now(); mbStatus(); toast(`“${b.n}” 저장했어요`); return; }
    if (t.closest("[data-mbpng]")) { exportPNG(b); return; }
    const ar = t.closest("[data-mbar]"); if (ar) { change(b, () => b.ar = ar.dataset.mbar); mbRender(); return; }
    const bg = t.closest("[data-mbbg]"); if (bg) { change(b, () => { b.bg = bg.dataset.mbbg; b.bgi = ""; }); mbRender(); return; }
    if (t.closest("[data-mbcopylist]")) { const ps = [...new Set(b.items.filter(i => i.k === "p").map(i => i.r))].map(id => prodById[id]).filter(Boolean);
      navigator.clipboard?.writeText(ps.map(p => `${p.b} — ${p.n}${p.d ? " (" + p.d + ")" : ""}`).join("\n")); toast("제품 목록을 복사했어요"); return; }
    const it = b.items.find(i => i.id === MB.sel);
    if (it) {
      if (t.closest("[data-mbdel]")) { change(b, () => b.items = b.items.filter(i => i !== it)); MB.sel = null; mbRender(); return; }
      if (t.closest("[data-mbdupit]")) { const n = { ...it, id: uid(), x: Math.min(90, it.x + 3), y: Math.min(90, it.y + 3), z: Math.max(...b.items.map(i => i.z)) + 1 }; change(b, () => b.items.push(n)); MB.sel = n.id; mbRender(); return; }
      if (t.closest("[data-mbdesel]")) { select(null); return; }
      const z = t.closest("[data-mbz]"); if (z) { const zs = b.items.map(i => i.z); change(b, () => it.z = { top: Math.max(...zs) + 1, bottom: Math.min(...zs) - 1, up: it.z + 1.5, down: it.z - 1.5 }[z.dataset.mbz]); mbRender("board"); return; }
      const sz = t.closest("[data-mbsize]"); if (sz) { const f = +sz.dataset.mbsize; change(b, () => { it.w = Math.max(4, Math.min(100, it.w * f)); it.h = Math.max(4, Math.min(100, it.h * f)); }); mbRender("board"); return; }
    }
    const el = t.closest(".mb-it"); if (el) { if (el.dataset.it !== MB.sel) select(el.dataset.it); }
    else if (t.closest("#mbWork") && !t.closest(".mb-it")) { if (MB.sel) select(null); }
  };
  root.oninput = e => {
    if (!ed()) return; const t = e.target, b = curBoard();
    if (t.matches("[data-mbq]")) { MB.q = t.value; const pos = t.selectionStart; mbRender("lib"); const q = $("[data-mbq]"); q.focus(); q.setSelectionRange(pos, pos); }
    if (t.matches("[data-mbname]")) { b.n = t.value || "무제"; b.t = Date.now(); save(); MB.saved = Date.now(); mbStatus(); }
    if (t.matches("[data-mbtext]")) { const it = b.items.find(i => i.id === t.closest(".mb-it").dataset.it); if (it) { it.r = t.textContent; b.t = Date.now(); save(); MB.saved = Date.now(); mbStatus(); } }
  };
  root.onchange = async e => {
    const t = e.target;
    if (gal() && t.matches("[data-mbimport]") && t.files[0]) {
      try { const xs = JSON.parse(await t.files[0].text()); const ok = (Array.isArray(xs) ? xs : []).filter(x => x && x.items && x.n);
        ok.forEach(x => S.mood.boards.unshift({ ...x, id: boardById(x.id) ? uid() : x.id })); save(); rerender(); toast(`${ok.length}개 보드를 불러왔어요`); }
      catch { toast("이 파일을 읽지 못했어요"); } return;
    }
    if (!ed()) return; const b = curBoard();
    if (t.matches("[data-mbcolor]")) { addItem("c", t.value.toUpperCase()); mbRender(); }
    if (t.matches("[data-mbrecolor]")) { const it = b.items.find(i => i.id === MB.sel); if (it) { change(b, () => it.r = t.value.toUpperCase()); mbRender(); } }
  };
  // drag from the library onto the board
  root.ondragstart = e => { const s = e.target.closest("[data-mbp], [data-mbi], [data-mbc], [data-mbm]"); if (!s) return;
    const k = s.dataset.mbp ? "p" : s.dataset.mbi ? "i" : s.dataset.mbm ? "m" : "c"; e.dataTransfer.setData("text/atelier", k + "|" + (s.dataset.mbp || s.dataset.mbi || s.dataset.mbm || s.dataset.mbc)); e.dataTransfer.effectAllowed = "copy"; };
  root.ondragover = e => { if (e.target.closest("#mbBoard")) { e.preventDefault(); $("#mbBoard").classList.add("drop"); } };
  root.ondragleave = e => { if (!e.relatedTarget?.closest?.("#mbBoard")) $("#mbBoard")?.classList.remove("drop"); };
  root.ondrop = e => { const d = e.dataTransfer.getData("text/atelier"); if (!d || !e.target.closest("#mbBoard")) return; e.preventDefault();
    const [k, ...r] = d.split("|"); addItem(k, r.join("|"), boardPoint(e)); mbRender(); };
  // move by dragging, resize by the corner (pointer events: mouse, pen, touch)
  root.onpointerdown = e => {
    if (!ed()) return;
    const el = e.target.closest(".mb-it"); if (!el || (e.target.closest("[data-mbtext]") && MB.sel === el.dataset.it)) return;
    const R = $("#mbBoard").getBoundingClientRect(), b = curBoard(), it = b.items.find(i => i.id === el.dataset.it); if (!it) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    if (MB.sel !== it.id) select(it.id);
    const rs = !!e.target.closest("[data-rs]"), sx = e.clientX, sy = e.clientY, o = { ...it }, ratio = it.k === "c" || it.k === "t" ? 0 : (o.w * R.width) / (o.h * R.height);
    let moved = false; const before = snap(b);
    const move = ev => {
      const dx = (ev.clientX - sx) / R.width * 100, dy = (ev.clientY - sy) / R.height * 100; moved = moved || Math.abs(dx) + Math.abs(dy) > .3;
      if (rs) { it.w = Math.max(4, Math.min(100 - it.x, o.w + dx)); it.h = ratio && !ev.shiftKey ? it.w * R.width / ratio / R.height : Math.max(4, Math.min(100 - it.y, o.h + dy)); }
      else { it.x = Math.max(-it.w / 2, Math.min(100 - it.w / 2, o.x + dx)); it.y = Math.max(-it.h / 2, Math.min(100 - it.h / 2, o.y + dy)); }
      Object.assign(el.style, { left: it.x + "%", top: it.y + "%", width: it.w + "%", height: it.h + "%" });
    };
    const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up);
      if (moved) { MB.undo.push(before); MB.redo = []; b.t = Date.now(); save(); MB.saved = Date.now(); mbStatus(); } };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", up);
  };
  document.onkeydown = e => {
    if (!location.hash.startsWith("#/mood/") || !ed()) return;
    const b = curBoard(), mod = e.ctrlKey || e.metaKey, typing = e.target.closest("input, textarea, [contenteditable]");
    if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); $("[data-mbsave]").click(); return; }
    if (typing) return;
    if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? restore(b, MB.redo, MB.undo) : restore(b, MB.undo, MB.redo); return; }
    const it = b.items.find(i => i.id === MB.sel); if (!it) return;
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); $("[data-mbdel]")?.click(); return; }
    if (mod && e.key.toLowerCase() === "d") { e.preventDefault(); $("[data-mbdupit]")?.click(); return; }
    if (e.key === "Escape") { select(null); return; }
    const step = e.shiftKey ? 2 : .5, mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (mv) { e.preventDefault(); change(b, () => { it.x += mv[0]; it.y += mv[1]; }); const el = $(`[data-it="${it.id}"]`); if (el) Object.assign(el.style, { left: it.x + "%", top: it.y + "%" }); }
  };
  MB.undo = []; MB.redo = []; MB.saved = 0;
};

// ── PNG export. Images that refuse CORS go through a public image proxy so the canvas stays exportable.
const loadImg = u => new Promise(res => {
  const tryOne = (url, next) => { const im = new Image(); im.crossOrigin = "anonymous"; im.referrerPolicy = "no-referrer"; im.onload = () => res(im); im.onerror = next; im.src = url; };
  // ArchDaily's copies come with CORS headers only sometimes (browser and CDN caches keep whichever arrived first): try twice, then the proxy
  const own = n => /images\.adsttc\.com/.test(u) ? u + (u.includes("?") ? "&" : "?") + "x=" + n : u;
  tryOne(own(1), () => tryOne(own(2), () => tryOne("https://images.weserv.nl/?url=" + encodeURIComponent(u.replace(/^https?:\/\//, "")), () => res(null))));
});
async function boardCanvas(b) {
  const [aw, ah] = ARS[b.ar || "4:3"], W = 1600, H = Math.round(1600 * ah / aw), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), bg = b.bg || "#F7F5F0", onDark = b.bgi ? b.bgi === "dark" : dark(bg), ink = onDark ? "#F2EEE6" : "#17140F"; g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const cu = W / 100, drop = (x, y, r, a) => { g.shadowColor = `rgba(24,18,10,${a})`; g.shadowOffsetX = x * cu; g.shadowOffsetY = y * cu; g.shadowBlur = r * 2 * cu; }, still = () => { g.shadowColor = "transparent"; g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0; };
  const gr = b.bgi && await loadImg(groundSrc(b.bgi)); if (gr) { const s = Math.max(W / gr.width, H / gr.height); g.drawImage(gr, (W - gr.width * s) / 2, (H - gr.height * s) / 2, gr.width * s, gr.height * s); }
  const chip = b.items.some(i => i.f) && await loadImg("data/cut/chip.webp");
  for (const it of [...b.items].sort((x, y) => x.z - y.z)) {
    const x = it.x / 100 * W, y = it.y / 100 * H, w = it.w / 100 * W, h = it.h / 100 * H;
    if (it.k === "c" && it.f && chip) { // tinted cloth: colour × weave, cut out by the chip's own outline
      const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); const q = c.getContext("2d"), p = v => q.drawImage(chip, 0, 0, c.width, c.height);
      q.fillStyle = it.r; q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = "multiply"; p(); q.globalCompositeOperation = "destination-in"; p(); drop(.3, .4, .35, .4); g.drawImage(c, x, y); still(); continue; }
    if (it.k === "c" && it.o) { g.save(); g.globalAlpha = onDark ? .7 : .82; if (!onDark) g.globalCompositeOperation = "multiply"; g.fillStyle = it.r; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); g.fill(); g.restore(); continue; }
    if (it.k === "c") { g.fillStyle = it.r; g.fillRect(x, y, w, Math.min(h * .8, h - 25)); g.fillStyle = ink; g.font = "600 20px Pretendard, sans-serif"; g.fillText(it.r, x, y + h - 4); continue; }
    if (it.k === "t") { g.fillStyle = ink; g.font = "500 28px 'Noto Serif KR', serif"; g.fillText(it.r, x + 6, y + h / 2 + 10, w - 12); continue; }
    const u = it.k === "m" ? imgOf(it) : shown(imgOf(it)), im = u && await loadImg(u);
    if (it.k === "m") { if (!im) continue; const s = Math.min(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s; // sample: long soft shadow, then a short one
      for (const d of [[1, 1.25, 1.1, .36], [.25, .3, .25, .5]]) { g.save(); drop(...d); g.translate(x + w / 2, y + h / 2); g.rotate((it.a || 0) * Math.PI / 180); g.drawImage(im, -iw / 2, -ih / 2, iw, ih); g.restore(); } still(); continue; }
    if (im && it.crop) { const [cx, cy, cs, ar] = it.crop, k = w / h, sw = k >= 1 ? cs : cs * k, sh = sw * ar / k, at = (c, z) => Math.max(0, Math.min(1 - z, c / 100 - z / 2));
      g.drawImage(im, at(cx, sw) * im.width, at(cy, sh) * im.height, sw * im.width, sh * im.height, x, y, w, h); continue; }
    if (it.k === "p") { g.fillStyle = "#FFFFFF"; g.fillRect(x, y, w, h); }
    if (im) { const pad = it.k === "p" ? .06 : 0, s = it.k === "p" ? Math.min(w * (1 - 2 * pad) / im.width, h * (1 - 2 * pad) / im.height) : Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); g.restore(); }
    else { g.fillStyle = "#17140F"; g.font = "600 22px Pretendard, sans-serif"; g.fillText((prodById[it.r] || {}).n || "이미지", x + 12, y + 34, w - 24); }
  }
  g.fillStyle = onDark ? "rgba(242,238,230,.6)" : "rgba(23,20,15,.55)"; g.font = "italic 24px 'Instrument Serif', serif"; g.fillText("Atelier · " + b.n, 28, H - 24);
  return cv;
}
async function exportPNG(b) {
  toast("이미지를 만드는 중…");
  const cv = await boardCanvas(b);
  try { const a = document.createElement("a"); a.download = (b.n || "moodboard") + ".png"; a.href = cv.toDataURL("image/png"); a.click(); toast("PNG로 저장했어요"); }
  catch { toast("일부 이미지가 내보내기를 막아서 저장하지 못했어요"); }
}

// ── 인테리어 이미지 만들기: 도면 + 무드보드 → 이미지. A local open-source model server does the work (tools/render-server/).
const RS = "http://127.0.0.1:7861";
const RN = { mode: "topdown", room: "거실", plan: null, planName: "", busy: false, out: [], st: null };
const ROOMS_EN = { 거실: "living room", 침실: "bedroom", 주방: "kitchen", 다이닝: "dining room", 욕실: "bathroom", 서재: "study", 현관: "entrance hall" };
const rsFetch = (p, o = {}, ms = 2500) => fetch(RS + p, { ...o, signal: AbortSignal.timeout(ms) }).then(r => r.json());
const planChoices = () => PROJECTS_.flatMap(j => (j.plan || []).slice(0, 1).map(p => [p[0], j.n]));

P.render = () => {
  const b = curBoard();
  return head("Render", "인테리어 이미지 만들기", "도면을 읽고, 무드보드의 가구·마감재·컬러를 반영한 실내 이미지를 만들어요. 이 노트북의 오픈소스 모델(Stable Diffusion XL + ControlNet + IP-Adapter)로 돌아가서 무료이고, 이미지가 밖으로 나가지 않아요.") +
  `<div class="rn-status" id="rnStatus">${ico("settings", 16)} 로컬 생성 서버 확인 중…</div>
  <div class="rn-grid">
    <section class="rn-form">
      <label>무드보드<select data-rnboard>${S.mood.boards.map(x => `<option value="${x.id}"${x.id === b.id ? " selected" : ""}>${esc(x.n)} (${x.items.length})</option>`).join("")}</select></label>
      <div class="rn-board">${b.items.length ? boardHTML(b) : `<p class="muted small">이 보드가 비어 있어요. <a class="ext" href="#/mood/mine">무드보드</a>에서 먼저 담아 주세요.</p>`}</div>
      <fieldset><legend>만들 이미지</legend>
        <label class="rn-opt"><input type="radio" name="rnmode" value="topdown"${RN.mode === "topdown" ? " checked" : ""}> <b>평면 렌더</b><span>도면의 벽·문·가구 배치를 그대로 따라가는 위에서 본 3D 이미지</span></label>
        <label class="rn-opt"><input type="radio" name="rnmode" value="room"${RN.mode === "room" ? " checked" : ""}> <b>방 이미지</b><span>눈높이에서 본 한 방의 사진. 도면은 방 종류·비율 참고용이에요</span></label>
      </fieldset>
      <label>방<select data-rnroom>${Object.keys(ROOMS_EN).map(r => `<option${r === RN.room ? " selected" : ""}>${r}</option>`).join("")}</select></label>
      <label>도면 이미지<input type="file" accept="image/*" data-rnfile></label>
      <label>또는 레퍼런스 도면<select data-rnref><option value="">고르기</option>${planChoices().map(([p, n]) => `<option value="${esc(p)}">${esc(n)}</option>`).join("")}</select></label>
      <div class="rn-plan" id="rnPlan">${RN.plan ? `<img src="${RN.plan}" alt="선택한 도면"><small>${esc(RN.planName)}</small>` : `<small class="muted">도면을 고르면 여기 보여요. 평면 렌더는 도면이 꼭 필요해요.</small>`}</div>
      <label>스타일 메모 (선택)<input type="text" data-rnstyle placeholder="예: warm minimalism, oak, linen, travertine"></label>
      <label class="rn-row">품질<select data-rnsteps><option value="20">빠르게 (20단계)</option><option value="30" selected>보통 (30단계)</option><option value="40">공들여 (40단계)</option></select></label>
      <button class="btn accent" data-rngo>${ico("board", 16)} 이미지 만들기</button>
    </section>
    <section class="rn-out" id="rnOut">${rnOut()}</section>
  </div>`;
};
const rnOut = () => RN.out.length ? RN.out.map((o, i) => `<figure class="rn-res"><img src="${o.image}" alt="생성한 인테리어 이미지 ${i + 1}">
    <figcaption><small>${esc(o.mode === "topdown" ? "평면 렌더" : o.room + " 이미지")} · seed ${o.seed}</small>
    <div class="row"><a class="btn sm" download="atelier-render-${o.seed}.png" href="${o.image}">${ico("out", 14)} 저장</a><button class="btn line sm" data-rnadd="${i}">무드보드에 담기</button>${o.control ? `<button class="btn line sm" data-rnctl="${i}">인식한 도면 선</button>` : ""}</div>
    <details><summary class="small muted">프롬프트</summary><p class="small">${esc(o.prompt)}</p></details></figcaption></figure>`).join("")
  : `<div class="rn-empty">${ico("board", 34)}<p>만든 이미지가 여기 쌓여요.<br>한 장에 보통 30초–1분 걸려요 (RTX 4070 노트북 기준).</p></div>`;

async function rnHealth() {
  const el = $("#rnStatus"); if (!el) return;
  try {
    const h = await rsFetch("/health");
    RN.st = h.status;
    el.className = "rn-status ok";
    el.innerHTML = `${ico("check", 16)} 로컬 서버 연결됨 · ${esc(h.gpu || "GPU")} · ${h.status === "ready" ? "모델 준비됨" : h.status === "loading" ? "모델 불러오는 중 (첫 실행은 1–2분)" : h.status === "error" ? "오류: " + esc(h.err || "") : "첫 생성 때 모델을 불러와요"}`;
    if (h.status === "idle") rsFetch("/load", { method: "POST" }).catch(() => {});
    if (h.status === "loading") setTimeout(rnHealth, 4000);
  } catch {
    RN.st = null; el.className = "rn-status off";
    el.innerHTML = `${ico("x", 16)} 로컬 생성 서버가 꺼져 있어요. 이 노트북에서 <code>tools\\render-server\\start.bat</code>를 실행한 뒤 이 페이지를 새로고침하세요. <button class="btn line sm" data-rnretry>다시 확인</button>`;
  }
}
const fileToURL = f => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
async function urlToData(u) {
  const im = await loadImg(u); if (!im) return null;
  const c = document.createElement("canvas"), s = Math.min(1, 1600 / Math.max(im.width, im.height));
  c.width = im.width * s; c.height = im.height * s; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
  try { return c.toDataURL("image/png"); } catch { return null; }
}
async function rnGo() {
  if (RN.busy) return;
  const b = curBoard();
  if (RN.mode === "topdown" && !RN.plan) { toast("평면 렌더에는 도면이 필요해요"); return; }
  if (!b.items.length && !$("[data-rnstyle]").value.trim()) { toast("무드보드를 채우거나 스타일 메모를 적어 주세요"); return; }
  RN.busy = true; const btn = $("[data-rngo]"); btn.disabled = true; btn.innerHTML = `<span class="spin"></span> 만드는 중…`;
  try {
    const board = b.items.length ? (await boardCanvas(b)).toDataURL("image/png") : null;
    const items = [...new Set(b.items.filter(i => i.k === "p").map(i => i.r))].map(id => prodById[id]).filter(Boolean).map(p => ({ n: p.n, b: p.b, m: p.m }));
    const body = { mode: RN.mode, room: ROOMS_EN[RN.room], plan: RN.plan, moodboard: board, items, palette: b.items.filter(i => i.k === "c").map(i => i.r),
      style: [b.n, $("[data-rnstyle]").value].filter(Boolean).join(", "), steps: +$("[data-rnsteps]").value };
    const r = await rsFetch("/render", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, 600000);
    RN.out.unshift({ ...r, mode: RN.mode, room: RN.room }); $("#rnOut").innerHTML = rnOut();
  } catch (e) { toast(board_err(e)); }
  finally { RN.busy = false; btn.disabled = false; btn.innerHTML = `${ico("board", 16)} 이미지 만들기`; }
}
const board_err = e => /board|taint|SecurityError/i.test(String(e)) ? "무드보드 이미지 일부를 읽지 못했어요" : "생성 서버에 연결하지 못했어요. start.bat가 켜져 있는지 확인해 주세요";

AFTER.render = () => {
  rnHealth();
  const root = $("#view"), on = () => !!$("#rnOut");
  root.onclick = e => {
    if (!on()) return; const t = e.target;
    if (t.closest("[data-rngo]")) rnGo();
    if (t.closest("[data-rnretry]")) rnHealth();
    const a = t.closest("[data-rnadd]"); if (a) { addToBoard("i", RN.out[+a.dataset.rnadd].image); }
    const c = t.closest("[data-rnctl]"); if (c) { const w = window.open(); w && (w.document.body.innerHTML = `<img src="${RN.out[+c.dataset.rnctl].control}" style="max-width:100%">`); }
  };
  root.onchange = async e => {
    if (!on()) return; const t = e.target;
    if (t.matches("[data-rnboard]")) { S.mood.cur = t.value; save(); rerender(); }
    if (t.name === "rnmode") RN.mode = t.value;
    if (t.matches("[data-rnroom]")) RN.room = t.value;
    if (t.matches("[data-rnfile]") && t.files[0]) { RN.plan = await fileToURL(t.files[0]); RN.planName = t.files[0].name; $("#rnPlan").innerHTML = `<img src="${RN.plan}" alt="선택한 도면"><small>${esc(RN.planName)}</small>`; }
    if (t.matches("[data-rnref]") && t.value) { const n = t.selectedOptions[0].textContent; $("#rnPlan").innerHTML = `<small class="muted">도면 불러오는 중…</small>`;
      RN.plan = await urlToData(src(t.value, 1280)); RN.planName = n;
      $("#rnPlan").innerHTML = RN.plan ? `<img src="${RN.plan}" alt="${esc(n)} 도면"><small>${esc(n)}</small>` : `<small class="muted">이 도면을 불러오지 못했어요. 다른 도면을 골라 주세요.</small>`; }
  };
  root.oninput = root.onpointerdown = null;
};
