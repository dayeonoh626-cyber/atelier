/* Atelier — 인테리어 스터디 앱 */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const app = $("#app");

// ── store
const S = Object.assign({done:{},bm:{},chk:{},theme:null}, JSON.parse(localStorage.getItem("atelier")||"{}"));
const save = () => localStorage.setItem("atelier", JSON.stringify(S));
const toast = m => { const t=$("#toast"); t.textContent=m; t.classList.add("on"); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove("on"),1600); };
if (S.theme) document.documentElement.dataset.theme = S.theme;
else if (matchMedia("(prefers-color-scheme: dark)").matches) document.documentElement.dataset.theme = "dark";

DETAILS.forEach((d,i)=>d.id="d"+i);
HISTORY.forEach((h,i)=>h.id="h"+i);
const CNT = {KR:0,DE:0,AT:0}; BRANDS.forEach(b=>b[2].split(" ").forEach(c=>CNT[c]++));

// ── icons (단일 SVG 아이콘 세트, stroke 1.6)
const IC = {home:"M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",style:"M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.3-1.8-.3-1 .3-2 1.4-2H17a4 4 0 0 0 4-4c0-5.5-4-10.2-9-10.2z M7.5 11h.01 M10 7h.01 M15 7.5h.01",history:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2",space:"M3 3h18v18H3z M3 9h18 M9 9v12",color:"M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",details:"M3 17 17 3l4 4L7 21z M7 13l2 2 M10 10l2 2 M13 7l2 2",materials:"M12 3 3 7.5l9 4.5 9-4.5z M3 12l9 4.5 9-4.5 M3 16.5 12 21l9-4.5",furniture:"M5 11V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4 M3 11a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v6H3z M5 17v3 M19 17v3",systems:"M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",brands:"M3 9l1.5-5h15L21 9 M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z M5 13v8h14v-8",glossary:"M4 19V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z M8 7h8 M8 11h6",designers:"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0",field:"M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",tools:"M5 3h14v18H5z M8 7h8 M8 11h.01 M12 11h.01 M16 11h.01 M8 15h.01 M12 15h.01 M8 18h.01 M12 18h.01 M16 15v3",saved:"M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z",search:"M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4",menu:"M4 6h16 M4 12h16 M4 18h16",moon:"M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z",chev:"M9 6l6 6-6 6",back:"M15 6l-6 6 6 6",check:"M5 12l5 5 9-10",art:"M4 4h16v16H4z M4 15l5-5 4 4 3-3 4 4 M15.5 8.5h.01",deep:"M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2z M22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z"};
const ico = (n, s = 20) => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
$$("[data-ico]").forEach(el => el.outerHTML = ico(el.dataset.ico));

// ── nav
// 디자이너의 작업 순서대로: 영감 → 이론 → 요소 → 시공 → 자료
const NAV = [
 ["",[["","home","홈"]]],
 ["스타일 · 레퍼런스",[["styles","style","스타일 사전"],["board","art","레퍼런스 보드"]]],
 ["역사 · 이론",[["history","history","디자인 역사"],["designers","designers","디자이너"],["space","space","공간 구성"],["color","color","색채"]]],
 ["요소",[["furniture","furniture","가구 · 오브제"],["materials","materials","재료 · 마감"]]],
 ["시공 · 설비",[["details","details","시공 디테일"],["systems","systems","설비"],["tools","tools","계산기"]]],
 ["자료",[["brands","brands","브랜드 · 구매처"],["field","field","답사 지도"],["glossary","glossary","용어집 KR·DE·EN"],["saved","saved","저장함"]]]
];
const BLURB = {styles:`시대별 ${STYLES.length}개 스타일`,board:"스타일별 레퍼런스 이미지 모아보기",history:"고대부터 빈 모더니즘, 한국 아파트까지",designers:"윌리엄 모리스부터 김수근까지 70인",space:"원칙 · 치수 · 방별 가이드 · KR vs DE/AT",color:"색채 이론과 배색 실험",furniture:"아이코닉 가구 30선 · 오브제 스타일링",materials:"목재 · 석재 · 타일 · 패브릭 · 금속",details:"줄눈 · 엣지 · 방수 · 도배 · 공정",systems:"조명 · 난방 · 환기 · 욕실 · 주방 · 창호",tools:"타일 · 벽지 · 페인트 · 러그 · 조명",brands:"KR · DE · AT 구매처",field:"빈 · 데사우 · 바일암라인 · 서울",glossary:"현장에서 쓰는 3개국어 용어",saved:"♡ 표시한 항목"};
$("#nav").innerHTML = NAV.map(([h,items])=>(h?`<div class="nav-h">${h}</div>`:"")+items.map(([r,i,n])=>`<a class="nav-a" href="#/${r}" data-r="${r}">${ico(i,18)}${n}</a>`).join("")).join("");
$("#tabbar").innerHTML = [["","home","홈"],["styles","style","스타일"],["board","art","레퍼런스"],["details","details","시공"],["brands","brands","브랜드"]].map(([r,i,n])=>`<a href="#/${r}" data-r="${r}">${ico(i,22)}<span>${n}</span></a>`).join("");

// 스타일 시대 그룹 (목록·이전/다음 순서)
const GROUPS = [["고전 · 역사 양식",["baroque","neoclass","gustav","biedermeier","country","arts","shaker","altbau","paris"]],["근대 운동 1890–1940",["nouveau","wien","destijl","bauhaus","deco","regency"]],["미드센추리 · 전후 1940–1980",["mcm","scandi","italian","spaceage","brutal","memphis"]],["현대 1980–",["minimal","industrial","japandi","organic","contemporary","maxi","boho","coastal","farm"]],["전통 · 지역",["hanok","wabi","medit","alpine"]]];
const grouped = new Set(GROUPS.flatMap(g=>g[1])); const rest = STYLES.filter(s=>!grouped.has(s.id)).map(s=>s.id); if (rest.length) GROUPS[3][1].push(...rest);
const ORDER = GROUPS.flatMap(g=>g[1]).filter(id=>STYLES.some(s=>s.id===id));
// ── 레퍼런스 이미지 (js/refs.js)
const CU = "https://upload.wikimedia.org/wikipedia/commons/";
// Wikimedia 썸네일 생성 제한(429)에 대비해 몇 번 재시도, 끝내 실패하면 숨김
window.imgRetry = im => { const n = +(im.dataset.r || 0);
  if (n < 4) { im.dataset.r = n + 1; setTimeout(() => { im.src = im.src.split("?")[0] + "?r=" + (n + 1); }, 1200 * (n + 1) + Math.random() * 1500); }
  else im.closest(".gal")?.classList.add("fail"); };
const refs = id => { const R = window.REFS && REFS[id]; if (!R) return [];
  return R.i.map(([p,ci,d]) => { const n = p.split("/").pop(); return [`${CU}thumb/${p}/960px-${n}`, decodeURIComponent(n), R.c[ci], d]; }); };
const sm = u => u.replace("/960px-","/500px-");
const STEP = 24;
const gallery = (arr, cls = "", step = STEP) => `<div class="gallery ${cls}">${arr.map((r,i)=>`<button class="gal${i>=step?" hide":""}" data-full="${r[0]}" data-file="${esc(r[1])}" data-cap="${esc(r[2])}" data-desc="${esc(r[3])}" ${r[4]?`data-href="${r[4]}" data-sub="${esc(r[5])}"`:""}><img loading="lazy" src="${sm(r[0])}" alt="${esc(r[2]+" — "+r[3])}" onerror="imgRetry(this)"><span class="cap">${esc(r[3]||r[2])}<small>${r[5]?esc(r[5])+" · ":""}${esc(r[2])}</small></span></button>`).join("")}</div>${arr.length>step?`<button class="btn line more-btn" data-more>이미지 더 보기 <span class="muted">(${arr.length-step}장 남음)</span></button>`:""}`;
const cover = s => { const im = window.IMG && IMG[s.img]; return im ? im.src : refs(s.id)[0]?.[0]; };

// ── helpers
const pic = (key, pal = ["#C8B79E","#8C9A8B"], label = "") => {
  const im = window.IMG && IMG[key];
  if (im) return `<img loading="lazy" src="${im.src}" alt="${esc(label)}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'gen',style:'background:linear-gradient(135deg,${pal[0]},${pal[pal.length-1]})',textContent:'${esc(label).slice(0,1)}'}))"><span class="credit" title="${esc(im.t)} — Wikimedia Commons">© Wikimedia</span>`;
  return `<div class="gen" style="background:linear-gradient(135deg,${pal[1]||pal[0]},${pal[pal.length-1]})">${esc(label).slice(0,1)}</div>`;
};
const palBar = p => `<div class="pal">${p.map(c=>`<span style="background:${c}"></span>`).join("")}</div>`;
const bmBtn = (id, cls="bm") => `<button class="${cls} ${S.bm[id]?"on":""}" data-bm="${id}" aria-label="저장">${S.bm[id]?"♥":"♡"}</button>`;
const flags = s => s.split(" ").map(c=>`<span class="flag ${c}">${c}</span>`).join("");
const head = (eb, t, p) => `<header class="page-head fade"><div class="eyebrow">${eb}</div><h1>${t}</h1>${p?`<p>${p}</p>`:""}</header>`;
const list = a => `<ul class="list">${a.map(x=>`<li>${x}</li>`).join("")}</ul>`;
const day = Math.floor(Date.now()/864e5);

// ── pages
const P = {};

P[""] = () => {
  const st = STYLES[day % STYLES.length], dt = DETAILS[day % DETAILS.length], ic = ICONS[day % ICONS.length];
  const mos = ORDER.map(id=>[id,refs(id)[(day+id.length)%Math.max(1,refs(id).length)]]).filter(x=>x[1]);
  const pickM = Array.from({length:Math.min(8,mos.length)},(_,i)=>mos[(day*7+i*5)%mos.length]);
  return `
  <section class="hero fade">
    <a class="ph" href="#/style/${st.id}">${pic(st.img, st.pal, st.n)}</a>
    <div class="txt">
      <div class="eyebrow">오늘의 스타일 · Today</div>
      <h1>${st.n}</h1><div class="latin muted">${st.en} · ${st.de}</div>
      ${palBar(st.pal)}
      <p class="lead" style="font-size:16px">${st.sum}</p>
      <div class="row"><a class="btn" href="#/style/${st.id}">스타일 읽기 →</a><a class="btn line" href="#/board">레퍼런스 보드</a></div>
    </div>
  </section>
  ${S.last?`<a class="card hover continue" href="${S.last.h}">${ico("deep",22)}<div><div class="eyebrow">마지막으로 본 곳</div><b>${esc(S.last.t)}</b></div>${ico("chev",20)}</a>`:""}
  <section class="section"><h2>레퍼런스 <small>누르면 해당 스타일로</small></h2>
    <div class="mosaic">${pickM.map(([id,r])=>`<a href="#/style/${id}"><img loading="lazy" src="${sm(r[0])}" alt="${esc(r[2])}"><span>${STYLES.find(s=>s.id===id).n}</span></a>`).join("")}</div></section>
  <section class="section"><div class="grid" style="--min:280px">
    <a class="card pad hover" href="#/details" data-open="${dt.id}"><div class="eyebrow">오늘의 디테일 · ${dt.c}</div><h3 style="margin-top:4px">${dt.n}</h3><div class="muted small">${dt.s}</div></a>
    <a class="card pad hover" href="#/furniture"><div class="eyebrow">오늘의 아이콘</div><h3 style="margin-top:4px">${ic.n}</h3><div class="muted small">${ic.d}, ${ic.y} — ${ic.t}</div></a>
  </div></section>
  ${NAV.slice(1).map(([h,items])=>`<section class="section"><h2>${h}</h2><div class="grid" style="--min:220px">${items.map(([r,i,n])=>`<a class="navcard" href="#/${r}">${ico(i,24)}<h3>${n}</h3><small>${BLURB[r]||""}</small></a>`).join("")}</div></section>`).join("")}`;
};

const styleCard = s => { const c = cover(s);
  return `<a class="card" href="#/style/${s.id}" style="position:relative">${bmBtn("s:"+s.id)}<div class="ph">${c?`<img loading="lazy" src="${sm(c)}" alt="${esc(s.n)}">`:pic(s.img,s.pal,s.n)}</div>${palBar(s.pal)}<div class="body"><h3>${s.n}</h3><div class="muted small">${s.en} · ${s.era} · 이미지 ${refs(s.id).length}</div></div></a>`; };

P.styles = (q) => {
  const cnt = {}; STYLES.forEach(s=>s.tags.forEach(t=>cnt[t]=(cnt[t]||0)+1));
  const tags = Object.keys(cnt).filter(t=>cnt[t]>=3).sort((x,y)=>cnt[y]-cnt[x]);
  const f = q || "전체", byId = id => STYLES.find(s=>s.id===id);
  const match = s => f==="전체" || s.tags.includes(f);
  return head("Style Encyclopedia","스타일 사전",`${STYLES.length}개 스타일을 시대순으로 묶었습니다. 스타일마다 레퍼런스 이미지, 핵심 특징, 소재·가구, 공간에 적용하는 법, 구매처를 담았어요.`)+
  `<div class="chips" role="group" aria-label="분위기 필터">${["전체",...tags].map(t=>`<a class="chip ${t===f?"on":""}" href="#/styles/${encodeURIComponent(t)}" ${t===f?'aria-current="true"':""}>${t}</a>`).join("")}</div>`+
  GROUPS.map(([g,ids])=>{const arr=ids.map(byId).filter(s=>s&&match(s)); return arr.length?`<section class="section" style="margin-top:28px"><h2>${g} <small>${arr.length}</small></h2><div class="grid" style="--min:230px">${arr.map(styleCard).join("")}</div></section>`:""}).join("");
};

// 스타일 상세 — 기본 정보와 심층 내용을 하나의 글로
P.style = (id) => {
  const s = STYLES.find(x=>x.id===id); if(!s) return P.styles();
  const d = DEEP[s.id], c = cover(s), R = refs(s.id);
  const rel = STYLES.filter(x=>x!==s && x.tags.some(t=>s.tags.includes(t))).slice(0,5);
  const k="s:"+s.id, oi=ORDER.indexOf(s.id), prev=STYLES.find(x=>x.id===ORDER[oi-1]), next=STYLES.find(x=>x.id===ORDER[oi+1]);
  S.last = {h:location.hash, t:s.n}; save();
  const tbl = rows => `<div class="tbl" style="max-height:none"><table><tbody>${rows.map(r=>`<tr><th scope="row" style="position:static;width:130px">${r[0]}</th><td>${r[1]}</td></tr>`).join("")}</tbody></table></div>`;
  const secs = [
    R.length && ["레퍼런스", `<p class="muted small" style="margin:0">이미지를 누르면 크게 보고 출처를 확인할 수 있어요.</p>${gallery(R)}`],
    ["핵심 특징", list(s.keys)],
    ...(d ? d.sec.map(x=>[x[0].replace(/^\d+\.\s*/,""), list(x[1])]) : []),
    ["소재 · 가구 · 인물", `<div class="facts"><div><h3>소재</h3>${list(s.mat)}</div><div><h3>대표 가구 · 오브제</h3>${list(s.fur)}</div><div><h3>디자이너 · 인물</h3>${list(s.ppl)}</div></div>`],
    d && ["주요 인물과 작품", `<div class="who">${d.who.map(w=>`<div><h3>${w[0]}</h3><p>${w[1]}</p></div>`).join("")}</div>`],
    d && ["공간에 적용하기", tbl(d.recipe)],
    ["실전 노트", `<div class="note pro"><b>PRO TIP</b>${s.tip}</div><div class="note no"><b>피해야 할 것</b>${s.avoid}</div><div class="note ok"><b>어디서 사나 · KR / DE / AT</b>${s.buy}</div>${d?`<h3 style="margin:18px 0 6px;font-size:16px">진품 · 구매 가이드</h3>${list(d.real)}`:""}`],
    d && ["직접 보러 가기", list(d.visit)],
    d && ["더 읽을거리", list(d.read)],
    d && ["흔한 오해", d.myth.map(m=>`<div class="note no">${m}</div>`).join("")]
  ].filter(Boolean);
  return `<nav class="crumb" aria-label="위치"><a href="#/styles">스타일 사전</a>${ico("chev",14)}<span>${GROUPS.find(g=>g[1].includes(s.id))?.[0]||""}</span>${ico("chev",14)}<b>${s.n}</b></nav>
  <section class="detail-hero fade">${c?`<img src="${c}" alt="${esc(s.n)}">`:`<div class="gen" style="background:linear-gradient(135deg,${s.pal[1]},${s.pal[4]})"></div>`}
    <div class="in"><div class="eyebrow">${s.era} · ${s.org}</div><h1>${s.n}</h1><div class="latin" style="opacity:.85">${s.en} / ${s.de}</div>
    <div style="margin-top:10px">${s.tags.map(t=>`<span class="tag" style="background:rgba(255,255,255,.18);color:#fff">${t}</span>`).join("")}</div></div>
    ${c?`<span class="credit" style="position:absolute;right:12px;bottom:8px;z-index:2;font-size:11px;color:#fff;opacity:.7">Photo: Wikimedia Commons</span>`:""}
  </section>
  <div class="art-layout"><article class="prose">
    <p class="lead">${s.sum}</p>${d?`<p style="color:var(--ink2);line-height:1.85">${d.intro}</p>`:""}
    <div class="row"><button class="btn line" data-bm="${k}">${S.bm[k]?"♥ 저장됨":"♡ 저장"}</button></div>
    ${secs.map((x,i)=>`<section class="sec" id="ch-${i}"><h2>${x[0]}</h2>${x[1]}</section>`).join("")}
  </article>
  <aside>
    <div class="card pad toc"><h3>목차</h3>${secs.map((x,i)=>`<a href="#ch-${i}" data-toc="${i}">${x[0]}</a>`).join("")}</div>
    <div class="card pad"><h3>팔레트</h3><p class="muted small">칩을 누르면 HEX가 복사됩니다. 60·30·10 비율로 써보세요.</p>
      <div class="swatches">${s.pal.map(c=>`<button class="sw" data-copy="${c}"><div style="background:${c}"></div><span>${c}</span></button>`).join("")}</div>
      <a class="btn line" style="margin-top:14px" href="#/color/${s.pal[3].slice(1)}">이 팔레트로 배색 실험 →</a></div>
    ${rel.length?`<div class="card pad"><h3>비슷한 스타일</h3>${rel.map(r=>`<a class="row rel" href="#/style/${r.id}"><span style="width:28px;height:28px;border-radius:6px;background:linear-gradient(135deg,${r.pal[1]},${r.pal[3]})"></span>${r.n}<span class="muted small" style="margin-left:auto">${r.era}</span></a>`).join("")}</div>`:""}
  </aside></div>
  <nav class="pager" aria-label="이전·다음 스타일">${prev?`<a href="#/style/${prev.id}">${ico("back",18)}<span><small>이전</small>${prev.n}</span></a>`:"<span></span>"}${next?`<a href="#/style/${next.id}" style="text-align:right;justify-content:flex-end"><span><small>다음</small>${next.n}</span>${ico("chev",18)}</a>`:""}</nav>`;
};

// 레퍼런스 보드 — 전체 이미지를 시대 그룹별로
P.board = (g) => {
  const f = g || "전체";
  const ids = f==="전체" ? ORDER : (GROUPS.find(x=>x[0]===f)?.[1]||ORDER);
  const all = ids.flatMap(id=>{const s=STYLES.find(x=>x.id===id); return s?refs(id).map(r=>[...r,"#/style/"+id,s.n]):[];});
  return head("Reference Board","레퍼런스 보드",`스타일별 레퍼런스 이미지 ${all.length}장. 이미지를 누르면 크게 보고, 해당 스타일 설명으로 넘어갈 수 있어요. 모두 Wikimedia Commons의 자유 라이선스 이미지입니다.`)+
  `<div class="chips" role="group" aria-label="시대 필터">${["전체",...GROUPS.map(x=>x[0])].map(t=>`<a class="chip ${t===f?"on":""}" href="#/board/${encodeURIComponent(t)}">${t}</a>`).join("")}</div>`+gallery(all,"lg");
};

P.designers = (mv) => { const f = mv || "전체"; const mvs = [...new Set(DESIGNERS.map(d=>d[3]))];
  return head("Designers","디자이너 "+DESIGNERS.length+"인","인테리어를 공부한다는 건 결국 '누가 왜 그렇게 만들었는지'를 아는 것. 운동별로 묶어 읽으세요.")+
  `<input type="search" id="dq" placeholder="이름·작품 검색 (예: 호프만, Arco, 의자)" style="max-width:380px;margin-bottom:12px" aria-label="디자이너 검색">
  <div class="chips" role="group" aria-label="운동별 필터">${["전체",...mvs].map(t=>`<a class="chip ${t===f?"on":""}" href="#/designers/${encodeURIComponent(t)}">${t}</a>`).join("")}</div>
  <div class="grid" style="--min:260px" id="dgrid">${DESIGNERS.filter(d=>f==="전체"||d[3]===f).map(d=>`<div class="card pad dcard"><div class="row" style="gap:12px;align-items:flex-start"><span class="avatar" aria-hidden="true">${d[0].replace(/[^A-Za-z가-힣]/g,"").slice(0,1)}</span><div><h3 style="font-size:17px">${d[0]}</h3><div class="muted small">${d[1]} · ${d[2]}</div></div></div><div style="margin:10px 0 6px"><span class="tag">${d[3]}</span></div><p class="small" style="margin:0"><b>대표작</b> ${d[4]}</p><p class="small muted" style="margin:4px 0 0">${d[5]}</p></div>`).join("")}</div>`;
};

P.field = () => head("Field Trips","답사 지도","책보다 한 번 가보는 게 낫습니다. 독일·오스트리아·한국에서 직접 볼 수 있는 인테리어·디자인 명소.")+
  `<div class="grid" style="--min:300px">${FIELD.map(f=>`<div class="card pad"><div class="row">${ico("field",20)}<h3>${f[0]}</h3><span class="flag ${f[1]}" style="margin-left:auto">${f[1]}</span></div>${list(f[2].map(x=>`<a class="ext" href="https://www.google.com/maps/search/${encodeURIComponent(x.replace(/\(.*?\)/g,"")+" "+f[0].split(" ")[0])}" target="_blank" rel="noopener">${x}</a>`))}</div>`).join("")}</div>
  <p class="muted small" style="margin-top:16px">각 장소를 누르면 지도에서 열립니다. 개관 시간·예약 여부는 방문 전 확인하세요.</p>`;

P.history = () => head("History of Interiors","디자인 역사","양식은 '그 시대의 문제에 대한 해답'입니다. 왜 그렇게 생겼는지를 알면 응용할 수 있습니다. 독일·오스트리아는 근대 디자인의 발상지 — 직접 가볼 수 있는 곳이 많아요.")+
  `<div class="tl">${HISTORY.map((h,hi)=>`<div class="tl-item fade"><div class="ph">${pic(h.img,["#C8B79E","#4A3426"],h.n)}</div>
   <div><div class="eyebrow">${h.y} · ${h.r}</div><h2 style="margin:4px 0 6px">${h.n}</h2><p>${h.t}</p>
   <div>${h.k.map(k=>`<span class="tag n">${k}</span>`).join("")}</div>${refs("h"+hi).length?gallery(refs("h"+hi),"strip",8):""}</div></div>`).join("")}</div>
  <div class="card pad" style="margin-top:30px"><h3>현장 학습 — 독일 · 오스트리아</h3>${list([
   "빈: MAK 응용미술관(빈 공방·Thonet), Hofmobiliendepot(비더마이어·황실 가구), Looshaus·American Bar(로스), 분리파 전시관, 오토 바그너 Postsparkasse, Leopold Museum",
   "데사우: 바우하우스 교사·마이스터하우스 / 바이마르: Haus am Horn, Bauhaus-Museum / 베를린: Bauhaus-Archiv",
   "바일암라인: Vitra Campus & Design Museum(게리·안도·자하 하디드·SANAA 건축)",
   "슈투트가르트: 바이센호프 주택단지(Weissenhofmuseum im Haus Le Corbusier)",
   "뮌헨: Die Neue Sammlung(Pinakothek der Moderne), 아말리엔부르크(로코코 정점)",
   "체코 브르노(빈에서 1.5시간): 투겐트하트 주택 — 미스의 걸작, 사전 예약 필수"])}</div>`;

P.space = () => head("Spatial Composition","공간 구성법","디자인 원칙 → 인체공학 치수 → 방별 가이드 → 한국과 독일·오스트리아 주거 문화의 차이.")+
  `<section class="section"><h2>디자인 원칙 9</h2><div class="grid" style="--min:280px">${PRINCIPLES.map((p,i)=>`<div class="card pad"><div class="eyebrow">0${i+1}</div><h3>${p.n}</h3><p class="small" style="color:var(--ink2)">${p.d}</p><div class="note pro small"><b>적용</b>${p.tip}</div></div>`).join("")}</div></section>
  <section class="section"><h2>인체공학 치수표 <small>단위 cm</small></h2>
  <input type="search" id="dimq" placeholder="검색: 식탁, 펜던트, 스위치…" style="max-width:360px;margin-bottom:12px">
  <div class="tbl"><table><thead><tr><th>공간</th><th>항목</th><th>치수</th></tr></thead><tbody id="dimt">${DIMENSIONS.map(d=>`<tr><td><span class="tag n">${d[0]}</span></td><td>${d[1]}</td><td><b>${d[2]}</b></td></tr>`).join("")}</tbody></table></div></section>
  <section class="section"><h2>방별 가이드</h2>${ROOMS.map(r=>`<details class="acc"><summary><span style="font-size:22px">${r.i}</span><h3>${r.n}</h3><span class="chev">›</span></summary><div class="acc-body">${list(r.t)}</div></details>`).join("")}</section>
  <section class="section"><h2>한국 vs 독일 · 오스트리아</h2><div class="tbl"><table><thead><tr><th>항목</th><th><span class="flag KR">KR</span> 한국</th><th><span class="flag DE">DE</span><span class="flag AT">AT</span> 독일·오스트리아</th></tr></thead><tbody>${CULTURE.map(c=>`<tr><td><b>${c[0]}</b></td><td>${c[1]}</td><td>${c[2]}</td></tr>`).join("")}</tbody></table></div></section>`;

// ── color math
const hex2hsl = h => { let r=parseInt(h.slice(1,3),16)/255,g=parseInt(h.slice(3,5),16)/255,b=parseInt(h.slice(5,7),16)/255; const M=Math.max(r,g,b),m=Math.min(r,g,b); let H=0,Sx=0,L=(M+m)/2; if(M!==m){const d=M-m;Sx=L>.5?d/(2-M-m):d/(M+m);H=M===r?(g-b)/d+(g<b?6:0):M===g?(b-r)/d+2:(r-g)/d+4;H*=60;} return [H,Sx*100,L*100]; };
const hsl2hex = (h,s,l) => { h=((h%360)+360)%360; s=Math.max(0,Math.min(100,s))/100; l=Math.max(0,Math.min(100,l))/100; const k=n=>(n+h/30)%12, a=s*Math.min(l,1-l), f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1)); return "#"+[f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,"0")).join("").toUpperCase(); };
const HARM = {mono:["단색",[0,0,0]],analog:["유사색",[-30,0,30]],comp:["보색",[0,180,180]],split:["분할보색",[0,150,210]],triad:["삼각",[0,120,240]],tetra:["사각",[0,90,180]]};
const harmony = (base, type, tame) => {
  const [h,s,l] = hex2hsl(base), off = HARM[type][1], sc = tame ? .55 : 1;
  return [hsl2hex(h+off[0], s*.25*sc+4, 93), hsl2hex(h+off[0], s*.35*sc+6, 80), hsl2hex(h+off[1], s*.6*sc+8, 55), hsl2hex(h+off[2], s*sc, Math.min(l,50)), hsl2hex(h+off[1], s*.4*sc+6, 20)];
};
const roomSVG = c => `<svg viewBox="0 0 600 360" xmlns="http://www.w3.org/2000/svg">
 <rect width="600" height="270" fill="${c[0]}"/><rect y="270" width="600" height="90" fill="${c[1]}"/>
 <rect x="380" y="40" width="150" height="110" fill="#fff" opacity=".55"/><rect x="390" y="50" width="130" height="90" fill="${c[3]}" opacity=".9"/>
 <rect x="70" y="80" width="90" height="120" fill="${c[4]}" opacity=".85"/><rect x="80" y="90" width="70" height="100" fill="${c[0]}"/><circle cx="115" cy="140" r="26" fill="${c[3]}"/>
 <rect x="150" y="185" width="290" height="70" rx="14" fill="${c[2]}"/><rect x="140" y="215" width="310" height="60" rx="14" fill="${c[2]}"/><rect x="160" y="165" width="270" height="55" rx="16" fill="${c[2]}" style="filter:brightness(1.08)"/>
 <rect x="175" y="185" width="50" height="40" rx="10" fill="${c[3]}"/><rect x="365" y="185" width="50" height="40" rx="10" fill="${c[4]}"/>
 <rect x="150" y="275" width="6" height="18" fill="${c[4]}"/><rect x="434" y="275" width="6" height="18" fill="${c[4]}"/>
 <line x1="520" y1="0" x2="520" y2="140" stroke="${c[4]}" stroke-width="2"/><path d="M490 140 h60 l-12 30 h-36z" fill="${c[3]}"/>
 <ellipse cx="300" cy="320" rx="200" ry="22" fill="${c[4]}" opacity=".18"/>
 <rect x="470" y="230" width="50" height="45" fill="${c[4]}" opacity=".9"/><circle cx="495" cy="200" r="34" fill="#5E7A5A" opacity=".85"/>
</svg>`;

P.color = (hex) => {
  const base = "#" + (hex && /^[0-9a-f]{6}$/i.test(hex) ? hex : "8C9A8B").toUpperCase();
  return head("Colour","색채 조합법","색은 이론 70%, 조명·면적·소재 30%. 아래 생성기로 직접 실험하고, 큐레이션 팔레트를 저장하세요.")+
  `<section class="card tool fade"><div class="wheel-wrap">
    <div><label class="f">기준 색</label><input type="color" id="cbase" value="${base}" style="width:100%;height:120px;border:0;border-radius:14px;padding:0;background:none">
      <label class="f">배색 규칙</label><select id="charm">${Object.entries(HARM).map(([k,v])=>`<option value="${k}" ${k==="analog"?"selected":""}>${v[0]}</option>`).join("")}</select>
      <label class="chk" style="margin-top:10px"><input type="checkbox" id="ctame" checked> 인테리어용 저채도 보정</label>
      <div class="swatches" id="csw" style="margin-top:12px"></div>
      <p class="muted small">왼쪽부터: 벽(60) · 바닥/대면적 · 소파(30) · 포인트(10) · 깊은 대비색</p></div>
    <div class="room" id="croom"></div>
  </div></section>
  <section class="section"><h2>이론</h2><div class="grid" style="--min:300px">${COLOR_THEORY.map(c=>`<div class="card pad"><h3>${c.n}</h3><p class="small" style="color:var(--ink2)">${c.t}</p></div>`).join("")}</div></section>
  <section class="section"><h2>큐레이션 팔레트</h2><div class="grid" style="--min:220px">${PALETTES.map(p=>`<div class="card"><div style="display:flex;height:90px">${p.c.map(c=>`<button data-copy="${c}" title="${c}" style="flex:1;background:${c}"></button>`).join("")}</div><div class="body row"><b>${p.n}</b><a class="small muted" style="margin-left:auto" href="#/color/${p.c[3].slice(1)}">실험 →</a></div></div>`).join("")}</div></section>`;
};
const bindColor = () => {
  const run = () => { const c = harmony($("#cbase").value, $("#charm").value, $("#ctame").checked);
    $("#csw").innerHTML = c.map((x,i)=>`<button class="sw" data-copy="${x}"><div style="background:${x}"></div><span>${["60","바닥","30","10","대비"][i]}</span></button>`).join("");
    $("#croom").innerHTML = roomSVG(c); };
  ["#cbase","#charm","#ctame"].forEach(s=>$(s).addEventListener("input",run)); run();
};

P.details = (cat) => {
  const cats = [...new Set(DETAILS.map(d=>d.c))]; const f = cat || "전체";
  const arr = f==="전체" ? DETAILS : DETAILS.filter(d=>d.c===f);
  return head("Construction Details","시공 디테일","고급 인테리어와 평범한 인테리어의 차이는 '디테일'에서 납니다. 공정별 원리 · 한국/독일 기준 · 전문가 팁 · 현장 검수 체크리스트.")+
  `<div class="chips">${["전체",...cats].map(t=>`<a class="chip ${t===f?"on":""}" href="#/details/${encodeURIComponent(t)}">${t} <span class="muted">${t==="전체"?DETAILS.length:DETAILS.filter(d=>d.c===t).length}</span></a>`).join("")}</div>
  ${arr.map(d=>`<details class="acc" id="${d.id}"><summary><div><div class="eyebrow">${d.c}</div><h3>${d.n}</h3><div class="muted small">${d.s}</div></div><span class="chev">›</span></summary>
  <div class="acc-body">${list(d.p)}
    ${d.kr?`<div class="note kr"><b><span class="flag KR">KR</span> 한국</b>${d.kr}</div>`:""}${d.de?`<div class="note de"><b><span class="flag DE">DE</span><span class="flag AT">AT</span> 독일 · 오스트리아</b>${d.de}</div>`:""}
    ${d.pro?`<div class="note pro"><b>PRO TIP</b>${d.pro}</div>`:""}
    ${d.chk?`<div class="card pad" style="box-shadow:none;margin-top:12px"><h3 style="font-size:15px">현장 검수 체크리스트</h3>${d.chk.map((c,i)=>{const k=d.id+":"+i;return `<label class="chk"><input type="checkbox" data-chk="${k}" ${S.chk[k]?"checked":""}><span>${c}</span></label>`}).join("")}</div>`:""}
    <div class="row" style="margin-top:12px"><button class="btn line" data-bm="${d.id}">${S.bm[d.id]?"♥ 저장됨":"♡ 저장"}</button></div>
  </div></details>`).join("")}`;
};

P.materials = () => { const M = MATERIALS;
  const blk = (t, arr, fn, k) => `<section class="section"><h2>${t}</h2>${refs(k).length?gallery(refs(k),"",8):""}<div class="card">${arr.map(fn).join("")}</div></section>`;
  return head("Materials & Finishes","재료 · 마감","소재의 성격을 알면 스타일을 '재료'로 구현할 수 있습니다. 경도(Janka, lbf)는 높을수록 찍힘에 강합니다.")+
  `<section class="section"><h2>마감 레퍼런스 <small>미장 · 콘크리트 · 리놀륨 · 벽지</small></h2>${gallery(refs("m_finish"),"",12)}</section>`+
  blk("목재 Wood", M.wood, w=>`<div class="mat-sw"><span class="c" style="background:${w[1]}"></span><div><b>${w[0]}</b> <span class="tag n">${w[2]}</span><div class="small" style="color:var(--ink2)">${w[3]}</div></div></div>`, "m_wood")+
  blk("석재 Stone", M.stone, w=>`<div class="mat-sw"><span class="c" style="background:${w[1]}"></span><div><b>${w[0]}</b><div class="small" style="color:var(--ink2)">${w[2]}</div></div></div>`, "m_stone")+
  blk("타일 Tile", M.tile, w=>`<div class="mat-sw"><div><b>${w[0]}</b><div class="small" style="color:var(--ink2)">${w[1]}</div></div></div>`, "m_tile")+
  blk("패브릭 Textile", M.textile, w=>`<div class="mat-sw"><div><b>${w[0]}</b><div class="small" style="color:var(--ink2)">${w[1]}</div></div></div>`, "m_textile")+
  blk("금속 Metal", M.metal, w=>`<div class="mat-sw"><div><b>${w[0]}</b><div class="small" style="color:var(--ink2)">${w[1]}</div></div></div>`, "m_metal")+
  `<p class="muted small">더 깊은 시공 정보(줄눈·방수·상판 엣지)는 <a href="#/details" style="text-decoration:underline">시공 디테일</a>에서.</p>`;
};

P.furniture = () => head("Icons & Objets","가구 · 오브제","디자인사를 바꾼 가구 30선과 오브제 스타일링 원칙. 대부분 지금도 정식 생산 — 짝퉁(레플리카) 대신 정품이나 빈티지를 추천합니다.")+
  `<div class="grid" style="--min:220px">${ICONS.map((x,i)=>`<div class="card" style="position:relative">${bmBtn("i:"+i)}<div class="ph">${pic(x.img,["#D9C6A5","#4A3426"],x.n)}</div><div class="body"><div class="eyebrow">${x.y} · ${x.o}</div><h3>${x.n}</h3><div class="muted small">${x.d}</div><p class="small">${x.t}</p><div class="small"><b>생산</b> ${x.b}</div>${refs("i"+i).length?gallery(refs("i"+i),"strip",4):""}</div></div>`).join("")}</div>
  <section class="section"><h2>오브제 스타일링 10원칙</h2><div class="grid" style="--min:260px">${OBJETS.map((o,i)=>`<div class="card pad"><div class="eyebrow">${String(i+1).padStart(2,"0")}</div><h3>${o[0]}</h3><p class="small" style="color:var(--ink2)">${o[1]}</p></div>`).join("")}</div></section>`;

P.systems = () => head("Building Services","설비","조명·난방·환기·욕실·주방·창호·전기. 한국과 독일·오스트리아는 설비 표준이 많이 다릅니다.")+
  `${gallery(refs("sys"),"",8)}<div class="grid" style="--min:340px;margin-top:10px">${SYSTEMS.map(s=>`<div class="card pad"><div style="font-size:26px">${s.i}</div><h3>${s.n}</h3>${list(s.pts)}</div>`).join("")}</div>
  <p class="muted small" style="margin-top:18px">시공 관점의 전기·조명·방수 디테일은 <a href="#/details" style="text-decoration:underline">시공 디테일</a> 참고.</p>`;

let BF = {c:"전체", k:"ALL", q:""};
P.brands = () => head("Brands & Suppliers","브랜드 · 공급처",`한국·독일·오스트리아에서 구매 가능한 ${BRANDS.length}개 브랜드·매장. 가격대 € ~ €€€€. 한국 판매 여부는 공식 수입처·편집숍 기준이며 변동될 수 있으니 구매 전 확인하세요.`)+
  `<div class="row" style="margin-bottom:10px"><input type="search" id="bq" placeholder="브랜드, 메모 검색 (예: 수전, Wien, 헤링본)" value="${esc(BF.q)}" style="max-width:380px"></div>
  <div class="chips">${["ALL","KR","DE","AT"].map(k=>`<button class="chip ${BF.k===k?"on":""}" data-bk="${k}">${k==="ALL"?"전체 국가":k==="KR"?"KR 한국":k==="DE"?"DE 독일":"AT 오스트리아"}</button>`).join("")}</div>
  <div class="chips">${["전체",...BRAND_CATS].map(c=>`<button class="chip ${BF.c===c?"on":""}" data-bc="${c}">${c}</button>`).join("")}</div>
  <div class="card" id="blist"></div>`;
const renderBrands = () => {
  const q = BF.q.toLowerCase();
  const arr = BRANDS.filter(b=>(BF.c==="전체"||b[1]===BF.c)&&(BF.k==="ALL"||b[2].includes(BF.k))&&(!q||(b[0]+b[6]+b[3]+b[1]).toLowerCase().includes(q)));
  $("#blist").innerHTML = `<div class="brand-row hide-m" style="font-size:12px;color:var(--muted);font-weight:600"><span>브랜드</span><span class="hide-m">카테고리</span><span class="hide-m">구매 가능</span><span class="hide-m">가격</span><span class="hide-m">메모</span></div>`+
  (arr.map(b=>`<div class="brand-row"><span class="nm"><a href="${b[5]}" target="_blank" rel="noopener">${esc(b[0])} ↗</a><div class="muted small" style="font-weight:400">원산 ${b[3]}</div></span><span class="hide-m small">${b[1]}</span><span>${flags(b[2])}</span><span class="tier hide-m">${"€".repeat(b[4])}</span><span class="memo small">${esc(b[6])}</span></div>`).join("") || `<div class="pad muted">결과 없음</div>`);
};

P.glossary = () => head("Glossary","용어집","현장·쇼룸·Baumarkt에서 바로 쓰는 한국어 · 독일어 · 영어 인테리어 용어.")+
  `<input type="search" id="gq" placeholder="검색: Fuge, 걸레받이, hinge…" style="max-width:380px;margin-bottom:12px">
  <div class="tbl"><table><thead><tr><th>한국어</th><th>Deutsch</th><th>English</th><th>메모</th></tr></thead><tbody id="gt">${GLOSSARY.map(g=>`<tr><td><b>${g[0]}</b></td><td>${g[1]}</td><td class="muted">${g[2]}</td><td class="small">${g[3]}</td></tr>`).join("")}</tbody></table></div>`;

// ── tools
const T = [
 {id:"tile",n:"타일 수량",f:[["가로 (m)",3],["세로 (m)",2.4],["타일 가로 (mm)",600],["타일 세로 (mm)",1200],["로스 % (일자10·대각/헤링본15)",10],["박스당 장수",2]],
  c:v=>{const a=v[0]*v[1],t=v[2]*v[3]/1e6,n=Math.ceil(a/t*(1+v[4]/100));return `면적 ${a.toFixed(2)}㎡ → <b>${n}장</b> · ${Math.ceil(n/v[5])}박스<br><span class="muted small">같은 로트 번호로 한 번에 발주하세요.</span>`}},
 {id:"wp",n:"벽지 롤 수",f:[["방 둘레 (m)",14],["벽 높이 (m)",2.4],["창·문 면적 차감 (㎡)",4],["패턴 반복 Rapport (cm)",0]],
  c:v=>{const per=Math.max(0,v[0]-v[2]/v[1]),r=v[3]/100;const eu=Math.ceil(Math.ceil(per/.53)/Math.max(1,Math.floor(10.05/(v[1]+r+.05))));const kr=Math.ceil(Math.ceil(per/1.06)/Math.max(1,Math.floor(15.6/(v[1]+r+.05))));return `DE·AT 유로롤(0.53×10.05m): <b>${eu+1}롤</b><br>KR 실크 광폭(1.06×15.6m): <b>${kr+1}롤</b><br><span class="muted small">여유 1롤 포함 · 천장 별도</span>`}},
 {id:"paint",n:"페인트 양",f:[["벽 면적 (㎡)",40],["도장 횟수",2],["도포율 (㎡/L, 보통 7–10)",8]],c:v=>`약 <b>${(v[0]*v[1]/v[2]).toFixed(1)} L</b><br><span class="muted small">프라이머 별도 · 진한 색은 3회 고려</span>`},
 {id:"rug",n:"러그 크기",f:[["소파 폭 (cm)",220],["소파 깊이 (cm)",95]],c:v=>`앞다리 올림 배치: <b>${Math.round(v[0]+40)} × ${Math.round(v[1]+90)}cm</b> 이상<br><span class="muted small">가까운 규격: ${[[160,230],[200,300],[250,350],[300,400]].find(s=>s[1]>=v[0]+30)?.join("×")||"맞춤"}cm</span>`},
 {id:"pend",n:"식탁 펜던트",f:[["식탁 길이 (cm)",180],["식탁 폭 (cm)",90]],c:v=>{const n=v[0]>=200?3:v[0]>=140?2:1;return `펜던트 <b>${n}개</b> · 지름 ${Math.round(v[1]*.5)}–${Math.round(v[1]*.66/(n>1?1.3:1))}cm<br>하단 높이: 상판 위 65–80cm · 식탁 끝에서 최소 15cm 안쪽`}},
 {id:"tv",n:"TV 시청 거리",f:[["화면 (inch)",65]],c:v=>{const d=v[0]*2.54;return `4K 권장 거리 <b>${(d*1/100).toFixed(1)}–${(d*1.5/100).toFixed(1)} m</b><br><span class="muted small">화면 중심 높이 100–110cm</span>`}},
 {id:"curt",n:"커튼",f:[["창 폭 (cm)",200],["천장 높이 (cm)",240],["주름 배수 (1.5–2.5)",2]],c:v=>{const rail=v[0]+40;return `레일 <b>${rail}cm</b>(양쪽 20cm) · 원단 폭 <b>${Math.round(rail*v[2])}cm</b><br>길이 ${v[1]-2}cm(천장 레일, 바닥 1–2cm 띄움)`}},
 {id:"pyeong",n:"평 ↔ ㎡",f:[["평",32]],c:v=>`<b>${(v[0]*3.3058).toFixed(1)} ㎡</b> · 역산: 100㎡ = ${(100/3.3058).toFixed(1)}평<br><span class="muted small">한국 '32평'은 보통 공급면적 — 전용면적은 약 84㎡</span>`}
];
P.tools = () => head("Tools","도구 · 계산기","현장에서 바로 쓰는 계산기와 배색 실험실. 값은 기기에 저장되지 않습니다.")+
  `<div class="grid" style="--min:300px">${T.map(t=>`<div class="card tool" data-tool="${t.id}"><h3>${t.n}</h3><div class="fields">${t.f.map((f,i)=>`<div><label class="f">${f[0]}</label><input type="number" step="any" value="${f[1]}" data-i="${i}"></div>`).join("")}</div><div class="out"></div></div>`).join("")}
  <a class="card hover tool" href="#/color"><h3>◑ 배색 생성기 →</h3><p class="muted small">기준 색 + 배색 규칙으로 60-30-10 방 미리보기</p></a></div>`;
const bindTools = () => $$("[data-tool]").forEach(el=>{const t=T.find(x=>x.id===el.dataset.tool);const run=()=>{const v=$$("input",el).map(i=>+i.value||0);$(".out",el).innerHTML=t.c(v)};el.addEventListener("input",run);run();});

P.saved = () => { const ks=Object.keys(S.bm).filter(k=>S.bm[k]);
  const st=ks.filter(k=>k.startsWith("s:")).map(k=>STYLES.find(s=>"s:"+s.id===k)).filter(Boolean);
  const dt=ks.filter(k=>/^d\d/.test(k)).map(k=>DETAILS.find(d=>d.id===k)).filter(Boolean);
  const ic=ks.filter(k=>k.startsWith("i:")).map(k=>ICONS[+k.slice(2)]).filter(Boolean);
  return head("Saved","저장함","♡ 표시한 스타일·디테일·가구. 이 기기 브라우저에 저장됩니다.")+
  (ks.length? `${st.length?`<section class="section"><h2>스타일</h2><div class="grid" style="--min:220px">${st.map(styleCard).join("")}</div></section>`:""}
  ${dt.length?`<section class="section"><h2>시공 디테일</h2>${dt.map(d=>`<a class="card pad hover" style="display:block;margin-bottom:10px" href="#/details/${encodeURIComponent(d.c)}" data-open="${d.id}"><div class="eyebrow">${d.c}</div><h3>${d.n}</h3></a>`).join("")}</section>`:""}
  ${ic.length?`<section class="section"><h2>가구</h2><div class="grid" style="--min:200px">${ic.map(x=>`<div class="card"><div class="ph">${pic(x.img,["#D9C6A5","#4A3426"],x.n)}</div><div class="body"><h3>${x.n}</h3><div class="muted small">${x.d}, ${x.y}</div></div></div>`).join("")}</div></section>`:""}`
  : `<div class="card pad muted">아직 저장한 항목이 없어요. 스타일이나 디테일에서 ♡를 눌러보세요.</div>`);
};

// ── router
let pendingOpen = null;
const route = () => {
  const [r="", arg] = location.hash.replace(/^#\/?/,"").split("/").map(decodeURIComponent);
  const fn = P[r] || P[""];
  app.innerHTML = fn(arg);
  $$(".nav-a, .tabbar a").forEach(a=>{const on=a.dataset.r===r || (r==="style"&&a.dataset.r==="styles"); a.classList.toggle("on", on); on?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current");});
  $("#rprog").style.width="0";
  document.body.classList.remove("menu-open");
  if (!pendingOpen) window.scrollTo(0,0);
  if (r==="color") bindColor();
  if (r==="tools") bindTools();
  if (r==="brands") { renderBrands(); $("#bq").addEventListener("input",e=>{BF.q=e.target.value;renderBrands();}); }
  if (r==="glossary") $("#gq").addEventListener("input",e=>{const q=e.target.value.toLowerCase();$$("#gt tr").forEach(tr=>tr.hidden=!tr.textContent.toLowerCase().includes(q));});
  if (r==="designers") $("#dq").addEventListener("input",e=>{const q=e.target.value.toLowerCase();$$(".dcard").forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(q));});
  if (r==="space") $("#dimq").addEventListener("input",e=>{const q=e.target.value.toLowerCase();$$("#dimt tr").forEach(tr=>tr.hidden=!tr.textContent.toLowerCase().includes(q));});
  if (pendingOpen) { const el=document.getElementById(pendingOpen); if(el){el.open=true;setTimeout(()=>el.scrollIntoView({behavior:"smooth",block:"start"}),50);} pendingOpen=null; }
  const t = $("h1", app); document.title = (t? t.textContent+" — ":"")+"Atelier";
};
addEventListener("hashchange", route);
// 읽기 진행 막대 + 목차 현재 위치
addEventListener("scroll", () => {
  const art = $(".prose"); const bar = $("#rprog"); if (!art) { bar.style.width = "0"; return; }
  const top = art.offsetTop, h = art.offsetHeight - innerHeight * .6;
  bar.style.width = Math.max(0, Math.min(100, (scrollY - top + innerHeight * .3) / h * 100)) + "%";
  let cur = -1; $(".sec").forEach((c,i)=>{ if (c.getBoundingClientRect().top < innerHeight*.35) cur = i; });
  $$("[data-toc]").forEach((a,i)=>a.classList.toggle("on", i===cur));
}, {passive:true});

// ── global events
document.addEventListener("click", e => {
  const toc = e.target.closest("[data-toc]");
  const jp = e.target.closest("[data-jump]"); if (jp) { document.getElementById(jp.dataset.jump)?.scrollIntoView({behavior:"smooth",block:"start"}); return; }
  if (toc) { e.preventDefault(); document.getElementById("ch-"+toc.dataset.toc)?.scrollIntoView({behavior:"smooth",block:"start"}); return; }
  const t = e.target.closest("[data-act],[data-bm],[data-copy],[data-chk],[data-bk],[data-bc],[data-open]");
  if (!t) { if (e.target.id==="scrim") document.body.classList.remove("menu-open"); return; }
  const d = t.dataset;
  if (d.act==="menu") document.body.classList.toggle("menu-open");
  else if (d.act==="theme") { const n=document.documentElement.dataset.theme==="dark"?"light":"dark"; document.documentElement.dataset.theme=n; S.theme=n; save(); }
  else if (d.act==="search") openSearch();
  else if (d.bm) { e.preventDefault(); e.stopPropagation(); S.bm[d.bm]=!S.bm[d.bm]; save(); toast(S.bm[d.bm]?"저장했어요 ♥":"저장 해제"); rerender(); }
  else if (d.copy) { navigator.clipboard?.writeText(d.copy); toast(d.copy+" 복사됨"); }
  else if (d.chk) { S.chk[d.chk]=t.checked; save(); }
  else if (d.bk) { BF.k=d.bk; $$("[data-bk]").forEach(b=>b.classList.toggle("on",b===t)); renderBrands(); }
  else if (d.bc) { BF.c=d.bc; $$("[data-bc]").forEach(b=>b.classList.toggle("on",b===t)); renderBrands(); }
  else if (d.open) pendingOpen = d.open;
});
// ── 라이트박스 (같은 .gallery 안의 이미지들을 넘겨보기)
const lb = $("#lb"); let LB = [], LI = 0, lbFrom = null;
const lbShow = () => { const g = LB[LI].dataset;
  $("img", lb).src = g.full; $("img", lb).alt = g.cap;
  $(".lb-cap", lb).innerHTML = `<b>${esc(g.desc||g.cap)}</b><small>관련 주제: ${g.sub?esc(g.sub)+" · ":""}${esc(g.cap)}</small><small>${LI+1} / ${LB.length} · <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(g.file)}" target="_blank" rel="noopener">출처 · 라이선스 (Wikimedia Commons)</a>${g.href?` · <a href="${g.href}" data-lbgo>설명 보기 →</a>`:""}</small>`; };
const lbClose = () => { lb.hidden = true; document.body.style.overflow = ""; lbFrom?.focus(); };
document.addEventListener("click", e => {
  const mb = e.target.closest("[data-more]");
  if (mb) { const hid = $$(".gal.hide", mb.previousElementSibling); hid.slice(0, STEP*2).forEach(x=>x.classList.remove("hide"));
    const left = hid.length - STEP*2; left > 0 ? $(".muted", mb).textContent = `(${left}장 남음)` : mb.remove(); return; }
  const g = e.target.closest(".gal");
  if (g) { lbFrom = g; LB = $$(".gal", g.closest(".gallery")); LI = LB.indexOf(g); lbShow(); lb.hidden = false; document.body.style.overflow = "hidden"; $(".lb-x", lb).focus(); return; }
  if (lb.hidden) return;
  if (e.target.closest(".lb-x") || e.target === lb || e.target.closest("[data-lbgo]")) lbClose();
  else if (e.target.closest(".lb-p")) { LI = (LI - 1 + LB.length) % LB.length; lbShow(); }
  else if (e.target.closest(".lb-n")) { LI = (LI + 1) % LB.length; lbShow(); }
});
document.addEventListener("keydown", e => { if (lb.hidden) return;
  if (e.key === "Escape") lbClose(); else if (e.key === "ArrowLeft") $(".lb-p", lb).click(); else if (e.key === "ArrowRight") $(".lb-n", lb).click(); });
lb.innerHTML = `<button class="lb-x" aria-label="닫기">✕</button><button class="lb-p" aria-label="이전 이미지">${ico("back",24)}</button><img alt=""><div class="lb-cap"></div><button class="lb-n" aria-label="다음 이미지">${ico("chev",24)}</button>`;
// details toggles keep scroll; re-render in place
const rerender = () => { const y=scrollY, open=$$("details.acc[open]").map(x=>x.id); route(); open.forEach(id=>{const el=document.getElementById(id); if(el) el.open=true;}); scrollTo(0,y); };

// ── search
const IDX = [
 ...STYLES.map(s=>({t:s.n, s:s.en+" "+s.de+" "+s.tags.join(" ")+" "+s.keys.join(" "), k:"스타일", h:"#/style/"+s.id})),
 ...DETAILS.map(d=>({t:d.n, s:d.c+" "+d.s+" "+d.p.join(" ")+" "+(d.de||""), k:"디테일", h:"#/details/"+encodeURIComponent(d.c), open:d.id})),
 ...HISTORY.map(h=>({t:h.n, s:h.t+h.k.join(" "), k:"역사", h:"#/history"})),
 ...ICONS.map(i=>({t:i.n, s:i.d+" "+i.t, k:"가구", h:"#/furniture"})),
 ...BRANDS.map(b=>({t:b[0], s:b[1]+" "+b[6]+" "+b[2], k:"브랜드 "+b[2], h:b[5], ext:1})),
 ...GLOSSARY.map(g=>({t:g[0]+" · "+g[1], s:g[2]+" "+g[3], k:"용어", h:"#/glossary"})),
 ...PRINCIPLES.map(p=>({t:p.n, s:p.d, k:"공간", h:"#/space"})),
 ...COLOR_THEORY.map(c=>({t:c.n, s:c.t, k:"색채", h:"#/color"}))
];
const modal=$("#searchModal"), qi=$("#q"), qr=$("#qres"); let sel=0;
const openSearch = () => { modal.hidden=false; qi.value=""; doSearch(); setTimeout(()=>qi.focus(),20); };
const closeSearch = () => { modal.hidden=true; };
const doSearch = () => { const q=qi.value.trim().toLowerCase(); sel=0;
  const res = q ? IDX.map(x=>{const a=x.t.toLowerCase(),b=x.s.toLowerCase();return [a.includes(q)?2:b.includes(q)?1:0,x]}).filter(r=>r[0]).sort((a,b)=>b[0]-a[0]).slice(0,30).map(r=>r[1]) : IDX.filter(x=>x.k==="디테일").slice(0,8);
  qr.innerHTML = res.map((x,i)=>`<a href="${x.h}" ${x.ext?'target="_blank" rel="noopener"':""} ${x.open?`data-open="${x.open}"`:""} class="${i===0?"sel":""}"><span>${esc(x.t)}</span><small>${esc(x.k)}</small></a>`).join("") || `<div class="pad muted">결과 없음</div>`; };
qi.addEventListener("input", doSearch);
qr.addEventListener("click", e=>{ const a=e.target.closest("a"); if(!a) return; closeSearch(); if(a.getAttribute("href")===location.hash) setTimeout(route); });
modal.addEventListener("click", e=>{ if(e.target===modal) closeSearch(); });
document.addEventListener("keydown", e => {
  if ((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==="k") { e.preventDefault(); openSearch(); }
  if (modal.hidden) return;
  const as=$$("#qres a");
  if (e.key==="Escape") closeSearch();
  else if (e.key==="ArrowDown"||e.key==="ArrowUp") { e.preventDefault(); sel=(sel+(e.key==="ArrowDown"?1:-1)+as.length)%as.length; as.forEach((a,i)=>a.classList.toggle("sel",i===sel)); as[sel]?.scrollIntoView({block:"nearest"}); }
  else if (e.key==="Enter" && as[sel]) { as[sel].click(); }
});

route();
})();
