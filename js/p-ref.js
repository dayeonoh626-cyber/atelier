/* Atelier — 레퍼런스: 실제 도면 + 그 도면으로 지어진 실내 */
"use strict";
const SIZES = [["all", "전체 면적"], ["s", "20평 이하", 0, 66], ["m", "20–40평", 66, 132], ["l", "40–80평", 132, 264], ["xl", "80평 이상", 264, 1e9]];
const inSize = (j, z) => { if (z === "all") return true; const s = SIZES.find(x => x[0] === z); return j.area && j.area >= s[2] && j.area < s[3]; };
const mapUrl = q => `https://www.google.com/maps/search/?api=1&query=${enc(q)}`;

const ERAS = [["all", "전체 시대"], ["recent", "최근 5년 (2021–)"], ["modern", "현대 (2000–2020)"], ["classic", "클래식·타임리스"]];
const KINDS = ["주거", "카페", "상업", "오피스", "숙박", "뮤지엄·공공", "기타"];
const REF_STEP = 36;
const refList = (t, z, e, q = "") => { const hit = refMatch(q); return PROJECTS_.filter(j => (e === "all" || j.era === e) && (t === "all" || j.kind === t) && inSize(j, z) && hit(j)); };
const refHref = (t, z, e, q) => `#/ref/${enc(t)}/${z}/${e}${q ? "/" + enc(q) : ""}`;
AFTER.ref = (t = "all", z = "all", e = "all") => {
  const i = $("#refq"); let tm;
  const show = q => { const h = refHref(t, z, e, q); history.replaceState(null, "", h); curRoute = h.slice(2); $("#refBody").innerHTML = refBody(t, z, e, q); };
  i?.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => show(i.value.trim()), 150); });
  $("#view").onclick = ev => {
    if (ev.target.closest("[data-tosites]")) { $("#sites").scrollIntoView(); return; }
    const k = ev.target.closest("[data-kw]"); if (k && i) { i.value = i.value.trim() === k.dataset.kw ? "" : k.dataset.kw; const x = k.closest(".rail")?.scrollLeft || 0; show(i.value); const n = $("#refBody .kw-rail"); if (n) n.scrollLeft = x; return; }
    const m = ev.target.closest("[data-refmore]"); if (!m) return;
    const arr = refList(...m.dataset.refmore.split("|")), g = $("#refGrid"), n = g.children.length;
    g.insertAdjacentHTML("beforeend", arr.slice(n, n + REF_STEP).map(jcard).join(""));
    if (g.children.length >= arr.length) m.parentElement.remove(); else m.querySelector("span").textContent = arr.length - g.children.length;
  };
};
const refBody = (t, z, e, q) => {
  const hit = refMatch(q), all = PROJECTS_.filter(hit), types = KINDS.filter(k => PROJECTS_.some(j => j.kind === k));
  const byE = all.filter(j => e === "all" || j.era === e), byT = byE.filter(j => t === "all" || j.kind === t), arr = byT.filter(j => inSize(j, z));
  const some = (xs, cur) => xs.filter(([v, , n]) => !q || n || v === cur); // while searching, leave out filters with nothing in them
  return `<div class="chips rail kw-rail" role="group" aria-label="키워드">${KW_TOP.map(k => `<button class="chip ${k === q ? "on" : ""}" data-kw="${esc(k)}" aria-pressed="${k === q}">${esc(k)} <span class="n">${kwCount(k)}</span></button>`).join("")}</div>
    <details class="kw-all"${KW_RULES.some(r => r[0] === q && !KW_TOP.includes(q)) ? " open" : ""}><summary>재료 · 색 키워드</summary>${["재료", "색"].map(g => `<div class="kw-row"><b>${g}</b>${KW_RULES.filter(r => r[1] === g).map(([k]) => `<button class="chip ${k === q ? "on" : ""}" data-kw="${esc(k)}" aria-pressed="${k === q}">${esc(k)}</button>`).join("")}</div>`).join("")}</details>` +
    chips(some(ERAS.map(([v, n]) => [v, n, v === "all" ? all.length : all.filter(j => j.era === v).length]), e), e, v => refHref(t, z, v, q), "rail") +
    chips(some([["all", "전체", byE.length], ...types.map(x => [x, x, byE.filter(j => j.kind === x).length])], t), t, v => refHref(v, z, e, q), "rail") +
    chips(some(SIZES.map(([v, n]) => [v, n, byT.filter(j => inSize(j, v)).length]), z), z, v => refHref(t, v, e, q), "rail") +
    (q ? `<p class="ref-count" role="status"><b>${esc(q)}</b> 레퍼런스 ${arr.length}곳</p>` : `<p class="small"><button class="btn line sm" data-tosites>레퍼런스 사이트 ${(window.SITES || []).reduce((n, g) => n + g[2].length, 0)}곳 바로 보기 ${ico("arrow", 14)}</button></p>`) +
    (arr.length ? `<div class="jgrid" id="refGrid">${arr.slice(0, REF_STEP).map(jcard).join("")}</div>${arr.length > REF_STEP ? `<div class="ref-more"><button class="btn line" data-refmore="${esc([t, z, e, q].join("|"))}">더 보기 <span class="muted">${arr.length - REF_STEP}</span></button></div>` : ""}`
      : empty("plan", "조건에 맞는 공간이 없어요", q ? "다른 단어로 찾거나 위의 키워드를 눌러 보세요. 나라, 도시, 재료, 색, 설계자 이름으로도 찾을 수 있어요." : "면적이 공개되지 않은 집은 ‘전체 면적’에서만 보여요."));
};
P.ref = (t = "all", z = "all", e = "all", q = "") => {
  if (!PROJECTS_.length) return head("References", "레퍼런스", "") + empty("plan", "레퍼런스를 준비하고 있어요", "");
  return head("Plans & Interiors", "레퍼런스", `최근 5년의 집·카페·매장·오피스·호텔·뮤지엄부터 시대를 넘는 명작까지 ${PROJECTS_.length}곳. 도면과 방별 사진, 면적·위치·설계자·쓰인 가구를 나란히 보며 스타일링 아이디어를 바로 찾아보세요.`) + weeklyBar() +
    `<div class="search-box">${ico("search", 20)}<input type="search" id="refq" value="${esc(q)}" placeholder="유리블록, 파란 주방, 스페인 카페…" aria-label="레퍼런스 검색" autocomplete="off" enterkeyhint="search"></div>` +
    `<div id="refBody">${refBody(t, z, e, q)}</div>` + sitesBlock();
};
// 레퍼런스 사이트: where to research, look up products and buy (js/data-sites.js)
const sitesBlock = () => (window.SITES || []).length ? `<section class="sites" id="sites">${sh("레퍼런스 사이트")}
  <p class="muted">프로젝트를 찾고, 제품 사양을 확인하고, 실제로 사는 곳까지. 현업에서 자주 쓰는 사이트를 모았어요.</p>
  ${SITES.map(([g, d, xs]) => `<div class="site-group"><h3>${esc(g)}<span>${esc(d)}</span></h3><ul>${xs.map(([n, u, t, c]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(n)}${c ? ` ${flags([c])}` : ""}</b><span>${esc(t)}</span>${ico("out", 15)}</a></li>`).join("")}</ul></div>`).join("")}</section>` : "";

// one room: what it is, its plan, its photos and the pieces in it (close-up + facts, linked to the product page)
function itemCard(it) {
  const p = it.pid && prodById[it.pid], img = it.img || p?.img, href = p ? `#/p/${p.id}` : "";
  const face = img ? `<span class="fr contain"><img src="${esc(cpath(img) ? src(img, 330) : img)}" alt="${esc(it.n)}" loading="lazy" referrerpolicy="no-referrer" onload="imgOk(this)" onerror="imgRetry(this)"></span>` : `<span class="fr ok">${typo(it.n, it.b || "")}</span>`;
  const body = `<span class="eyebrow">${esc(it.b || p?.b || "")}</span><b>${esc(it.ko || it.n)}</b>
    <span class="muted small">${esc([it.d || p?.d, it.y || p?.y].filter(Boolean).join(", "))}</span>
    ${it.m ? `<span class="small">${esc(it.m)}</span>` : ""}${it.note ? `<span class="small note-line">${esc(it.note)}</span>` : ""}`;
  return href ? `<a class="icard" href="${href}">${face}<span class="in">${body}<span class="go small">제품 정보 ${ico("arrow", 13)}</span></span></a>` : `<div class="icard">${face}<span class="in">${body}</span></div>`;
}
function roomsBlock(j) {
  const R = j.rooms;
  return `<div class="rooms">${R.length > 1 ? `<div class="chips rail" role="tablist">${R.map((r, k) => `<button class="chip ${k ? "" : "on"}" role="tab" aria-selected="${!k}" data-roomtab="${k}">${esc(r.n)}${(r.items || []).length ? `<span class="n">${r.items.length}</span>` : ""}</button>`).join("")}</div>` : ""}
  ${R.map((r, k) => `<div class="room" data-roompane="${k}" ${k ? "hidden" : ""}>
    <div class="room-head"><h3>${esc(r.n)}<span class="latin">${esc(r.en || "")}</span></h3>${r.area ? `<span class="muted">${r.area}㎡ · ${pyeong(r.area)}평</span>` : ""}</div>
    ${r.t ? `<p>${esc(r.t)}</p>` : ""}
    <div class="room-media" data-lbset>${r.plan ? `<button class="room-plan fr contain plan" data-full="${esc(src(r.plan[0], 1280))}" data-file="${esc(fileOf(r.plan[0]))}" data-desc="${esc(r.plan[1] || "도면")}" data-cap="${esc(j.n + " · " + r.n)}" aria-label="${esc(r.n)} 도면 크게 보기"><img src="${esc(src(r.plan[0], 960))}" alt="${esc(r.n + " 도면")}" loading="lazy" onload="imgOk(this)" onerror="imgRetry(this)"><span class="tag">도면</span></button>` : ""}
      ${(r.img || []).length ? gallery(r.img.map(([p, c, d, cr]) => [p, c || r.n, d || "", "", "", cr, j.src]), "", 6) : ""}</div>
    ${(r.items || []).length ? `<h4 class="room-sub">이 방의 가구 · 소품</h4><div class="igrid">${r.items.map(itemCard).join("")}</div>` : ""}
  </div>`).join("")}</div>`;
}
P.project = id => {
  const i = PROJECTS_.findIndex(j => j.id === id), j = PROJECTS_[i]; if (!j) return P.ref();
  const prev = PROJECTS_[i - 1], next = PROJECTS_[i + 1];
  const des = desOfText(j.d), prods = prodsInProject(j), arch = j.ar && moveByKey("a", j.ar);
  const sameD = PROJECTS_.filter(x => x !== j && des.some(d => projsOfDes(d).includes(x))).slice(0, 4);
  const hero = j.img?.[0]?.[0] || j.plan?.[0]?.[0];
  S.last = { h: location.hash, t: j.n }; save();
  const plans = j.plan || [];
  const secs = [
    plans.length && ["도면", `<div class="plan-viewer" data-lbset>
      ${plans.length > 1 ? `<div class="tabs" role="tablist">${plans.map((p, k) => `<button role="tab" data-plantab="${k}" class="${k ? "" : "on"}" aria-selected="${!k}">${esc(p[1] || `도면 ${k + 1}`)}</button>`).join("")}</div>` : ""}
      ${plans.map((p, k) => `<div class="stage" data-planpane="${k}" ${k ? "hidden" : ""}><button data-plan data-full="${esc(src(p[0], 1280))}" data-file="${esc(fileOf(p[0]))}" data-desc="${esc(p[1] || "평면도")}" data-cap="${esc(j.n)}" aria-label="도면 크게 보기"><img src="${esc(src(p[0], 960))}" alt="${esc(j.n + " " + (p[1] || "도면"))}" loading="lazy" onerror="imgRetry(this)"></button>
        <div class="pcap" style="width:100%"><span>${esc(p[1] || "")}</span>${cpath(p[0]) ? `<a href="https://commons.wikimedia.org/wiki/File:${enc(fileOf(p[0]))}" target="_blank" rel="noopener">출처 · Wikimedia Commons</a>` : `<a href="${esc(j.src || p[0])}" target="_blank" rel="noopener">${esc(p[3] || "출처")} · 원본</a>`}</div></div>`).join("")}
    </div><p class="muted small" style="margin-top:10px">도면을 누르면 크게 볼 수 있어요.</p>`],
    !plans.length && j.planUrl && ["도면", `<p>이 집의 도면은 저작권 때문에 여기에 싣지 않고, 공식 발표 페이지로 연결해요.</p><a class="btn line" href="${esc(j.planUrl)}" target="_blank" rel="noopener">도면 보기 ${ico("out", 15)}</a>`],
    (j.pts || []).length && ["평면 읽기", `<ol class="points">${j.pts.map(x => `<li><span>${esc(x)}</span></li>`).join("")}</ol>`],
    (j.rooms || []).length && ["방별로 보기", roomsBlock(j)],
    (j.img || []).length && ["실내 · 외관 사진", gallery(j.img.map(([p, c, , cr]) => [p, j.n, c, "", "", cr, j.src]), "", 12)],
    (j.det || []).length && ["디테일 클로즈업", gallery(j.det.map(([p, c, d, cr]) => [p, c || j.n, d || "", "", "", cr, j.src]), "lg", 12)],
    (j.prod || []).length && ["이 집의 가구 · 제품", `${list(j.prod.map(esc))}${prods.length ? `<div class="hscroll" style="margin-top:18px">${prods.map(pcard).join("")}</div>` : ""}`],
    ["찾아가기", `<p>${esc(j.loc)}${j.visit ? ` — ${esc(j.visit)}` : ""}</p><a class="btn line sm" href="${mapUrl(j.en + " " + j.loc)}" target="_blank" rel="noopener">지도에서 보기 ${ico("out", 15)}</a>${j.src ? ` <a class="btn line sm" href="${esc(j.src)}" target="_blank" rel="noopener">공식 프로젝트 페이지 ${ico("out", 15)}</a>` : ""}${j.wiki ? ` <a class="btn line sm" href="https://en.wikipedia.org/wiki/${enc(j.wiki.replace(/ /g, "_"))}" target="_blank" rel="noopener">Wikipedia ${ico("out", 15)}</a>` : ""}`],
  ].filter(Boolean);
  return `<nav class="crumb" aria-label="위치"><a href="#/ref">레퍼런스</a>${ico("chev", 14)}<span>${esc(j.type || "")}</span>${ico("chev", 14)}<b>${esc(j.n)}</b></nav>
  <section class="detail-hero fade">${hero ? `<img src="${esc(src(hero, 960))}" alt="${esc(j.n)}" onerror="imgRetry(this)">` : `<div class="gen" style="background:#6B5A44"></div>`}
    <div class="in">${kicker("ref", j.type)}<h1>${esc(j.n)}</h1><div class="latin">${esc(j.en)}</div></div></section>
  <div class="specbar">
    <div><small>설계</small><b>${des.length ? `<a class="ext" href="#/designer/${des[0].id}">${esc(j.d)}</a>` : esc(j.d)}</b></div>
    <div><small>연도</small><b>${esc(j.y)}</b></div>
    <div><small>위치</small><b><a class="ext" href="${mapUrl(j.en + " " + j.loc)}" target="_blank" rel="noopener">${esc(j.loc)}</a></b></div>
    <div><small>면적</small>${j.area ? `<span class="big">${j.area}㎡</span> <b>${pyeong(j.area)}평</b>` : `<b class="muted">공개 자료 없음</b>`}${j.an ? `<div class="muted small" style="margin-top:2px">${esc(j.an)}</div>` : ""}</div>
    <div><small>유형</small><b>${esc(j.type || "")}</b></div>
  </div>
  <div class="art-layout"><article class="prose">
    <p class="lead">${esc(j.t)}</p>${(j.tags || []).length ? `<div class="chips" aria-label="키워드">${j.tags.map(k => `<a class="chip" href="${refHref("all", "all", "all", k)}">#${esc(k)}</a>`).join("")}</div>` : ""}<div class="row">${bmWide("j:" + j.id)}</div>
    ${secs.map((x, k) => `<section class="sec" id="ch-${k}"><h2><span class="num">${String(k + 1).padStart(2, "0")}</span>${x[0]}</h2>${x[1]}</section>`).join("")}
  </article>
  <aside class="side-col">
    <div class="card pad toc"><h3>목차</h3>${secs.map((x, k) => `<a href="#ch-${k}" data-toc="${k}">${x[0]}</a>`).join("")}</div>
    ${des.length ? `<div class="card pad"><h3>설계자</h3>${des.map(d => `<a class="rel" href="#/designer/${d.id}">${esc(d.n)}<span class="muted small" style="margin-left:auto">${esc(d.y || "")}</span></a>`).join("")}</div>` : ""}
    ${(j.st || []).length || arch ? `<div class="card pad"><h3>양식</h3>${(j.st || []).map(styleById).filter(Boolean).map(s => `<a class="rel" href="#/style/${s.id}">${esc(s.n)}<span class="muted small" style="margin-left:auto">인테리어</span></a>`).join("")}${arch ? `<a class="rel" href="${arch.href}">${esc(arch.n)}<span class="muted small" style="margin-left:auto">건축</span></a>` : ""}</div>` : ""}
    ${sameD.length ? `<div class="card pad"><h3>같은 설계자</h3>${sameD.map(x => `<a class="rel" href="#/project/${x.id}">${esc(x.n)}<span class="muted small" style="margin-left:auto">${esc(String(x.y).slice(0, 4))}</span></a>`).join("")}</div>` : ""}
  </aside></div>
  <nav class="pager" aria-label="이전·다음 집">${prev ? `<a href="#/project/${prev.id}">${ico("back", 18)}<span><small>이전</small>${esc(prev.n)}</span></a>` : "<span></span>"}${next ? `<a href="#/project/${next.id}" style="text-align:right;justify-content:flex-end"><span><small>다음</small>${esc(next.n)}</span>${ico("chev", 18)}</a>` : ""}</nav>`;
};
// tabs: plan sheets and rooms share one pattern (button[data-<k>tab] ↔ [data-<k>pane])
const bindTabs = k => $$(`[data-${k}tab]`).forEach(b => b.addEventListener("click", () => {
  $$(`[data-${k}tab]`).forEach(x => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", on); });
  $$(`[data-${k}pane]`).forEach(p => p.hidden = p.dataset[k + "pane"] !== b.dataset[k + "tab"]);
}));
AFTER.project = () => { bindTabs("plan"); bindTabs("room"); };
