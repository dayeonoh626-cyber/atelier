/* Atelier — 무드보드: 제품·마감재·컬러·레퍼런스 사진을 한 장에 조합하고, 쓴 제품 목록과 함께 저장/내보내기.
   State lives in S.mood = { boards: [{ id, n, t, items: [{ id, k, r, x, y, w, h, z }] }], cur }.
   k: "p" product id · "i" image (Commons path or URL) · "c" colour hex · "t" text. x/y/w/h are % of the board (4:3). */
S.mood = S.mood || { boards: [], cur: null };
const MB = { tab: "p", q: "", cat: "all", sel: null };
const uid = () => Math.random().toString(36).slice(2, 9);
const curBoard = () => {
  let b = S.mood.boards.find(x => x.id === S.mood.cur);
  if (!b) { b = S.mood.boards[0] || newBoard("첫 무드보드"); S.mood.cur = b.id; }
  return b;
};
function newBoard(n) { const b = { id: uid(), n, t: Date.now(), items: [] }; S.mood.boards.unshift(b); S.mood.cur = b.id; save(); return b; }
const FINISH_CATS = () => PCATS_.filter(c => c.g === "마감재").map(c => c.id);
const imgOf = it => it.k === "p" ? prodImg(prodById[it.r] || {}) : it.r;
const shown = u => !u ? "" : cpath(u) ? src(u, 640) : u;

// default size per kind; new items cascade so they never land exactly on top of each other
function addItem(k, r) {
  const b = curBoard(), n = b.items.length;
  const size = { p: [24, 32], i: [34, 34], c: [11, 14.6], t: [26, 10] }[k];
  const it = { id: uid(), k, r, x: 4 + (n * 7) % 60, y: 5 + (n * 9) % 52, w: size[0], h: size[1], z: n + 1 };
  b.items.push(it); b.t = Date.now(); save(); return it;
}
function addToBoard(k, r, label) { addItem(k, r); toast(`무드보드 “${curBoard().n}”에 담았어요`); if (label) $$(`[data-mbadd="${CSS.escape(label)}"]`).forEach(x => x.classList.add("on")); }

// ── the board
const itemHTML = it => {
  const p = it.k === "p" && prodById[it.r];
  const body = it.k === "c" ? `<span class="sw" style="background:${esc(it.r)}"></span><small>${esc(it.r)}</small>`
    : it.k === "t" ? `<span class="note" contenteditable="true" spellcheck="false" data-mbtext>${esc(it.r)}</span>`
    : `<img src="${esc(shown(imgOf(it)))}" alt="${esc(p ? p.n : "")}" draggable="false" referrerpolicy="no-referrer" onerror="imgRetry(this)">${p ? `<small>${esc(p.b)} · ${esc(p.n)}</small>` : ""}`;
  return `<div class="mb-it k-${it.k}${MB.sel === it.id ? " sel" : ""}" data-it="${it.id}" style="left:${it.x}%;top:${it.y}%;width:${it.w}%;height:${it.h}%;z-index:${it.z}" tabindex="0">${body}<span class="mb-rs" data-rs aria-hidden="true"></span></div>`;
};
const boardHTML = b => `<div class="mb-board" id="mbBoard">${b.items.length ? b.items.map(itemHTML).join("") : `<div class="mb-empty">${ico("board", 34)}<p>오른쪽 재료함에서 제품·마감재·컬러·사진을 눌러 담아 보세요.<br>끌어서 옮기고, 모서리로 크기를 바꿀 수 있어요.</p></div>`}</div>`;

// ── what's on the board, as a buying list
function specList(b) {
  const ps = [...new Set(b.items.filter(i => i.k === "p").map(i => i.r))].map(id => prodById[id]).filter(Boolean);
  const cs = b.items.filter(i => i.k === "c").map(i => i.r);
  if (!ps.length && !cs.length) return "";
  return `<section class="section">${sh("이 보드의 제품 · 컬러")}
    ${ps.length ? `<div class="mb-spec">${ps.map(p => `<a href="#/p/${p.id}">${fr(prodImg(p), p.n, { cls: "contain", empty: typo(p.n, p.b) })}<span><span class="eyebrow">${esc(p.b)}</span><b>${esc(p.ko || p.n)}</b><small>${esc([p.d, p.y].filter(Boolean).join(", "))}</small>${p.pr ? `<small>${tier(p.pr)}</small>` : ""}<small>${flags(brandAvail(p.b))}</small></span></a>`).join("")}</div>` : ""}
    ${cs.length ? `<div class="mb-cols">${cs.map(c => `<button data-copy="${esc(c)}"><span style="background:${esc(c)}"></span>${esc(c)}</button>`).join("")}</div>` : ""}</section>`;
}

// ── the material drawer
const MB_TABS = [["p", "제품"], ["f", "마감재"], ["c", "컬러"], ["i", "레퍼런스 사진"], ["s", "저장함"]];
function drawer() {
  const q = fold(MB.q), match = p => !q || fold([p.n, p.ko, p.b, p.d].join(" ")).includes(q);
  let body = "";
  if (MB.tab === "p" || MB.tab === "f") {
    const fin = FINISH_CATS(), pool = PRODUCTS_.filter(p => (MB.tab === "f") === fin.includes(p.c));
    const cats = PCATS_.filter(c => pool.some(p => p.c === c.id));
    const xs = pool.filter(p => (MB.cat === "all" || p.c === MB.cat) && match(p)).slice(0, 80);
    body = `<input class="mb-q" type="search" placeholder="이름·브랜드·디자이너" value="${esc(MB.q)}" data-mbq aria-label="재료 검색">
      <div class="chips mb-cats">${[["all", "전체"], ...cats.map(c => [c.id, c.n])].map(([v, n]) => `<button class="chip${MB.cat === v ? " on" : ""}" data-mbcat="${v}">${esc(n)}</button>`).join("")}</div>
      <div class="mb-src">${xs.map(p => `<button data-mbp="${p.id}" title="${esc(p.b + " · " + p.n)}">${fr(prodImg(p), p.n, { cls: "contain", empty: typo(p.n, p.b) })}<small>${esc(p.ko || p.n)}</small></button>`).join("") || `<p class="muted small">맞는 제품이 없어요.</p>`}</div>`;
  } else if (MB.tab === "c") {
    const pals = [...(window.PALETTES || []).map(p => [p.n, p.c]), ...STYLES.filter(s => s.pal).map(s => [s.n, s.pal])];
    body = `<label class="mb-pick">직접 고르기 <input type="color" value="#C8B79E" data-mbcolor></label>
      ${pals.map(([n, cs]) => `<div class="mb-pal"><small>${esc(n)}</small><div>${cs.map(c => `<button data-mbc="${esc(c)}" style="background:${esc(c)}" aria-label="${esc(c)}"></button>`).join("")}<button class="all" data-mbpal="${esc(cs.join(","))}">전부</button></div></div>`).join("")}`;
  } else if (MB.tab === "i") {
    const imgs = PROJECTS_.flatMap(j => [...(j.rooms || []).flatMap(r => (r.img || []).map(x => [x[0], `${j.n} · ${r.n}`])), ...(j.img || []).map(x => [x[0], j.n])]);
    const seen = new Set(), xs = imgs.filter(([p, c]) => !seen.has(p) && seen.add(p) && (!q || fold(c).includes(q))).slice(0, 90);
    body = `<input class="mb-q" type="search" placeholder="집 이름으로 찾기" value="${esc(MB.q)}" data-mbq aria-label="사진 검색">
      <div class="mb-src pics">${xs.map(([p, c]) => `<button data-mbi="${esc(p)}" title="${esc(c)}">${fr(p, c, { w: 330 })}</button>`).join("")}</div>`;
  } else {
    const ks = Object.keys(S.bm), ps = ks.filter(k => k.startsWith("p:")).map(k => prodById[k.slice(2)]).filter(Boolean);
    body = ps.length ? `<div class="mb-src">${ps.map(p => `<button data-mbp="${p.id}">${fr(prodImg(p), p.n, { cls: "contain", empty: typo(p.n, p.b) })}<small>${esc(p.ko || p.n)}</small></button>`).join("")}</div>`
      : `<p class="muted small">제품 카드의 저장 버튼으로 담아둔 제품이 여기 모여요.</p>`;
  }
  return `<div class="mb-tabs" role="tablist">${MB_TABS.map(([v, n]) => `<button role="tab" aria-selected="${MB.tab === v}" class="${MB.tab === v ? "on" : ""}" data-mbtab="${v}">${n}</button>`).join("")}</div>
    <div class="mb-body">${body}</div>
    <button class="btn line sm" data-mbnote style="margin-top:12px">${ico("details", 15)} 메모 추가</button>`;
}

P.mood = () => {
  const b = curBoard();
  return `<header class="page-head fade"><div class="eyebrow">Moodboard</div><h1>무드보드</h1><p>제품·마감재·컬러·실제 공간 사진을 한 장에 놓고 조합해 보세요. 보드에 쓴 제품은 아래에 구매처와 함께 정리돼요.</p></header>
  <div class="mb-bar">
    <select data-mbboard aria-label="보드 고르기">${S.mood.boards.map(x => `<option value="${x.id}"${x.id === b.id ? " selected" : ""}>${esc(x.n)}</option>`).join("")}</select>
    <input class="mb-name" value="${esc(b.n)}" data-mbname aria-label="보드 이름">
    <button class="btn line sm" data-mbnew>새 보드</button><button class="btn line sm" data-mbdup>복제</button>
    <span class="sp"></span>
    <button class="btn line sm" data-mbauto>자동 배치</button><button class="btn line sm" data-mbclear>비우기</button>
    <button class="btn sm" data-mbpng>${ico("out", 15)} PNG 저장</button>
    <a class="btn accent sm" href="#/render">인테리어 이미지 만들기</a>
  </div>
  <div class="mb-wrap"><div class="mb-stage">${boardHTML(b)}<p class="muted small">선택한 항목: Delete 키로 지우기 · [ ] 키로 앞뒤 순서</p></div><aside class="mb-drawer" id="mbDrawer">${drawer()}</aside></div>
  <div id="mbSpec">${specList(b)}</div>`;
};

// ── interactions
const mbRefresh = (what = "all") => {
  const b = curBoard();
  if (what !== "drawer") { const bd = $("#mbBoard"); if (bd) bd.outerHTML = boardHTML(b); $("#mbSpec") && ($("#mbSpec").innerHTML = specList(b)); }
  if (what !== "board") { const d = $("#mbDrawer"); if (d) d.innerHTML = drawer(); }
};
function autoLayout(b) {
  // products and photos in a loose grid, colours as a strip along the bottom, notes top-left
  const big = b.items.filter(i => i.k === "p" || i.k === "i"), cs = b.items.filter(i => i.k === "c"), ts = b.items.filter(i => i.k === "t");
  const cols = Math.max(2, Math.ceil(Math.sqrt(big.length * 1.4))), rows = Math.max(1, Math.ceil(big.length / cols)), H = cs.length ? 78 : 94;
  big.forEach((it, n) => { const c = n % cols, r = Math.floor(n / cols), w = 96 / cols, h = (H - 3) / rows;
    Object.assign(it, { x: 2 + c * w + 0.6, y: 3 + r * h + 0.6, w: w - 1.2, h: h - 1.2, z: n + 1 }); });
  cs.forEach((it, n) => Object.assign(it, { x: 2 + n * Math.min(12, 96 / cs.length), y: 82, w: Math.min(11, 96 / cs.length - 1), h: 15, z: 100 + n }));
  const cx = 2 + cs.length * Math.min(12, 96 / Math.max(1, cs.length));
  ts.forEach((it, n) => Object.assign(it, cs.length ? { x: Math.min(70, cx + 2), y: 82 + n * 8, w: 28, h: 8, z: 200 + n } : { x: 70, y: 3 + n * 9, w: 28, h: 8, z: 200 + n }));
}

AFTER.mood = () => {
  const root = $("#view");
  const on = () => !!$("#mbBoard"); // #view is shared by every route: only act on the moodboard screen
  root.onclick = e => {
    if (!on()) return;
    const t = e.target, b = curBoard();
    const tab = t.closest("[data-mbtab]"); if (tab) { MB.tab = tab.dataset.mbtab; MB.cat = "all"; MB.q = ""; mbRefresh("drawer"); return; }
    const cat = t.closest("[data-mbcat]"); if (cat) { MB.cat = cat.dataset.mbcat; mbRefresh("drawer"); return; }
    const p = t.closest("[data-mbp]"); if (p) { addItem("p", p.dataset.mbp); mbRefresh("board"); return; }
    const im = t.closest("[data-mbi]"); if (im) { e.preventDefault(); e.stopPropagation(); addItem("i", im.dataset.mbi); mbRefresh("board"); return; }
    const c = t.closest("[data-mbc]"); if (c) { addItem("c", c.dataset.mbc); mbRefresh("board"); return; }
    const pal = t.closest("[data-mbpal]"); if (pal) { pal.dataset.mbpal.split(",").forEach(x => addItem("c", x)); mbRefresh("board"); return; }
    if (t.closest("[data-mbnote]")) { addItem("t", "메모를 입력하세요"); mbRefresh("board"); return; }
    if (t.closest("[data-mbnew]")) { newBoard("새 무드보드 " + (S.mood.boards.length + 1)); rerender(); return; }
    if (t.closest("[data-mbdup]")) { const nb = newBoard(b.n + " 복사본"); nb.items = b.items.map(i => ({ ...i, id: uid() })); save(); rerender(); return; }
    if (t.closest("[data-mbauto]")) { autoLayout(b); save(); mbRefresh("board"); return; }
    if (t.closest("[data-mbclear]")) { if (confirm("이 보드의 항목을 모두 지울까요?")) { b.items = []; save(); mbRefresh(); } return; }
    if (t.closest("[data-mbpng]")) { exportPNG(b); return; }
    const it = t.closest(".mb-it"); MB.sel = it ? it.dataset.it : null;
    $$(".mb-it").forEach(x => x.classList.toggle("sel", x.dataset.it === MB.sel));
  };
  root.oninput = e => {
    if (!on()) return;
    if (e.target.matches("[data-mbq]")) { MB.q = e.target.value; const pos = e.target.selectionStart; mbRefresh("drawer"); const q = $("[data-mbq]"); q.focus(); q.setSelectionRange(pos, pos); }
    if (e.target.matches("[data-mbname]")) { const b = curBoard(); b.n = e.target.value || "무제"; save(); const o = $(`[data-mbboard] option[value="${b.id}"]`); if (o) o.textContent = b.n; }
    if (e.target.matches("[data-mbtext]")) { const it = curBoard().items.find(i => i.id === e.target.closest(".mb-it").dataset.it); if (it) { it.r = e.target.textContent; save(); } }
  };
  root.onchange = e => {
    if (!on()) return;
    if (e.target.matches("[data-mbboard]")) { S.mood.cur = e.target.value; save(); rerender(); }
    if (e.target.matches("[data-mbcolor]")) { addItem("c", e.target.value.toUpperCase()); mbRefresh("board"); }
  };
  // drag to move, corner to resize (pointer events: mouse, pen and touch)
  root.onpointerdown = e => {
    if (!on()) return;
    const el = e.target.closest(".mb-it"); if (!el || e.target.closest("[data-mbtext]") && !e.target.closest("[data-rs]")) return;
    const bd = $("#mbBoard"), R = bd.getBoundingClientRect(), it = curBoard().items.find(i => i.id === el.dataset.it); if (!it) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    MB.sel = it.id; $$(".mb-it").forEach(x => x.classList.toggle("sel", x === el));
    const rs = !!e.target.closest("[data-rs]"), sx = e.clientX, sy = e.clientY, o = { ...it }, ratio = it.k === "c" ? 0 : o.w / o.h;
    const move = ev => {
      const dx = (ev.clientX - sx) / R.width * 100, dy = (ev.clientY - sy) / R.height * 100;
      if (rs) { it.w = Math.max(5, Math.min(100 - it.x, o.w + dx)); it.h = ratio && !ev.shiftKey ? it.w / ratio : Math.max(4, Math.min(100 - it.y, o.h + dy)); }
      else { it.x = Math.max(-it.w / 2, Math.min(100 - it.w / 2, o.x + dx)); it.y = Math.max(-it.h / 2, Math.min(100 - it.h / 2, o.y + dy)); }
      Object.assign(el.style, { left: it.x + "%", top: it.y + "%", width: it.w + "%", height: it.h + "%" });
    };
    const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); save(); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", up);
  };
  document.onkeydown = e => {
    if (!location.hash.startsWith("#/mood") || !MB.sel || e.target.closest("input, textarea, [contenteditable]")) return;
    const b = curBoard(), it = b.items.find(i => i.id === MB.sel); if (!it) return;
    if (e.key === "Delete" || e.key === "Backspace") { b.items = b.items.filter(i => i !== it); MB.sel = null; save(); mbRefresh("board"); }
    if (e.key === "]") { it.z = Math.max(...b.items.map(i => i.z)) + 1; save(); mbRefresh("board"); }
    if (e.key === "[") { it.z = Math.min(...b.items.map(i => i.z)) - 1; save(); mbRefresh("board"); }
  };
};

// ── PNG export (1600×1200). Images that refuse CORS go through a public image proxy so the canvas stays exportable.
const loadImg = u => new Promise(res => {
  const tryOne = (url, next) => { const im = new Image(); im.crossOrigin = "anonymous"; im.referrerPolicy = "no-referrer"; im.onload = () => res(im); im.onerror = next; im.src = url; };
  tryOne(u, () => tryOne("https://images.weserv.nl/?url=" + encodeURIComponent(u.replace(/^https?:\/\//, "")), () => res(null)));
});
async function boardCanvas(b) {
  const W = 1600, H = 1200, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"); g.fillStyle = "#F7F5F0"; g.fillRect(0, 0, W, H);
  for (const it of [...b.items].sort((x, y) => x.z - y.z)) {
    const x = it.x / 100 * W, y = it.y / 100 * H, w = it.w / 100 * W, h = it.h / 100 * H;
    if (it.k === "c") { g.fillStyle = it.r; g.fillRect(x, y, w, h * .8); g.fillStyle = "#17140F"; g.font = "600 20px Pretendard, sans-serif"; g.fillText(it.r, x, y + h - 4); continue; }
    if (it.k === "t") { g.fillStyle = "#17140F"; g.font = "500 26px 'Noto Serif KR', serif"; g.fillText(it.r, x + 6, y + 32, w - 12); continue; }
    const u = shown(imgOf(it)), im = u && await loadImg(u);
    if (it.k === "p") { g.fillStyle = "#FFFFFF"; g.fillRect(x, y, w, h); }
    if (im) { const s = it.k === "p" ? Math.min(w / im.width, h / im.height) : Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); g.restore(); }
    else { g.fillStyle = "#17140F"; g.font = "600 22px Pretendard, sans-serif"; g.fillText((prodById[it.r] || {}).n || "이미지", x + 12, y + 34, w - 24); }
  }
  g.fillStyle = "rgba(23,20,15,.55)"; g.font = "italic 24px 'Instrument Serif', serif"; g.fillText("Atelier · " + b.n, 28, H - 24);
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
      <div class="rn-board">${b.items.length ? boardHTML(b) : `<p class="muted small">이 보드가 비어 있어요. <a class="ext" href="#/mood">무드보드</a>에서 먼저 담아 주세요.</p>`}</div>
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
