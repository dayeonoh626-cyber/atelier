/* Atelier — 라이브러리: 스타일 사전과 v1의 공부 페이지들, 저장함, 설정, 검색 */
"use strict";
const pic = (key, label = "") => { const im = window.IMG && IMG[key]; return im ? `<img loading="lazy" src="${esc(src(im.src, 500))}" alt="${esc(label)}" onerror="imgRetry(this)">` : `<div class="gen" style="background:linear-gradient(135deg,#C8B79E,#4A3426)">${esc(label).slice(0, 1)}</div>`; };
const palBar = p => `<div class="pal">${p.map(c => `<span style="background:${c}"></span>`).join("")}</div>`;

// ── 라이브러리 (허브)
const LIB = [
  ["새 소식", [["weekly", "history", "이번 주 업데이트", "트렌드 · 새 레퍼런스 · 무드보드 · 자재", (window.WEEKLY || []).length]]],
  ["양식", [["styles", "style", "인테리어 스타일", `${STYLES.length}개 스타일 · 시대순`, STYLES.length], ["arch", "arch", "건축 양식", "고대부터 현대·한국까지", XM_.a.items.length], ["art", "art", "미술 사조", "르네상스부터 동시대 미술까지", XM_.g.items.length], ["board", "board", "레퍼런스 보드", "스타일별 이미지 모아보기"]]],
  ["사람과 영상", [["designers", "designers", "디자이너", "작품 · 영상 · 제품 · 집", DES_.length || DESIGNERS.length], ["watch", "video", "영상", "디자이너 필름과 디자인 채널"], ["history", "history", "디자인 역사", "고대부터 한국 아파트까지", HISTORY.length]]],
  ["공간과 색", [["space", "space", "공간 구성", "원칙 · 치수 · 방별 가이드 · KR vs DE/AT"], ["color", "color", "색채", "색채 이론과 배색 실험"]]],
  ["가구 · 재료 · 시공", [["furniture", "furniture", "가구 아이콘 · 오브제", "디자인사를 바꾼 가구 30선", ICONS.length], ["materials", "materials", "재료 · 마감", "목재 · 석재 · 타일 · 패브릭 · 금속"], ["details", "details", "시공 디테일", "줄눈 · 엣지 · 방수 · 도배 · 공정", DETAILS.length], ["systems", "systems", "설비", "조명 · 난방 · 환기 · 욕실 · 주방 · 창호"], ["tools", "tools", "계산기", "타일 · 벽지 · 페인트 · 러그 · 조명"]]],
  ["자료", [["brands", "brands", "브랜드 디렉토리", "KR · DE · AT 구매처", BRANDS.length], ["field", "field", "답사 지도", "빈 · 데사우 · 바일암라인 · 서울"], ["glossary", "glossary", "용어집", "인테리어 · 건축 · 미술 3개 국어"]]],
  ["나", [["saved", "bookmark", "저장함", "저장한 항목"], ["settings", "settings", "설정", "테마 · 글자 크기 · 데이터"]]],
];
P.library = () => head("Library", "라이브러리", "양식과 역사, 공간과 색, 재료와 시공, 브랜드와 용어까지. 피드에서 본 것을 깊게 공부하는 곳이에요.") +
  LIB.map(([g, items]) => `<section class="lib-group"><h2>${g}</h2><div class="lib-list">${items.map(([r, i, n, d, c]) => `<a href="#/${r}"><span class="ico-box">${ico(i, 22)}</span><span><b>${n}</b><small>${d}</small></span>${c ? `<span class="n">${c}</span>` : ico("chev", 18)}</a>`).join("")}</div></section>`).join("");

// ── 인테리어 스타일
P.styles = (q = "전체") => {
  const cnt = {}; STYLES.forEach(s => s.tags.forEach(t => cnt[t] = (cnt[t] || 0) + 1));
  const tags = Object.keys(cnt).filter(t => cnt[t] >= 3).sort((x, y) => cnt[y] - cnt[x]);
  const match = s => q === "전체" || s.tags.includes(q);
  return head("Interior Styles", "인테리어 스타일", `${STYLES.length}개 스타일을 시대순으로 묶었어요. 스타일마다 레퍼런스 이미지, 핵심 특징, 소재·가구, 공간에 적용하는 법, 그리고 이 앱의 제품·집·디자이너를 연결했어요.`) +
    chips([["전체", "전체"], ...tags.map(t => [t, t])], q, v => `#/styles/${enc(v)}`, "rail") +
    GROUPS.map(([g, ids]) => { const arr = ids.map(styleById).filter(s => s && match(s)); return arr.length ? `<section class="section">${sh(`${g} <small>${arr.length}</small>`, "")}<div class="feed-grid" style="margin-top:0">${arr.map(s => fcard(moveByKey("int", s.id))).join("")}</div></section>` : ""; }).join("");
};

P.style = id => {
  const s = styleById(id); if (!s) return P.styles();
  const d = DEEP[s.id], c = COVER("int", s.id, coverOfStyle(s)), R = refs(s.id);
  const rel = STYLES.filter(x => x !== s && x.tags.some(t => s.tags.includes(t))).slice(0, 5);
  const oi = ORDER.indexOf(s.id), prev = styleById(ORDER[oi - 1]), next = styleById(ORDER[oi + 1]);
  const prods = PRODUCTS_.filter(p => (p.s || []).includes(s.id)), projs = PROJECTS_.filter(j => (j.st || []).includes(s.id)), des = DES_.filter(x => (x.st || []).includes(s.id));
  const roots = ["a", "g"].flatMap(k => XM_[k].items.filter(m => m.link === s.id).map(m => moveByKey(k, m.id))).filter(Boolean);
  S.last = { h: location.hash, t: s.n }; save();
  const tbl = rows => `<div class="tbl" style="max-height:none"><table><tbody>${rows.map(r => `<tr><th scope="row" style="width:130px">${r[0]}</th><td>${r[1]}</td></tr>`).join("")}</tbody></table></div>`;
  const secs = [
    R.length && ["레퍼런스", `<p class="muted small" style="margin:0 0 12px">이미지를 누르면 크게 보고 출처를 확인할 수 있어요.</p>${gallery(R)}`],
    ["핵심 특징", list(s.keys)],
    ...(d ? d.sec.map(x => [x[0].replace(/^\d+\.\s*/, ""), list(x[1])]) : []),
    ["소재 · 가구 · 인물", `<div class="facts"><div><h3>소재</h3>${list(s.mat)}</div><div><h3>대표 가구 · 오브제</h3>${list(s.fur)}</div><div><h3>디자이너 · 인물</h3>${list(s.ppl)}</div></div>`],
    d && ["주요 인물과 작품", `<div class="who">${d.who.map(w => `<div><h3>${w[0]}</h3><p>${w[1]}</p></div>`).join("")}</div>`],
    des.length && ["이 스타일의 디자이너", `<div class="dgrid">${des.map(dcard).join("")}</div>`],
    prods.length && ["이 스타일의 제품", `<div class="pgrid">${prods.map(pcard).join("")}</div>`],
    projs.length && ["도면으로 보는 집", `<div class="jgrid">${projs.map(jcard).join("")}</div>`],
    d && ["공간에 적용하기", tbl(d.recipe)],
    ["실전 노트", `<div class="note pro"><b>Pro tip</b>${s.tip}</div><div class="note no"><b>피해야 할 것</b>${s.avoid}</div><div class="note ok"><b>어디서 사나 · KR / DE / AT</b>${s.buy}</div>${d ? `<h3>진품 · 구매 가이드</h3>${list(d.real)}` : ""}`],
    d && ["직접 보러 가기", list(d.visit)],
    d && ["더 읽을거리", list(d.read)],
    d && ["흔한 오해", d.myth.map(m => `<div class="note no">${m}</div>`).join("")],
  ].filter(Boolean);
  return `<nav class="crumb" aria-label="위치"><a href="#/styles">인테리어 스타일</a>${ico("chev", 14)}<span>${groupOf(s.id)}</span>${ico("chev", 14)}<b>${esc(s.n)}</b></nav>
  <section class="detail-hero fade">${c ? `<img src="${esc(src(c, 960))}" alt="${esc(s.n)}" onerror="imgRetry(this)">` : `<div class="gen" style="background:linear-gradient(135deg,${s.pal[1]},${s.pal[4]})"></div>`}
    <div class="in">${kicker("int", s.era)}<h1>${esc(s.n)}</h1><div class="latin">${esc(s.en)} / ${esc(s.de)}</div>
    <div style="margin-top:12px">${s.tags.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div></div></section>
  <div class="art-layout"><article class="prose">
    <p class="lead">${s.sum}</p>${d ? `<p style="color:var(--ink-2)">${d.intro}</p>` : ""}
    <div class="row">${bmWide("s:" + s.id)}</div>
    ${secs.map((x, i) => `<section class="sec" id="ch-${i}"><h2><span class="num">${String(i + 1).padStart(2, "0")}</span>${x[0]}</h2>${x[1]}</section>`).join("")}
  </article>
  <aside class="side-col">
    <div class="card pad toc"><h3>목차</h3>${secs.map((x, i) => `<a href="#ch-${i}" data-toc="${i}">${x[0]}</a>`).join("")}</div>
    <div class="card pad"><h3>팔레트</h3><div class="swatches">${s.pal.map(c => `<button class="sw" data-copy="${c}" aria-label="${c} 복사"><div style="background:${c}"></div><span>${c}</span></button>`).join("")}</div>
      <p class="muted small" style="margin:10px 0 0">칩을 누르면 HEX가 복사돼요. 60·30·10 비율로 써보세요.</p>
      <a class="link" style="margin-top:10px" href="#/color/${s.pal[3].slice(1)}">이 팔레트로 배색 실험 ${ico("arrow", 14)}</a></div>
    ${roots.length ? `<div class="card pad"><h3>뿌리가 된 양식</h3>${roots.map(m => `<a class="rel" href="${m.href}">${esc(m.n)}<span class="muted small" style="margin-left:auto">${DOM[m.k][0]}</span></a>`).join("")}</div>` : ""}
    ${rel.length ? `<div class="card pad"><h3>비슷한 스타일</h3>${rel.map(r => `<a class="rel" href="#/style/${r.id}"><span style="width:26px;height:26px;border-radius:6px;flex:none;background:linear-gradient(135deg,${r.pal[1]},${r.pal[3]})"></span>${esc(r.n)}<span class="muted small" style="margin-left:auto">${esc(r.era)}</span></a>`).join("")}</div>` : ""}
  </aside></div>
  <nav class="pager" aria-label="이전·다음 스타일">${prev ? `<a href="#/style/${prev.id}">${ico("back", 18)}<span><small>이전</small>${esc(prev.n)}</span></a>` : "<span></span>"}${next ? `<a href="#/style/${next.id}" style="text-align:right;justify-content:flex-end"><span><small>다음</small>${esc(next.n)}</span>${ico("chev", 18)}</a>` : ""}</nav>`;
};

P.board = (g = "전체") => {
  const ids = g === "전체" ? ORDER : (GROUPS.find(x => x[0] === g)?.[1] || ORDER);
  const all = ids.flatMap(id => { const s = styleById(id); return s ? refs(id).map(r => [...r, "#/style/" + id, s.n]) : []; });
  return head("Reference Board", "레퍼런스 보드", `스타일별 레퍼런스 이미지 ${all.length}장. 이미지를 누르면 크게 보고, 해당 스타일 설명으로 넘어갈 수 있어요. 모두 Wikimedia Commons의 자유 라이선스 이미지예요.`) +
    chips([["전체", "전체"], ...GROUPS.map(x => [x[0], x[0]])], g, v => `#/board/${enc(v)}`, "rail") + gallery(all, "lg");
};

// ── v1 공부 페이지 (내용 그대로, 새 디자인)
P.field = () => head("Field Trips", "답사 지도", "책보다 한 번 가보는 게 낫습니다. 독일·오스트리아·한국에서 직접 볼 수 있는 인테리어·디자인 명소.") +
  `<div class="grid" style="--min:300px">${FIELD.map(f => `<div class="card pad"><div class="row">${ico("field", 20)}<h3 style="margin:0">${f[0]}</h3><span class="flag ${f[1]}" style="margin-left:auto">${f[1]}</span></div>${list(f[2].map(x => `<a class="ext" href="${mapUrl(x.replace(/\(.*?\)/g, "") + " " + f[0].split(" ")[0])}" target="_blank" rel="noopener">${x}</a>`))}</div>`).join("")}</div>
  <p class="muted small" style="margin-top:16px">각 장소를 누르면 지도에서 열려요. 개관 시간·예약 여부는 방문 전 확인하세요.</p>`;

P.history = () => head("History of Interiors", "디자인 역사", "양식은 ‘그 시대의 문제에 대한 해답’입니다. 왜 그렇게 생겼는지를 알면 응용할 수 있어요.") +
  `<div class="tl">${HISTORY.map((h, hi) => `<div class="tl-item fade"><div class="ph">${pic(h.img, h.n)}</div>
   <div><div class="eyebrow">${h.y} · ${h.r}</div><h2>${h.n}</h2><p>${h.t}</p>
   <div>${h.k.map(k => `<span class="tag n">${k}</span>`).join("")}</div>${refs("h" + hi).length ? gallery(refs("h" + hi), "strip", 8) : ""}</div></div>`).join("")}</div>`;

P.space = () => head("Spatial Composition", "공간 구성", "디자인 원칙 → 인체공학 치수 → 방별 가이드 → 한국과 독일·오스트리아 주거 문화의 차이.") +
  `<section class="section"><h2>디자인 원칙 9</h2><div class="grid" style="--min:280px">${PRINCIPLES.map((p, i) => `<div class="card pad"><div class="eyebrow">0${i + 1}</div><h3 style="margin-top:6px">${p.n}</h3><p class="small" style="color:var(--ink-2)">${p.d}</p><div class="note pro small"><b>적용</b>${p.tip}</div></div>`).join("")}</div></section>
  <section class="section"><h2>인체공학 치수표 <small>단위 cm</small></h2>
  <input type="search" id="dimq" placeholder="검색: 식탁, 펜던트, 스위치…" aria-label="치수 검색" style="max-width:360px;margin-bottom:12px">
  <div class="tbl"><table><thead><tr><th>공간</th><th>항목</th><th>치수</th></tr></thead><tbody id="dimt">${DIMENSIONS.map(d => `<tr><td><span class="tag n">${d[0]}</span></td><td>${d[1]}</td><td><b>${d[2]}</b></td></tr>`).join("")}</tbody></table></div></section>
  <section class="section"><h2>방별 가이드</h2>${ROOMS.map(r => `<details class="acc"><summary><h3>${r.n}</h3><span class="chev">›</span></summary><div class="acc-body">${list(r.t)}</div></details>`).join("")}</section>
  <section class="section"><h2>한국 vs 독일 · 오스트리아</h2><div class="tbl"><table><thead><tr><th>항목</th><th><span class="flag KR">KR</span> 한국</th><th><span class="flag DE">DE</span><span class="flag AT">AT</span> 독일·오스트리아</th></tr></thead><tbody>${CULTURE.map(c => `<tr><td><b>${c[0]}</b></td><td>${c[1]}</td><td>${c[2]}</td></tr>`).join("")}</tbody></table></div></section>`;
AFTER.space = () => $("#dimq").addEventListener("input", e => { const q = e.target.value.toLowerCase(); $$("#dimt tr").forEach(tr => tr.hidden = !tr.textContent.toLowerCase().includes(q)); });

// colour math
const hex2hsl = h => { let r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255; const M = Math.max(r, g, b), m = Math.min(r, g, b); let H = 0, Sx = 0, L = (M + m) / 2; if (M !== m) { const d = M - m; Sx = L > .5 ? d / (2 - M - m) : d / (M + m); H = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4; H *= 60; } return [H, Sx * 100, L * 100]; };
const hsl2hex = (h, s, l) => { h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return "#" + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, "0")).join("").toUpperCase(); };
const HARM = { mono: ["단색", [0, 0, 0]], analog: ["유사색", [-30, 0, 30]], comp: ["보색", [0, 180, 180]], split: ["분할보색", [0, 150, 210]], triad: ["삼각", [0, 120, 240]], tetra: ["사각", [0, 90, 180]] };
const harmony = (base, type, tame) => { const [h, s, l] = hex2hsl(base), off = HARM[type][1], sc = tame ? .55 : 1; return [hsl2hex(h + off[0], s * .25 * sc + 4, 93), hsl2hex(h + off[0], s * .35 * sc + 6, 80), hsl2hex(h + off[1], s * .6 * sc + 8, 55), hsl2hex(h + off[2], s * sc, Math.min(l, 50)), hsl2hex(h + off[1], s * .4 * sc + 6, 20)]; };
const roomSVG = c => `<svg viewBox="0 0 600 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="배색 미리보기 방">
 <rect width="600" height="270" fill="${c[0]}"/><rect y="270" width="600" height="90" fill="${c[1]}"/>
 <rect x="380" y="40" width="150" height="110" fill="#fff" opacity=".55"/><rect x="390" y="50" width="130" height="90" fill="${c[3]}" opacity=".9"/>
 <rect x="70" y="80" width="90" height="120" fill="${c[4]}" opacity=".85"/><rect x="80" y="90" width="70" height="100" fill="${c[0]}"/><circle cx="115" cy="140" r="26" fill="${c[3]}"/>
 <rect x="150" y="185" width="290" height="70" rx="14" fill="${c[2]}"/><rect x="140" y="215" width="310" height="60" rx="14" fill="${c[2]}"/><rect x="160" y="165" width="270" height="55" rx="16" fill="${c[2]}" style="filter:brightness(1.08)"/>
 <rect x="175" y="185" width="50" height="40" rx="10" fill="${c[3]}"/><rect x="365" y="185" width="50" height="40" rx="10" fill="${c[4]}"/>
 <rect x="150" y="275" width="6" height="18" fill="${c[4]}"/><rect x="434" y="275" width="6" height="18" fill="${c[4]}"/>
 <line x1="520" y1="0" x2="520" y2="140" stroke="${c[4]}" stroke-width="2"/><path d="M490 140 h60 l-12 30 h-36z" fill="${c[3]}"/>
 <ellipse cx="300" cy="320" rx="200" ry="22" fill="${c[4]}" opacity=".18"/>
 <rect x="470" y="230" width="50" height="45" fill="${c[4]}" opacity=".9"/><circle cx="495" cy="200" r="34" fill="#5E7A5A" opacity=".85"/></svg>`;
P.color = hex => {
  const base = "#" + (hex && /^[0-9a-f]{6}$/i.test(hex) ? hex : "8C9A8B").toUpperCase();
  return head("Colour", "색채", "색은 이론 70%, 조명·면적·소재 30%. 아래 생성기로 직접 실험해보세요.") +
    `<section class="card tool fade"><div class="wheel-wrap">
    <div><label class="f" for="cbase">기준 색</label><input type="color" id="cbase" value="${base}" style="width:100%;height:120px;border:0;border-radius:14px;padding:0;background:none">
      <label class="f" for="charm">배색 규칙</label><select id="charm">${Object.entries(HARM).map(([k, v]) => `<option value="${k}" ${k === "analog" ? "selected" : ""}>${v[0]}</option>`).join("")}</select>
      <label class="chk" style="margin-top:10px"><input type="checkbox" id="ctame" checked> 인테리어용 저채도 보정</label>
      <div class="swatches" id="csw" style="margin-top:12px"></div>
      <p class="muted small">왼쪽부터: 벽(60) · 바닥/대면적 · 소파(30) · 포인트(10) · 깊은 대비색</p></div>
    <div class="room" id="croom"></div></div></section>
  <section class="section"><h2>이론</h2><div class="grid" style="--min:300px">${COLOR_THEORY.map(c => `<div class="card pad"><h3>${c.n}</h3><p class="small" style="color:var(--ink-2);margin:0">${c.t}</p></div>`).join("")}</div></section>
  <section class="section"><h2>큐레이션 팔레트</h2><div class="grid" style="--min:220px">${PALETTES.map(p => `<div class="card"><div style="display:flex;height:90px">${p.c.map(c => `<button data-copy="${c}" title="${c}" aria-label="${c} 복사" style="flex:1;background:${c}"></button>`).join("")}</div><div class="body row"><b>${p.n}</b><a class="link" style="margin-left:auto" href="#/color/${p.c[3].slice(1)}">실험 ${ico("arrow", 14)}</a></div></div>`).join("")}</div></section>`;
};
AFTER.color = () => {
  const run = () => { const c = harmony($("#cbase").value, $("#charm").value, $("#ctame").checked);
    $("#csw").innerHTML = c.map((x, i) => `<button class="sw" data-copy="${x}"><div style="background:${x}"></div><span>${["60", "바닥", "30", "10", "대비"][i]}</span></button>`).join("");
    $("#croom").innerHTML = roomSVG(c); };
  ["#cbase", "#charm", "#ctame"].forEach(s => $(s).addEventListener("input", run)); run();
};

P.details = (cat = "전체") => {
  const cats = [...new Set(DETAILS.map(d => d.c))];
  const arr = cat === "전체" ? DETAILS : DETAILS.filter(d => d.c === cat);
  return head("Construction Details", "시공 디테일", "고급 인테리어와 평범한 인테리어의 차이는 디테일에서 납니다. 공정별 원리 · 한국/독일 기준 · 전문가 팁 · 현장 검수 체크리스트.") +
    chips([["전체", "전체", DETAILS.length], ...cats.map(t => [t, t, DETAILS.filter(d => d.c === t).length])], cat, v => `#/details/${enc(v)}`, "rail") +
    arr.map(d => `<details class="acc" id="${d.id}"><summary><div><div class="eyebrow">${d.c}</div><h3>${d.n}</h3><div class="muted small">${d.s}</div></div><span class="chev">›</span></summary>
  <div class="acc-body">${list(d.p)}
    ${d.kr ? `<div class="note kr"><b><span class="flag KR">KR</span> 한국</b>${d.kr}</div>` : ""}${d.de ? `<div class="note de"><b><span class="flag DE">DE</span><span class="flag AT">AT</span> 독일 · 오스트리아</b>${d.de}</div>` : ""}
    ${d.pro ? `<div class="note pro"><b>Pro tip</b>${d.pro}</div>` : ""}
    ${d.chk ? `<div class="card pad" style="margin-top:12px"><h3 style="font-size:15px">현장 검수 체크리스트</h3>${d.chk.map((c, i) => { const k = d.id + ":" + i; return `<label class="chk"><input type="checkbox" data-chk="${k}" ${S.chk[k] ? "checked" : ""}><span>${c}</span></label>`; }).join("")}</div>` : ""}
    <div class="row" style="margin-top:12px">${bmWide("dt:" + d.id)}</div>
  </div></details>`).join("");
};

P.materials = () => { const M = MATERIALS;
  const blk = (t, arr, fn, k) => `<section class="section"><h2>${t}</h2>${refs(k).length ? gallery(refs(k), "", 8) : ""}<div class="card" style="margin-top:8px">${arr.map(fn).join("")}</div></section>`;
  const sw = w => `<div class="mat-sw">${w[1]?.startsWith?.("#") ? `<span class="c" style="background:${w[1]}"></span>` : ""}<div><b>${w[0]}</b>${w[1]?.startsWith?.("#") ? ` <span class="tag n">${w[2]}</span><div class="small" style="color:var(--ink-2)">${w[3]}</div>` : `<div class="small" style="color:var(--ink-2)">${w[1]}</div>`}</div></div>`;
  return head("Materials & Finishes", "재료 · 마감", "소재의 성격을 알면 스타일을 재료로 구현할 수 있어요. 경도(Janka, lbf)는 높을수록 찍힘에 강합니다.") +
    `<section class="section"><h2>마감 레퍼런스 <small>미장 · 콘크리트 · 리놀륨 · 벽지</small></h2>${gallery(refs("m_finish"), "", 12)}</section>` +
    blk("목재 Wood", M.wood, sw, "m_wood") +
    blk("석재 Stone", M.stone, w => `<div class="mat-sw"><span class="c" style="background:${w[1]}"></span><div><b>${w[0]}</b><div class="small" style="color:var(--ink-2)">${w[2]}</div></div></div>`, "m_stone") +
    blk("타일 Tile", M.tile, sw, "m_tile") + blk("패브릭 Textile", M.textile, sw, "m_textile") + blk("금속 Metal", M.metal, sw, "m_metal") +
    `<p class="muted small" style="margin-top:20px">실제 제품은 <a class="ext" href="#/shop/마감재">제품 › 마감재</a>, 시공 정보는 <a class="ext" href="#/details">시공 디테일</a>에서.</p>`;
};

P.furniture = () => head("Icons & Objets", "가구 아이콘 · 오브제", "디자인사를 바꾼 가구 30선과 오브제 스타일링 원칙. 대부분 지금도 정식 생산돼요. 레플리카 대신 정품이나 빈티지를 추천합니다.") +
  `<div class="grid" style="--min:230px">${ICONS.map((x, i) => `<div class="card"><div class="ph">${pic(x.img, x.n)}</div><div class="body"><div class="eyebrow">${x.y} · ${x.o}</div><h3 style="margin-top:6px">${x.n}</h3><div class="muted small">${x.d}</div><p class="small" style="margin:8px 0">${x.t}</p><div class="small"><b>생산</b> ${x.b}</div>${refs("i" + i).length ? gallery(refs("i" + i), "strip", 4) : ""}</div></div>`).join("")}</div>
  <section class="section"><h2>오브제 스타일링 10원칙</h2><div class="grid" style="--min:260px">${OBJETS.map((o, i) => `<div class="card pad"><div class="eyebrow">${String(i + 1).padStart(2, "0")}</div><h3 style="margin-top:6px">${o[0]}</h3><p class="small" style="color:var(--ink-2);margin:0">${o[1]}</p></div>`).join("")}</div></section>`;

P.systems = () => head("Building Services", "설비", "조명·난방·환기·욕실·주방·창호·전기. 한국과 독일·오스트리아는 설비 표준이 많이 달라요.") +
  `${gallery(refs("sys"), "", 8)}<div class="grid" style="--min:340px;margin-top:10px">${SYSTEMS.map(s => `<div class="card pad"><h3>${s.n}</h3>${list(s.pts)}</div>`).join("")}</div>
  <p class="muted small" style="margin-top:18px">수전·세면대·변기 실제 제품은 <a class="ext" href="#/shop/욕실">제품 › 욕실</a>에서.</p>`;

const BF = { c: "전체", k: "ALL", q: "" };
P.brands = () => head("Brands & Suppliers", "브랜드 디렉토리", `한국·독일·오스트리아에서 살 수 있는 ${BRANDS.length}개 브랜드·매장. 한국 판매 여부는 공식 수입처·편집숍 기준이며 바뀔 수 있으니 구매 전 확인하세요.`) +
  `<input type="search" id="bq" placeholder="브랜드, 메모 검색 (예: 수전, Wien, 헤링본)" aria-label="브랜드 검색" value="${esc(BF.q)}" style="max-width:400px;margin-bottom:14px">
  <div class="chips">${["ALL", "KR", "DE", "AT"].map(k => `<button class="chip ${BF.k === k ? "on" : ""}" data-bk="${k}">${{ ALL: "전체 국가", KR: "한국", DE: "독일", AT: "오스트리아" }[k]}</button>`).join("")}</div>
  <div class="chips rail">${["전체", ...BRAND_CATS].map(c => `<button class="chip ${BF.c === c ? "on" : ""}" data-bc="${c}">${c}</button>`).join("")}</div>
  <div class="card" id="blist"></div>`;
const renderBrands = () => {
  const q = BF.q.toLowerCase();
  const arr = BRANDS.filter(b => (BF.c === "전체" || b[1] === BF.c) && (BF.k === "ALL" || b[2].includes(BF.k)) && (!q || (b[0] + b[6] + b[3] + b[1]).toLowerCase().includes(q)));
  $("#blist").innerHTML = arr.map(b => { const n = prodsOfBrand(b[0]).length;
    return `<div class="brand-row"><span class="nm"><a href="#/brand/${enc(b[0])}">${esc(b[0])}</a><div class="muted small">원산 ${b[3]}${n ? ` · 제품 ${n}` : ""}</div></span><span class="hide-m small">${b[1]}</span><span>${flags(b[2])}</span><span class="hide-m">${tier(b[4])}</span><span class="memo small">${esc(b[6])}</span></div>`; }).join("") || `<div class="card pad muted">결과 없음</div>`;
};
AFTER.brands = () => { renderBrands(); $("#bq").addEventListener("input", e => { BF.q = e.target.value; renderBrands(); }); };

P.glossary = (t = "int") => {
  const G = { int: ["인테리어", GLOSSARY], a: ["건축", XM_.a.gloss], g: ["미술", XM_.g.gloss] }; if (!G[t]) t = "int";
  return head("Glossary", "용어집", "현장·쇼룸·Baumarkt·미술관에서 바로 쓰는 한국어 · 독일어 · 영어 용어.") +
    chips(Object.entries(G).map(([k, v]) => [k, v[0], v[1].length]), t, v => `#/glossary/${v}`) +
    `<input type="search" id="gq" placeholder="검색: Fuge, 걸레받이, hinge…" aria-label="용어 검색" style="max-width:400px;margin-bottom:12px">
  <div class="tbl"><table><thead><tr><th>한국어</th><th>Deutsch</th><th>English</th><th>메모</th></tr></thead><tbody id="gt">${G[t][1].map(g => `<tr><td><b>${g[0]}</b></td><td>${g[1]}</td><td class="muted">${g[2]}</td><td class="small">${g[3]}</td></tr>`).join("")}</tbody></table></div>`;
};
AFTER.glossary = () => $("#gq").addEventListener("input", e => { const q = e.target.value.toLowerCase(); $$("#gt tr").forEach(tr => tr.hidden = !tr.textContent.toLowerCase().includes(q)); });

const TOOLS = [
  { id: "tile", n: "타일 수량", f: [["가로 (m)", 3], ["세로 (m)", 2.4], ["타일 가로 (mm)", 600], ["타일 세로 (mm)", 1200], ["로스 % (일자10·대각/헤링본15)", 10], ["박스당 장수", 2]], c: v => { const a = v[0] * v[1], t = v[2] * v[3] / 1e6, n = Math.ceil(a / t * (1 + v[4] / 100)); return `면적 ${a.toFixed(2)}㎡ → <b>${n}장</b> · ${Math.ceil(n / v[5])}박스<br><span class="muted small">같은 로트 번호로 한 번에 발주하세요.</span>`; } },
  { id: "wp", n: "벽지 롤 수", f: [["방 둘레 (m)", 14], ["벽 높이 (m)", 2.4], ["창·문 면적 차감 (㎡)", 4], ["패턴 반복 Rapport (cm)", 0]], c: v => { const per = Math.max(0, v[0] - v[2] / v[1]), r = v[3] / 100; const eu = Math.ceil(Math.ceil(per / .53) / Math.max(1, Math.floor(10.05 / (v[1] + r + .05)))); const kr = Math.ceil(Math.ceil(per / 1.06) / Math.max(1, Math.floor(15.6 / (v[1] + r + .05)))); return `DE·AT 유로롤(0.53×10.05m): <b>${eu + 1}롤</b><br>KR 실크 광폭(1.06×15.6m): <b>${kr + 1}롤</b><br><span class="muted small">여유 1롤 포함 · 천장 별도</span>`; } },
  { id: "paint", n: "페인트 양", f: [["벽 면적 (㎡)", 40], ["도장 횟수", 2], ["도포율 (㎡/L, 보통 7–10)", 8]], c: v => `약 <b>${(v[0] * v[1] / v[2]).toFixed(1)} L</b><br><span class="muted small">프라이머 별도 · 진한 색은 3회 고려</span>` },
  { id: "rug", n: "러그 크기", f: [["소파 폭 (cm)", 220], ["소파 깊이 (cm)", 95]], c: v => `앞다리 올림 배치: <b>${Math.round(v[0] + 40)} × ${Math.round(v[1] + 90)}cm</b> 이상<br><span class="muted small">가까운 규격: ${[[160, 230], [200, 300], [250, 350], [300, 400]].find(s => s[1] >= v[0] + 30)?.join("×") || "맞춤"}cm</span>` },
  { id: "pend", n: "식탁 펜던트", f: [["식탁 길이 (cm)", 180], ["식탁 폭 (cm)", 90]], c: v => { const n = v[0] >= 200 ? 3 : v[0] >= 140 ? 2 : 1; return `펜던트 <b>${n}개</b> · 지름 ${Math.round(v[1] * .5)}–${Math.round(v[1] * .66 / (n > 1 ? 1.3 : 1))}cm<br>하단 높이: 상판 위 65–80cm · 식탁 끝에서 최소 15cm 안쪽`; } },
  { id: "tv", n: "TV 시청 거리", f: [["화면 (inch)", 65]], c: v => { const d = v[0] * 2.54; return `4K 권장 거리 <b>${(d / 100).toFixed(1)}–${(d * 1.5 / 100).toFixed(1)} m</b><br><span class="muted small">화면 중심 높이 100–110cm</span>`; } },
  { id: "curt", n: "커튼", f: [["창 폭 (cm)", 200], ["천장 높이 (cm)", 240], ["주름 배수 (1.5–2.5)", 2]], c: v => { const rail = v[0] + 40; return `레일 <b>${rail}cm</b>(양쪽 20cm) · 원단 폭 <b>${Math.round(rail * v[2])}cm</b><br>길이 ${v[1] - 2}cm(천장 레일, 바닥 1–2cm 띄움)`; } },
  { id: "pyeong", n: "평 ↔ ㎡", f: [["평", 32]], c: v => `<b>${(v[0] * 3.3058).toFixed(1)} ㎡</b> · 역산: 100㎡ = ${(100 / 3.3058).toFixed(1)}평<br><span class="muted small">한국 ‘32평’은 보통 공급면적 — 전용면적은 약 84㎡</span>` },
];
P.tools = () => head("Tools", "계산기", "현장에서 바로 쓰는 계산기. 값은 기기에 저장되지 않아요.") +
  `<div class="grid" style="--min:300px">${TOOLS.map(t => `<div class="card tool" data-tool="${t.id}"><h3>${t.n}</h3><div class="fields">${t.f.map((f, i) => `<div><label class="f">${f[0]}<input type="number" step="any" value="${f[1]}" data-i="${i}"></label></div>`).join("")}</div><div class="out" aria-live="polite"></div></div>`).join("")}
  <a class="card pad hover tool" href="#/color"><h3>배색 생성기 ${ico("arrow", 16)}</h3><p class="muted small" style="margin:0">기준 색 + 배색 규칙으로 60-30-10 방 미리보기</p></a></div>`;
AFTER.tools = () => $$("[data-tool]").forEach(el => { const t = TOOLS.find(x => x.id === el.dataset.tool); const run = () => { $(".out", el).innerHTML = t.c($$("input", el).map(i => +i.value || 0)); }; el.addEventListener("input", run); run(); });

// ── 저장함
P.saved = () => {
  const ks = Object.keys(S.bm).sort((a, b) => (S.bm[b] || 0) - (S.bm[a] || 0));
  const by = p => ks.filter(k => k.startsWith(p)).map(k => k.slice(p.length));
  const mv = ks.map(k => { const [t, id] = k.split(/:(.*)/); return t === "s" ? moveByKey("int", id) : t === "a" || t === "g" ? moveByKey(t, id) : null; }).filter(Boolean);
  const pr = by("p:").map(id => prodById[id]).filter(Boolean), pj = by("j:").map(projById).filter(Boolean), ds = by("d:").map(desById).filter(Boolean);
  const vs = by("v:").map(vidFind).filter(Boolean), ws = by("w:").map(p => { for (const d of DES_) { const w = (d.works || []).find(x => x[0] === p); if (w) return [p, d.n, w[1], `#/designer/${d.id}`, d.n]; } return [p, "", ""]; });
  const dt = [...by("dt:"), ...ks.filter(k => /^d\d+$/.test(k))].map(id => DETAILS.find(d => d.id === id)).filter(Boolean);
  const blocks = [
    mv.length && ["양식", `<div class="feed-grid" style="margin-top:0">${mv.map(m => fcard(m)).join("")}</div>`],
    pr.length && ["제품", `<div class="pgrid">${pr.map(pcard).join("")}</div>`],
    pj.length && ["레퍼런스", `<div class="jgrid">${pj.map(jcard).join("")}</div>`],
    ds.length && ["디자이너", `<div class="dgrid">${ds.map(dcard).join("")}</div>`],
    ws.length && ["작품", gallery(ws, "")],
    vs.length && ["영상", `<div class="vgrid">${vs.map(vcard).join("")}</div>`],
    dt.length && ["시공 디테일", dt.map(d => `<a class="rel" href="#/details/${enc(d.c)}" data-open="${d.id}"><span class="tag n">${esc(d.c)}</span>${esc(d.n)}</a>`).join("")],
  ].filter(Boolean);
  return head("Saved", "저장함", "책갈피를 누른 양식·제품·집·디자이너·작품·영상. 이 기기의 브라우저에 저장돼요.") +
    (blocks.length ? blocks.map(([t, h]) => `<section class="section">${sh(t, "")}${h}</section>`).join("") : empty("bookmark", "아직 저장한 항목이 없어요", "피드나 릴에서 책갈피 아이콘을 눌러보세요.", `<a class="btn" href="#/reel">릴 열기</a>`));
};

// ── 설정
P.settings = () => {
  const seg = (key, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button class="${S[key] === v ? "on" : ""}" data-set="${key}" data-val="${v}" aria-pressed="${S[key] === v}">${l}</button>`).join("")}</div>`;
  const imgs = Object.values(window.REFS || {}).reduce((n, r) => n + r.i.length, 0) + DES_.reduce((n, d) => n + (d.works || []).length, 0) + PROJECTS_.reduce((n, j) => n + (j.img || []).length + (j.plan || []).length, 0);
  return head("Settings", "설정", "") +
    `<div class="setting"><div class="label"><b>테마</b><small>시스템 설정을 따르거나 직접 고르세요</small></div>${seg("theme", [["system", "시스템"], ["light", "라이트"], ["dark", "다크"]])}</div>
    <div class="setting"><div class="label"><b>글자 크기</b><small>본문과 제목 크기</small></div>${seg("size", [["s", "작게"], ["m", "보통"], ["l", "크게"], ["xl", "아주 크게"]])}</div>
    <div class="setting"><div class="label"><b>저장함 비우기</b><small>저장한 항목 ${Object.keys(S.bm).length}개와 체크리스트 기록을 지워요</small></div><button class="btn line sm" data-reset>비우기</button></div>
    <section class="section">${sh("수록 현황", "")}<dl class="spec">
      <dt>양식</dt><dd>인테리어 ${STYLES.length} · 건축 ${XM_.a.items.length} · 미술 ${XM_.g.items.length}</dd>
      <dt>제품 · 브랜드</dt><dd>${PRODUCTS_.length}개 제품 · 브랜드 디렉토리 ${BRANDS.length}곳</dd>
      <dt>레퍼런스</dt><dd>${PROJECTS_.length}개 집 (도면 ${PROJECTS_.reduce((n, j) => n + (j.plan || []).length, 0)}장)</dd>
      <dt>디자이너 · 영상</dt><dd>${DES_.length}인 · 영상 ${VIDS.length}편 + 채널 피드 ${VFEED.length}편</dd>
      <dt>이미지</dt><dd>약 ${imgs.toLocaleString()}장 (인테리어 탭 기준)</dd></dl>
    <p class="muted small">사진과 도면은 Wikimedia Commons의 자유 라이선스 파일이에요. 이미지를 크게 열면 원본 파일과 라이선스로 가는 링크가 있어요. 일부 제품 이미지는 브랜드 공식 페이지의 대표 이미지를 링크해 보여주며, 저작권은 각 브랜드에 있어요. 영상은 YouTube 임베드로 재생돼요.</p></section>
    <section class="section">${sh("앱으로 쓰기", "")}<p class="small" style="color:var(--ink-2)">iPhone은 Safari 공유 버튼 → ‘홈 화면에 추가’, Android는 Chrome 메뉴(⋮) → ‘앱 설치’ 또는 ‘홈 화면에 추가’. 한 번 연 화면은 오프라인에서도 열려요.</p></section>`;
};

// ── 검색
const fold = s => norm(s).replace(/\s+/g, " ");
let IDX = null;
const buildIdx = () => IDX = [
  ...MOVES.map(m => ({ t: m.n, s: `${m.en} ${m.era} ${m.g} ${m.sum}`, k: DOM[m.k][0], h: m.href, img: m.cover })),
  ...PRODUCTS_.map(p => ({ t: p.ko || p.n, s: `${p.n} ${p.b} ${p.d || ""} ${p.m || ""} ${catById[p.c]?.n || ""} ${p.t || ""}`, k: `제품 · ${p.b}`, h: `#/p/${p.id}`, img: p.img, c: "contain" })),
  ...PROJECTS_.map(j => ({ t: j.n, s: `${j.en} ${j.d} ${j.loc} ${j.type} ${j.t}`, k: "레퍼런스", h: `#/project/${j.id}`, img: projCover(j) })),
  ...DES_.map(d => ({ t: d.n, s: `${d.en} ${d.role || ""} ${d.mv || ""} ${d.t}`, k: "디자이너", h: `#/designer/${d.id}`, img: desCover(d) })),
  ...[...new Set([...PBRANDS_.map(b => b.n), ...BRANDS.map(b => b[0])])].map(n => ({ t: n, s: `${brandRow(n)?.[1] || ""} ${brandRow(n)?.[6] || ""} ${brandInfo(n)?.t || ""}`, k: "브랜드", h: `#/brand/${enc(n)}` })),
  ...VIDS.map(v => ({ t: v.t, s: `${v.ch} ${v.ko || ""}`, k: "영상", v: v.id, img: vthumb(v) })),
  ...DETAILS.map(d => ({ t: d.n, s: `${d.c} ${d.s} ${d.p.join(" ")} ${d.de || ""}`, k: "시공 디테일", h: `#/details/${enc(d.c)}`, open: d.id })),
  ...HISTORY.map(h => ({ t: h.n, s: h.t + h.k.join(" "), k: "디자인 역사", h: "#/history" })),
  ...GLOSSARY.map(g => ({ t: `${g[0]} · ${g[1]}`, s: `${g[2]} ${g[3]}`, k: "용어 · 인테리어", h: "#/glossary" })),
  ...XM_.a.gloss.map(g => ({ t: `${g[0]} · ${g[1]}`, s: `${g[2]} ${g[3]}`, k: "용어 · 건축", h: "#/glossary/a" })),
  ...XM_.g.gloss.map(g => ({ t: `${g[0]} · ${g[1]}`, s: `${g[2]} ${g[3]}`, k: "용어 · 미술", h: "#/glossary/g" })),
  ...PRINCIPLES.map(p => ({ t: p.n, s: p.d, k: "공간", h: "#/space" })),
  ...COLOR_THEORY.map(c => ({ t: c.n, s: c.t, k: "색채", h: "#/color" })),
].map(x => ({ ...x, ft: fold(x.t), fs: fold(x.s) }));
const hl = (t, q) => { if (!q) return esc(t); const i = fold(t).indexOf(q); return i < 0 ? esc(t) : esc(t.slice(0, i)) + "<mark>" + esc(t.slice(i, i + q.length)) + "</mark>" + esc(t.slice(i + q.length)); };
function searchResults(q) {
  const f = fold(q.trim()); if (!f) return `<p class="muted small">스타일, 제품, 브랜드, 디자이너, 집, 시공 디테일, 용어를 한 번에 찾아요. 예: <a class="ext" href="#/search/헤링본">헤링본</a> · <a class="ext" href="#/search/Wegner">Wegner</a> · <a class="ext" href="#/search/수전">수전</a> · <a class="ext" href="#/search/Fuge">Fuge</a></p>`;
  IDX || buildIdx();
  const words = f.split(" ");
  const res = IDX.map(x => [words.every(w => x.ft.includes(w) || x.fs.includes(w)) ? (x.ft.includes(f) ? 3 : words.every(w => x.ft.includes(w)) ? 2 : 1) : 0, x]).filter(r => r[0]).sort((a, b) => b[0] - a[0]).slice(0, 60).map(r => r[1]);
  return res.length ? `<p class="muted small">${res.length}${res.length === 60 ? "+" : ""}개 결과</p><div class="sres">${res.map(x => `<a href="${x.h || "#/watch"}" ${x.v ? `data-video="${esc(x.v)}"` : ""} ${x.open ? `data-open="${x.open}"` : ""}>${x.img ? fr(x.img, "", { w: 330, cls: x.c || "" }) : `<span class="fr ok" style="display:grid;place-items:center;color:var(--muted)">${ico(x.k.startsWith("용어") ? "glossary" : x.k === "브랜드" ? "brands" : "details", 22)}</span>`}<span><b>${hl(x.t, f)}</b><small>${esc(x.k)}</small></span>${ico("chev", 16)}</a>`).join("")}</div>`
    : empty("search", "결과가 없어요", "다른 단어나 독일어·영어로도 찾아보세요.");
}
P.search = (q = "") => head("Search", "검색", "") +
  `<div class="search-box">${ico("search", 20)}<input type="search" id="sq" value="${esc(q)}" placeholder="스타일, 제품, 브랜드, 디자이너, 줄눈, Fischgrät…" aria-label="검색어" autocomplete="off" enterkeyhint="search"></div><div id="sres">${searchResults(q)}</div>`;
AFTER.search = () => {
  const i = $("#sq"); i.focus(); i.setSelectionRange(i.value.length, i.value.length);
  let t; i.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { $("#sres").innerHTML = searchResults(i.value); const h = "#/search/" + enc(i.value); history.replaceState(null, "", h); curRoute = h.slice(2); }, 120); });
};
