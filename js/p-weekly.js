/* Atelier — 이번 주 업데이트: 트렌드 · 새 레퍼런스 · 새 참고 무드보드 · 새 자재와 사이트 (js/data-weekly.js) */
"use strict";
const wkDate = d => { const [y, m, n] = d.split("-"); return `${y}년 ${+m}월 ${+n}일`; };
const wkBoard = id => { const b = REFB().find(x => x.p === id), j = projById(id); return b && j ? `<a class="wk-board" href="#/mood/ref/${enc(b.g)}/${id}"><div class="mb-prev">${boardHTML({ n: j.n, items: refItems(b), bg: "#F7F5F0" })}</div><b>${esc(j.n)}</b><small>${esc(b.g)}</small></a>` : ""; };
P.weekly = d => {
  const all = window.WEEKLY || [], w = all.find(x => x.d === d) || all[0]; if (!w) return head("Weekly", "이번 주 업데이트", "") + empty("history", "첫 소식을 준비하고 있어요", "");
  const rows = (SITES || []).flatMap(g => g[2]).filter(s => w.sites.includes(s[0])).map(s => [s[0], s[1], s[2]])
    .concat(BRANDS.filter(b => w.brands.includes(b[0])).map(b => [b[0], b[5], b[6]]));
  const refs = w.ref.map(projById).filter(Boolean);
  return head(`Weekly · ${wkDate(w.d)}`, esc(w.t), esc(w.s)) +
    (all.length > 1 ? chips(all.map(x => [x.d, wkDate(x.d).slice(6)]), w.d, v => `#/weekly/${v}`, "rail") : "") +
    `<section class="section">${sh("트렌드와 주목할 소식", "")}<div class="wk-trends">${w.trends.map(t => `<article class="card pad"><span class="eyebrow">${esc(t.k)}</span><h3>${esc(t.t)}</h3><p>${esc(t.d)}</p>${t.use ? `<p class="wk-use"><b>써먹기</b> ${esc(t.use)}</p>` : ""}
      <p class="muted small">출처 ${t.src.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(" · ")}</p></article>`).join("")}</div></section>` +
    (refs.length ? `<section class="section">${sh(`새 레퍼런스 <small>${refs.length}</small>`, "#/ref", "레퍼런스 전체")}<div class="jgrid">${refs.map(jcard).join("")}</div></section>` : "") +
    (w.boards.length ? `<section class="section">${sh(`새 참고 무드보드 <small>${w.boards.length}</small>`, "#/mood", "무드보드 전체")}<div class="wk-boards">${w.boards.map(wkBoard).join("")}</div></section>` : "") +
    (rows.length ? `<section class="section">${sh(`새 자재 · 사이트 <small>${rows.length}</small>`, "#/brands", "브랜드 디렉토리")}<div class="grid" style="--min:260px">${rows.map(([n, u, t]) => `<a class="card pad hover" href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(n)}</b> ${ico("out", 13)}<p class="muted small" style="margin:6px 0 0">${esc(t)}</p></a>`).join("")}</div></section>` : "") +
    `<p class="muted small" style="margin-top:32px">매주 한 번 새 소식을 더해요. 트렌드는 출처 기사를 요약한 것이고, ‘써먹기’는 Atelier의 제안이에요.</p>`;
};
// one-line link to the newest issue, shown on the feed, 레퍼런스 and 무드보드
const weeklyBar = () => { const w = (window.WEEKLY || [])[0]; return w ? `<a class="wk-bar" href="#/weekly"><span class="eyebrow">이번 주 업데이트 · ${wkDate(w.d).slice(6)}</span><b>${esc(w.t)}</b><span class="muted small">트렌드 ${w.trends.length} · 레퍼런스 ${w.ref.length} · 무드보드 ${w.boards.length} · 자재와 사이트 ${w.sites.length + w.brands.length}</span>${ico("arrow", 16)}</a>` : ""; };
