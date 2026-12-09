/* Atelier — 제품: 카테고리 → 제품 → 브랜드 */
"use strict";
const CC = [["all", "전체 국가"], ["KR", "한국"], ["DE", "독일"], ["AT", "오스트리아"]];
const inCountry = (p, c) => c === "all" || brandAvail(p.b).includes(c);
const catCover = id => PRODUCTS_.find(p => p.c === id && p.img && /^[0-9a-f]\//.test(p.img)) || PRODUCTS_.find(p => p.c === id && p.img);

// curated collections (2×2 thumbnail panels, like a gallery's "pieces we think you'll love")
const COLS = [
  ["dk", "덴마크 모던의 명작", "Danish Modern", "베그너·야콥센·묄가드. 나무와 곡선, 오래 쓰는 기본형.", p => p.o === "DK"],
  ["wien", "빈의 공예, 오늘의 빈", "Wiener Moderne", "로브마이어의 유리, 비트만의 소파, 토넷의 곡목.", p => p.o === "AT"],
  ["light", "빛을 설계하는 조명", "Light", "펜던트 하나로 방의 무게중심이 바뀌어요.", p => catById[p.c]?.g === "조명" && (p.pr || 0) >= 3],
  ["mcm", "1950년대, 미드센추리", "Mid-century", "전후 10여 년에 나온 의자·조명이 지금도 기준이에요.", p => p.y >= 1945 && p.y <= 1965],
  ["it", "이탈리아의 형태", "Italian Design", "카스틸리오니부터 벨리니까지, 조각 같은 가구.", p => p.o === "IT"],
  ["bath", "욕실과 주방, 하이엔드로", "Bath & Kitchen", "수전·세면대·주방 시스템. 매일 손에 닿는 물건.", p => ["욕실", "주방"].includes(catById[p.c]?.g)],
];
const colItems = c => PRODUCTS_.filter(c[4]);
const colsRow = () => `<section class="section">${sh("컬렉션")}<div class="cols">${COLS.map(c => {
  const xs = colItems(c), th = xs.filter(p => p.img).sort((a, b) => (b.is === "o") - (a.is === "o")).slice(0, 4); if (xs.length < 4) return "";
  return `<a class="colp" href="#/col/${c[0]}"><span class="eyebrow">${esc(c[2])}</span><h3>${esc(c[1])}</h3><div class="q">${th.map(p => `<span>${fr(prodImg(p), p.n, { cls: "contain" })}</span>`).join("")}</div><span class="go">${xs.length}개 보기 ${ico("arrow", 14)}</span></a>`;
}).join("")}</div></section>`;
P.col = id => {
  const c = COLS.find(x => x[0] === id); if (!c) return P.shop();
  const xs = colItems(c);
  return `<nav class="crumb" aria-label="위치"><a href="#/shop">제품</a>${ico("chev", 14)}<b>컬렉션</b></nav>` + head(esc(c[2]), esc(c[1]), esc(c[3])) +
    `<div class="pgrid">${xs.map(pcard).join("")}</div>` +
    `<section class="section">${sh("다른 컬렉션")}<div class="chips">${COLS.filter(x => x !== c).map(x => `<a class="chip" href="#/col/${x[0]}">${esc(x[1])}</a>`).join("")}</div></section>`;
};
// editorial hero: one piece a day, large image + serif headline
function shopHero() {
  const pool = PRODUCTS_.filter(p => p.img && (p.pr || 0) >= 3 && p.t && ["lounge", "chair", "pendant", "lamp", "table"].includes(p.c)); if (!pool.length) return "";
  const p = pick(pool), cat = catById[p.c] || {};
  return `<a class="shero fade" href="#/p/${p.id}"><div class="shero-img">${fr(prodImg(p), p.n, { cls: "contain", eager: true, w: 960 })}</div>
    <div class="shero-txt"><span class="eyebrow">오늘의 오브제 · ${esc(cat.n || "")}</span><h2>${esc(p.n)}</h2><div class="latin">${esc([p.d, p.y].filter(Boolean).join(", "))}</div>
    <p>${esc(p.t)}</p><span class="btn">${esc(p.b)} 자세히 보기 ${ico("arrow", 16)}</span></div></a>`;
}
P.shop = (a, c = "all") => {
  if (a && catById[a]) return shopCat(a, c);
  const g = a && PGROUPS.includes(a) ? a : "all";
  if (!PRODUCTS_.length) return head("Objects", "제품", "") + empty("shop", "제품 데이터를 준비하고 있어요", "");
  const brands = Object.entries(PRODUCTS_.reduce((o, p) => (o[p.b] = (o[p.b] || 0) + 1, o), {})).sort((x, y) => y[1] - x[1]);
  return head("Objects & Finishes", "제품", `디자이너 브랜드와 하이엔드 메이커의 대표작만 골랐어요. 가구·조명·오브제부터 몰딩·타일·벽지·바닥재, 수전·세면대·변기, 주방, 도어 핸들과 스위치까지 ${PRODUCTS_.length}개 제품, ${brands.length}개 브랜드를 한국·독일·오스트리아 구매처와 함께 정리했어요.`) +
    (g === "all" ? shopHero() + colsRow() : "") +
    `<a class="search-box" href="#/search" style="display:block"><span class="sr">제품 검색</span>${ico("search", 20)}<input type="search" placeholder="제품, 브랜드, 디자이너 검색 (예: 수전, Vola, Wegner)" tabindex="-1" readonly style="pointer-events:none"></a>` +
    chips([["all", "전체"], ...PGROUPS.map(x => [x, x, PRODUCTS_.filter(p => catById[p.c]?.g === x).length])], g, v => v === "all" ? "#/shop" : `#/shop/${enc(v)}`, "rail") +
    PGROUPS.filter(x => g === "all" || x === g).map(x => {
      const cats = PCATS_.filter(c => c.g === x);
      return `<section class="pgroup fade"><h2>${esc(x)} <small>${cats.map(c => c.n).join(" · ")}</small></h2><div class="pcat-grid">${cats.map(c => {
        const cp = catCover(c.id), n = PRODUCTS_.filter(p => p.c === c.id).length;
        return `<a class="pcat" href="#/shop/${c.id}">${fr(cp && prodImg(cp), c.n, { cls: "contain", empty: typo(c.en || c.n, x) })}<b>${esc(c.n)}</b><small>${n}개 제품</small></a>`;
      }).join("")}</div>
      ${(() => { const ps = shuffle(PRODUCTS_.filter(p => catById[p.c]?.g === x), DAY).slice(0, 12); return ps.length ? `<div class="eyebrow" style="margin:26px 0 12px">${esc(x)} · 오늘의 제품</div><div class="hscroll">${ps.map(pcard).join("")}</div>` : ""; })()}</section>`;
    }).join("") +
    `<section class="section">${sh("브랜드", "#/brands", `브랜드 디렉토리 ${BRANDS.length}곳`)}<div class="chips">${brands.map(([b, n]) => `<a class="chip" href="#/brand/${enc(b)}">${esc(b)} <span class="n">${n}</span></a>`).join("")}</div></section>`;
};

function shopCat(id, c) {
  const cat = catById[id];
  const all = PRODUCTS_.filter(p => p.c === id), arr = all.filter(p => inCountry(p, c));
  const sibs = PCATS_.filter(x => x.g === cat.g);
  return `<nav class="crumb" aria-label="위치"><a href="#/shop">제품</a>${ico("chev", 14)}<a href="#/shop/${enc(cat.g)}">${esc(cat.g)}</a>${ico("chev", 14)}<b>${esc(cat.n)}</b></nav>` +
    head(esc(cat.en || cat.g), esc(cat.n), `${all.length}개 제품. 국가를 고르면 그 나라에서 살 수 있는 브랜드만 보여요.`) +
    chips(sibs.map(x => [x.id, x.n, PRODUCTS_.filter(p => p.c === x.id).length]), id, v => `#/shop/${v}`, "rail") +
    chips(CC.map(([v, n]) => [v, n, all.filter(p => inCountry(p, v)).length]), c, v => `#/shop/${id}/${v}`) +
    (arr.length ? `<div class="pgrid">${arr.map(pcard).join("")}</div>` : empty("shop", "이 국가에서 확인된 제품이 없어요", "다른 국가를 골라보세요."));
}

// where to buy: the product's own shop page per country, else the brand's Korean shop page
const shopName = u => { try { const h = new URL(u).hostname.replace(/^www\./, ""); return { "connox.de": "Connox", "connox.at": "Connox", "hpix.co.kr": "에이치픽스", "innometsa.com": "이노메싸" }[h] || h; } catch { return ""; } };
function buyBlock(p) {
  const b = p.buy || {}, bi = brandInfo(p.b) || {};
  const rows = [["KR", b.kr || bi.ku?.[0], bi.kr], ["DE", b.de, bi.de], ["AT", b.at, bi.at]].filter(r => r[1] || r[2]);
  if (!rows.length) return "";
  return `<div class="buy"><h3>어디서 사나</h3>${rows.map(([c, u, note]) => u
    ? `<a class="buy-row" href="${esc(u)}" target="_blank" rel="noopener"><span class="flag ${c}">${c}</span><b>${esc(shopName(u))}</b><span class="muted">${b[c.toLowerCase()] ? "제품 페이지" : "브랜드 판매 페이지"}</span>${ico("out", 15)}</a>`
    : `<div class="buy-row"><span class="flag ${c}">${c}</span><span class="muted">${esc(note)}</span></div>`).join("")}</div>`;
}
// "이 제품을 쓴 인테리어": rooms in our references that hold it, real photos of it in interiors, then homes in the same style
function inUse(p) {
  const sight = prodSightings(p), ins = (window.INSITU || {})[p.id] || [];
  const seen = new Set(sight.map(x => x.j.id));
  const same = PROJECTS_.filter(j => !seen.has(j.id) && (j.st || []).some(s => (p.s || []).includes(s))).slice(0, 4);
  if (!sight.length && !ins.length && !same.length) return "";
  const room = ({ j, r, it }) => { const pic = r?.img?.[0]?.[0] || projCover(j);
    return `<a class="scard" href="#/project/${j.id}">${fr(pic, j.n)}<span class="in">${kicker("ref", r ? r.n : j.type)}<b>${esc(j.n)}</b><small>${esc([j.d, String(j.y || "").slice(0, 4)].filter(Boolean).join(" · "))}</small>${it?.note ? `<span class="small">${esc(it.note)}</span>` : ""}</span></a>`; };
  return `<section class="section">${sh("이 제품을 쓴 인테리어", "#/ref", "레퍼런스", DOM.ref[1])}
    ${sight.length ? `<div class="sgrid">${sight.map(room).join("")}</div>` : ""}
    ${ins.length ? `<h3 class="room-sub" style="margin-top:${sight.length ? 30 : 0}px">실제 공간 속 모습</h3>${gallery(ins.map(([pth, c, d]) => [pth, c || p.n, d || ""]), "", 9)}` : ""}
    ${same.length ? `<h3 class="room-sub" style="margin-top:30px">같은 스타일의 집</h3><div class="jgrid">${same.map(jcard).join("")}</div>` : ""}
  </section>`;
}
P.p = id => {
  const p = prodById[id]; if (!p) return P.shop();
  const imgHost = u => { try { return new URL(u).hostname.replace(/^(www|cdn|media\d?|assets|dam)\./, ""); } catch { return p.b; } };
  const cat = catById[p.c] || {}, bi = brandInfo(p.b), br = brandRow(p.b), av = brandAvail(p.b);
  const des = p.d ? desOfText(p.d) : [];
  const commons = p.img && cpath(p.img);
  const sameD = des.length ? prodsOfDes(des[0]).filter(x => x.id !== p.id) : PRODUCTS_.filter(x => x.d && x.d === p.d && x.id !== p.id);
  const sameC = PRODUCTS_.filter(x => x.c === p.c && x.id !== p.id && !sameD.includes(x)).slice(0, 8);
  S.last = { h: location.hash, t: p.ko || p.n }; save();
  const big = p.img ? `<button class="fr contain" style="aspect-ratio:1;border-radius:var(--r-lg);width:100%;cursor:zoom-in" data-full="${esc(src(p.img, 960))}" data-file="${esc(commons ? fileOf(p.img) : "")}" data-desc="${esc(p.n + " — " + p.b)}" data-cap="${esc(cat.n || "")}" aria-label="이미지 크게 보기"><img class="ld" src="${esc(commons ? src(p.img, 960) : p.img)}" alt="${esc(p.n)}" referrerpolicy="no-referrer" onload="imgOk(this)" onerror="imgRetry(this)"></button>` : `<span class="fr ok" style="aspect-ratio:1;border-radius:var(--r-lg)">${typo(p.n, p.b)}</span>`;
  return `<nav class="crumb" aria-label="위치"><a href="#/shop">제품</a>${ico("chev", 14)}<a href="#/shop/${enc(cat.g || "")}">${esc(cat.g || "")}</a>${ico("chev", 14)}<a href="#/shop/${p.c}">${esc(cat.n || "")}</a></nav>
  <section class="pdetail fade"><div data-lbset>${big}<p class="muted small" style="margin-top:10px">${p.img ? (commons ? `이미지: <a class="ext" href="https://commons.wikimedia.org/wiki/File:${enc(fileOf(p.img))}" target="_blank" rel="noopener">Wikimedia Commons</a>` : `이미지: <a class="ext" href="${esc(p.u || p.img)}" target="_blank" rel="noopener">${esc(imgHost(p.img))}</a>`) : "공개 라이선스 이미지가 없어 이름 카드로 대신했어요."}</p></div>
  <div><a class="brand-n eyebrow" href="#/brand/${enc(p.b)}">${esc(p.b)}</a>
    <h1>${esc(p.n)}</h1>${p.ko && p.ko !== p.n ? `<div class="sub">${esc(p.ko)}</div>` : ""}
    ${p.t ? `<p class="desc">${esc(p.t)}</p>` : ""}
    <div class="row">${p.u ? `<a class="btn" href="${esc(p.u)}" target="_blank" rel="noopener">${p.uh ? "브랜드 사이트" : "공식 제품 페이지"} ${ico("out", 16)}</a>` : ""}${bmWide("p:" + p.id)}<button class="btn line" data-mbadd="p:${p.id}">${ico("board", 16)} 무드보드에 담기</button></div>
    ${buyBlock(p)}
    <dl class="spec">
      ${p.d ? `<dt>디자이너</dt><dd>${des.length ? des.map(d => `<a class="ext" href="#/designer/${d.id}">${esc(p.d)}</a>`)[0] : esc(p.d)}</dd>` : ""}
      ${p.y ? `<dt>디자인 연도</dt><dd>${p.y}</dd>` : ""}
      <dt>브랜드</dt><dd><a class="ext" href="#/brand/${enc(p.b)}">${esc(p.b)}</a>${bi?.o || br?.[3] ? ` <span class="muted">· ${esc(bi?.o || br[3])}</span>` : ""}</dd>
      ${p.m ? `<dt>소재</dt><dd>${esc(p.m)}</dd>` : ""}
      ${p.o ? `<dt>원산지</dt><dd>${esc(p.o)}</dd>` : ""}
      ${p.pr ? `<dt>가격대</dt><dd>${tier(p.pr)}</dd>` : ""}
      ${av ? `<dt>구매 가능</dt><dd>${flags(av)}</dd>` : ""}
      <dt>분류</dt><dd>${esc(cat.g || "")} · ${esc(cat.n || "")}</dd>
    </dl>
    ${(p.s || []).length ? `<div>${p.s.map(styleById).filter(Boolean).map(s => `<a class="tag" href="#/style/${s.id}">${esc(s.n)}</a>`).join("")}</div>` : ""}
  </div></section>
  ${bi || br ? `<section class="section">${sh("브랜드", `#/brand/${enc(p.b)}`, "브랜드 페이지")}<div class="bcard"><span class="eyebrow">${esc([bi?.o || br?.[3], bi?.f && `since ${bi.f}`].filter(Boolean).join(" · "))}</span><h3>${esc(p.b)}</h3><p>${esc(bi?.t || br?.[6] || "")}</p>
    ${bi?.kr ? `<p class="small"><span class="flag KR">KR</span> ${esc(bi.kr)}</p>` : ""}${bi?.de ? `<p class="small"><span class="flag DE">DE</span><span class="flag AT">AT</span> ${esc(bi.de)}</p>` : ""}</div></section>` : ""}
  ${inUse(p)}
  ${sameD.length ? `<section class="section">${sh(`${esc(des[0]?.n || p.d)}의 다른 제품`, des[0] ? `#/designer/${des[0].id}` : "", "디자이너 보기")}<div class="hscroll">${sameD.map(pcard).join("")}</div></section>` : ""}
  ${sameC.length ? `<section class="section">${sh(`같은 분류 · ${esc(cat.n || "")}`, `#/shop/${p.c}`)}<div class="hscroll">${sameC.map(pcard).join("")}</div></section>` : ""}`;
};

P.brand = name => {
  const bi = brandInfo(name), br = brandRow(name), arr = prodsOfBrand(name || "");
  if (!bi && !br && !arr.length) return P.brands();
  const n = bi?.n || br?.[0] || name, url = bi?.u || br?.[5];
  return `<nav class="crumb" aria-label="위치"><a href="#/shop">제품</a>${ico("chev", 14)}<a href="#/brands">브랜드</a>${ico("chev", 14)}<b>${esc(n)}</b></nav>` +
    head(esc([bi?.o || br?.[3], bi?.f && `since ${bi.f}`, bi?.c || br?.[1]].filter(Boolean).join(" · ")), `<span class="latin" style="font-size:1.15em">${esc(n)}</span>`, esc(bi?.t || br?.[6] || "")) +
    `<div class="grid" style="--min:260px"><div class="bcard">
      <dl class="spec" style="margin:0">${brandAvail(n) ? `<dt>구매 가능</dt><dd>${flags(brandAvail(n))}</dd>` : ""}${br?.[4] ? `<dt>가격대</dt><dd>${tier(br[4])}</dd>` : ""}${bi?.kr ? `<dt>한국</dt><dd>${esc(bi.kr)}</dd>` : ""}${bi?.de ? `<dt>독일·오스트리아</dt><dd>${esc(bi.de)}</dd>` : ""}</dl>
      <div class="row" style="margin-top:12px">${url ? `<a class="btn sm" href="${esc(url)}" target="_blank" rel="noopener">공식 사이트 ${ico("out", 15)}</a>` : ""}</div></div>
      ${br && bi && br[6] !== bi.t ? `<div class="card pad"><span class="eyebrow">메모</span><p style="margin:8px 0 0">${esc(br[6])}</p></div>` : ""}</div>` +
    (arr.length ? `<section class="section">${sh(`제품 ${arr.length}`, "")}<div class="pgrid">${arr.map(pcard).join("")}</div></section>` : "");
};
