/* Atelier — 디자이너 + 건축·미술 양식 */
"use strict";

// ── 디자이너
P.designers = (f = "전체") => {
  const mvs = [...new Set(DES_.map(d => d.mv).filter(Boolean))];
  const arr = DES_.filter(d => f === "전체" || d.mv === f);
  const known = new Set(DES_.flatMap(d => surnames(d.en)));
  const more = DESIGNERS.filter(r => !surnames(r[0]).some(k => known.has(k)));
  return head("Designers", "디자이너", `작품 사진과 영상으로 만나는 디자이너 ${DES_.length}인. 가구·조명·인테리어·건축을 오가며, 이 앱의 제품과 레퍼런스 집과도 연결돼 있어요.`) +
    (DES_.length ? chips([["전체", "전체", DES_.length], ...mvs.map(m => [m, m, DES_.filter(d => d.mv === m).length])], f, v => `#/designers/${enc(v)}`, "rail") + `<div class="dgrid">${arr.map(dcard).join("")}</div>` : "") +
    (more.length ? `<section class="section">${sh(`더 많은 디자이너 <small>${more.length}</small>`, "")}<div class="plain-list">${more.map(r => `<div><b>${esc(r[0])}</b> <span class="muted small">${esc(r[1])} · ${esc(r[2])} · ${esc(r[3])}</span><br><span class="small">${esc(r[4])}</span><br><span class="muted small">${esc(r[5])}</span></div>`).join("")}</div></section>` : "");
};

P.designer = id => {
  const d = desById(id); if (!d) return P.designers();
  const works = d.works || [], vids = VIDS.filter(v => v.des === d.id), prods = prodsOfDes(d), projs = projsOfDes(d);
  const legacy = DESIGNERS.find(r => surnames(r[0]).some(k => surnames(d.en).includes(k)));
  S.last = { h: location.hash, t: d.n }; save();
  const secs = [
    (d.key || []).length && ["디자인 언어", list(d.key.map(esc))],
    works.length && ["작품", gallery(works.map(([p, c]) => [p, d.n, c]), "", 18)],
    vids.length && ["영상", `<div class="vgrid">${vids.map(vcard).join("")}</div>`],
    prods.length && ["살 수 있는 제품", `<div class="pgrid">${prods.map(pcard).join("")}</div>`],
    projs.length && ["도면으로 보는 집", `<div class="jgrid">${projs.map(jcard).join("")}</div>`],
    (d.links || []).length && ["더 알아보기", list(d.links.map(([n, u]) => `<a class="ext" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`))],
  ].filter(Boolean);
  return `<nav class="crumb" aria-label="위치"><a href="#/library">라이브러리</a>${ico("chev", 14)}<a href="#/designers">디자이너</a>${ico("chev", 14)}<b>${esc(d.n)}</b></nav>
  <section class="dband fade" style="margin-top:6px">
    <div class="works" data-lbset>${works.slice(0, 3).map((w, k) => frBtn(w[0], w[1], d.n, { w: k ? 500 : 960, eager: true })).join("")}</div>
    <div><span class="eyebrow">${esc([d.y, d.o].filter(Boolean).join(" · "))}</span>
      <h1 style="font-family:var(--serif);font-size:calc(clamp(32px,4.5vw,48px)*var(--fs));letter-spacing:-.05em;line-height:1.1;margin:12px 0 4px">${esc(d.n)}</h1>
      <div class="latin" style="font-size:22px;color:var(--muted)">${esc(d.en)}</div>
      <div style="margin-top:14px">${[d.role, d.mv].filter(Boolean).map(x => `<span class="tag">${esc(x)}</span>`).join("")}${(d.st || []).map(styleById).filter(Boolean).map(s => `<a class="tag n" href="#/style/${s.id}">${esc(s.n)}</a>`).join("")}</div>
      <div class="row" style="margin-top:8px">${bmWide("d:" + d.id)}<span class="muted small">작품 ${works.length} · 영상 ${vids.length} · 제품 ${prods.length}</span></div></div>
  </section>
  <div class="art-layout"><article class="prose"><p class="lead">${esc(d.t)}</p>
    ${secs.map((x, k) => `<section class="sec" id="ch-${k}"><h2><span class="num">${String(k + 1).padStart(2, "0")}</span>${x[0]}</h2>${x[1]}</section>`).join("")}</article>
  <aside class="side-col"><div class="card pad toc"><h3>목차</h3>${secs.map((x, k) => `<a href="#ch-${k}" data-toc="${k}">${x[0]}</a>`).join("")}</div>
    ${legacy ? `<div class="card pad"><h3>대표작</h3><p class="small" style="margin:0">${esc(legacy[4])}</p><p class="muted small" style="margin:8px 0 0">${esc(legacy[5])}</p></div>` : ""}
  </aside></div>`;
};

// ── 건축 양식 · 미술 사조 (Bauwerk · Galerie 데이터)
const XL = { a: ["Architecture", "건축 양식", "arch"], g: ["Art Movements", "미술 사조", "art"] };
const moveList = k => {
  const X = XM_[k];
  return head(XL[k][0], XL[k][1], esc(X.lead || "")) + X.groups.map(g => {
    const arr = MOVES.filter(m => m.k === k && m.g === g);
    return arr.length ? `<section class="section">${sh(`${esc(g)} <small>${arr.length}</small>`, "")}<div class="feed-grid" style="margin-top:0">${arr.map(m => fcard(m)).join("")}</div></section>` : "";
  }).join("");
};
P.arch = () => moveList("a");
P.art = () => moveList("g");

P.m = (k, id) => {
  const X = XM_[k]; if (!X) return P[""]();
  const D = X.items, i = D.findIndex(m => m.id === id), m = D[i]; if (!m) return moveList(k);
  const prev = D[i - 1], next = D[i + 1], same = D.filter(x => x.g === m.g && x !== m);
  const R = window.XR?.[k] ? refsOf(XR[k], m.id) : null;
  const linked = m.link && styleById(m.link), projs = k === "a" ? PROJECTS_.filter(j => j.ar === m.id) : [];
  S.last = { h: location.hash, t: m.n }; save();
  const maps = q => mapUrl(q);
  const secs = [
    ["레퍼런스", R ? (R.length ? `<p class="muted small" style="margin:0 0 12px">이미지를 누르면 크게 보고 출처를 확인할 수 있어요.</p>${gallery(R)}` : `<p class="muted">레퍼런스 이미지가 없어요.</p>`) : `<div class="gallery">${Array.from({ length: 6 }, () => `<span class="fr" style="display:block;aspect-ratio:4/3;margin-bottom:12px"></span>`).join("")}</div>`],
    ["역사적 배경", `<p style="margin:0">${m.bg}</p>`],
    ["알아보는 법", list(m.keys)],
    ["대표작", `<div class="tbl" style="max-height:none"><table><thead><tr><th>작품</th><th>${esc(X.who)}</th><th>연도</th><th>위치 · 소장</th></tr></thead><tbody>${m.works.map(w => `<tr><td><b>${w[0]}</b></td><td>${w[1]}</td><td class="muted">${w[2]}</td><td><a class="ext" href="${maps(w[0] + " " + w[3])}" target="_blank" rel="noopener">${w[3]}</a></td></tr>`).join("")}</tbody></table></div>`],
    ["주요 " + X.who, list(m.ppl)],
    projs.length && ["도면으로 보는 집", `<div class="jgrid">${projs.map(jcard).join("")}</div>`],
    ["직접 보러 가기", list(m.see.map(x => `<a class="ext" href="${maps(x)}" target="_blank" rel="noopener">${x}</a>`)) + `<p class="muted small">개관 시간·휴관 여부는 방문 전 확인하세요.</p>`],
  ].filter(Boolean);
  const c = COVER(k, m.id, X.img[m.id]);
  return `<nav class="crumb" aria-label="위치"><a href="#/${XL[k][2]}">${XL[k][1]}</a>${ico("chev", 14)}<span>${esc(m.g)}</span>${ico("chev", 14)}<b>${esc(m.n)}</b></nav>
  <section class="detail-hero fade">${c ? `<img src="${esc(src(c, 960))}" alt="${esc(m.n)}" onerror="imgRetry(this)">` : `<div class="gen" style="background:${DOM[k][1]}"></div>`}
    <div class="in">${kicker(k, m.g)}<h1>${esc(m.n)}</h1><div class="latin">${esc(m.en)} / ${esc(m.de)}</div><div class="eyebrow" style="margin-top:10px">${esc(m.era)}</div></div></section>
  <div class="art-layout"><article class="prose"><p class="lead">${m.sum}</p><div class="row">${bmWide(k + ":" + m.id)}</div>
    ${secs.map((x, n) => `<section class="sec" id="ch-${n}"><h2><span class="num">${String(n + 1).padStart(2, "0")}</span>${x[0]}</h2>${x[1]}</section>`).join("")}</article>
  <aside class="side-col"><div class="card pad toc"><h3>목차</h3>${secs.map((x, n) => `<a href="#ch-${n}" data-toc="${n}">${x[0]}</a>`).join("")}</div>
    ${linked ? `<div class="card pad"><h3>이어지는 인테리어 스타일</h3><a class="rel" href="#/style/${linked.id}">${esc(linked.n)}<span class="muted small" style="margin-left:auto">${esc(linked.era)}</span></a></div>` : ""}
    ${same.length ? `<div class="card pad"><h3>같은 시대 · ${esc(m.g)}</h3>${same.map(x => `<a class="rel" href="#/m/${k}/${x.id}">${esc(x.n)}<span class="muted small" style="margin-left:auto">${esc(x.era)}</span></a>`).join("")}</div>` : ""}
  </aside></div>
  <nav class="pager" aria-label="이전·다음">${prev ? `<a href="#/m/${k}/${prev.id}">${ico("back", 18)}<span><small>이전 · ${esc(prev.era)}</small>${esc(prev.n)}</span></a>` : "<span></span>"}${next ? `<a href="#/m/${k}/${next.id}" style="text-align:right;justify-content:flex-end"><span><small>다음 · ${esc(next.era)}</small>${esc(next.n)}</span>${ico("chev", 18)}</a>` : ""}</nav>`;
};
AFTER.m = k => { if (XM_[k] && !window.XR?.[k]) loadScript(`js/x-refs-${k}.js`).then(rerender).catch(() => {}); };
