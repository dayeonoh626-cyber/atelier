/* Atelier — 피드 (home) + 영상 */
"use strict";
const DOW = ["일", "월", "화", "수", "목", "금", "토"];
const FEED_F = [["all", "전체"], ["int", "인테리어", null, DOM.int[1]], ["a", "건축", null, DOM.a[1]], ["g", "미술", null, DOM.g[1]]];

const fcard = (m, cls = "") => `<a class="fcard ${cls}" href="${m.href}">${fr(m.cover, m.n)}
  <div><div class="meta">${kicker(m.k, m.g)}</div>
  <h3>${esc(m.n)}</h3><div class="meta"><span class="latin">${esc(m.en)}</span><span>${esc(m.era)}</span></div>${cls.includes("row") ? "" : `<p>${esc(m.sum)}</p>`}</div></a>`;

// product card with a quick-save button on the image (a sibling of the link, so it stays a real button)
const pcard = p => { const k = "p:" + p.id, on = isBm(k); return `<div class="pcard-w"><a class="pcard" href="#/p/${p.id}">${fr(prodImg(p), p.n, { cls: p.img ? "contain" : "", empty: typo(p.n, p.b) })}
  <span class="brand-n">${esc(p.b)}</span><b>${esc(p.ko || p.n)}</b><small>${esc([p.d, p.y].filter(Boolean).join(", "))}</small></a>
  <button class="pbm${on ? " on" : ""}" data-bm="${k}" aria-pressed="${on}" aria-label="${esc(p.ko || p.n)} 저장">${ico("bookmark", 17)}</button></div>`; };

const jcard = j => `<a class="jcard" href="#/project/${j.id}"><div class="pair">${j.plan?.[0] || !j.img?.[1] ? fr(j.plan?.[0]?.[0], "평면도", { cls: "plan" }) : fr(j.img[1][0], j.n)}${fr(j.img?.[0]?.[0], j.n)}</div>
  <div class="meta">${kicker("ref", j.type)}<span>${esc(j.loc)}</span></div>
  <h3>${esc(j.n)}</h3><div class="meta"><span class="latin">${esc(j.en)}</span><span>${esc(j.d)}</span><span>${esc(j.y)}</span>${j.area ? `<span class="area">${j.area}㎡ · ${pyeong(j.area)}평</span>` : ""}</div>${(j.tags || []).length ? `<div class="kw-line">${j.tags.slice(0, 4).map(k => `<span>#${esc(k)}</span>`).join("")}</div>` : ""}</a>`;

const vcard = v => `<button class="vcard" data-video="${esc(v.id)}">${fr(vthumb(v), v.t, { inner: `<span class="play">${ico("play", 18)}</span>` })}
  <b>${esc(v.t)}</b>${v.ko ? `<span class="ko">${esc(v.ko)}</span>` : ""}<small>${esc(v.ch || "")}${v.ts ? ` · ${ago(v.ts)}` : ""}</small></button>`;

const dcard = d => `<a class="dcard2" href="#/designer/${d.id}"><div class="tri">${[0, 1, 2].map(i => fr(d.works?.[i]?.[0], d.works?.[i]?.[1] || d.n)).join("")}</div>
  <div class="meta"><span>${esc(d.role || "")}</span><span>${esc(d.o || "")}</span></div><h3>${esc(d.n)}</h3><span class="latin">${esc(d.en)}</span></a>`;

function ago(ts) {
  const d = (Date.now() / 1000 - ts) / 86400;
  return d < 1 ? "오늘" : d < 2 ? "어제" : d < 30 ? `${Math.floor(d)}일 전` : d < 365 ? `${Math.floor(d / 30)}개월 전` : `${Math.floor(d / 365)}년 전`;
}

P[""] = (f = "all") => {
  if (!FEED_F.some(x => x[0] === f)) f = "all";
  const now = new Date();
  const pool = shuffle(MOVES.filter(m => m.cover && (f === "all" || m.k === f)), DAY + f.length);
  const [lead, ...rest] = pool;
  const side = rest.splice(0, 3);
  const all = f === "all";
  const des = shuffle(DES_.filter(d => (d.works || []).length >= 3), DAY)[0];
  const prods = shuffle(PRODUCTS_.filter(p => p.img), DAY).slice(0, 10);
  const projs = shuffle(PROJECTS_.filter(j => j.plan?.length && j.img?.length), DAY).slice(0, 2);
  const vids = shuffle([...VIDS, ...VFEED.slice(0, 20)], DAY).slice(0, 4);
  const dt = pick(DETAILS, 3);
  const grid = a => a.length ? `<div class="feed-grid">${a.map((m, i) => fcard(m)).join("")}</div>` : "";
  const chunk = n => rest.splice(0, n);
  let html = `
  <section class="masthead fade">
    <div><div class="eyebrow date">${now.getMonth() + 1}월 ${now.getDate()}일 ${DOW[now.getDay()]}요일 · 오늘의 피드</div>
      <h1>보는 눈을 기르는 <span class="latin">Atelier</span></h1>
      <p>인테리어 스타일, 건축 양식, 미술 사조를 매일 새로 섞어 보여드려요. 제품과 도면, 디자이너의 작업까지 한 흐름으로 읽어보세요.</p></div>
    <div class="stats" aria-label="수록 현황">${[[COUNT.moves, "양식", "#/library"], [COUNT.products, "제품", "#/shop"], [COUNT.projects, "도면", "#/ref"], [COUNT.designers, "디자이너", "#/designers"]].filter(x => x[0]).map(([n, l, h]) => `<a href="${h}"><b>${n}</b><small>${l}</small></a>`).join("")}</div>
  </section>
  <div class="feed-rail">${chips(FEED_F, f, v => v === "all" ? "#/" : `#/feed/${v}`, "rail")}</div>
  ${all ? weeklyBar() : ""}
  ${lead ? `<section class="lead fade">
    <a class="lead-main" href="${lead.href}">${fr(lead.cover, lead.n, { w: 960, eager: true })}
      <div class="meta" style="margin-top:16px">${kicker(lead.k, lead.g)}<span>${esc(lead.era)}</span></div>
      <h2>${esc(lead.n)} <span class="latin" style="font-weight:400;color:var(--muted)">${esc(lead.en)}</span></h2><p>${esc(lead.sum)}</p></a>
    <div class="lead-side">${side.map(m => fcard(m, "row")).join("")}
      ${S.last ? `<a class="fcard row" href="${esc(S.last.h)}"><span class="fr ok" style="width:108px;aspect-ratio:1;display:grid;place-items:center;color:var(--muted)">${ico("history", 28)}</span><div><span class="eyebrow">이어 보기</span><h3>${esc(S.last.t)}</h3></div></a>` : ""}
    </div></section>` : ""}`;
  html += grid(chunk(6));
  if (all && des) html += `<section class="band fade">${sh("오늘의 디자이너", "#/designers", "디자이너 전체", DOM.des[1])}
    <div class="dband"><a class="works" href="#/designer/${des.id}" aria-label="${esc(des.n)} 작품">${des.works.slice(0, 3).map(w => fr(w[0], w[1], { w: 500 })).join("")}</a>
    <div><span class="eyebrow">${esc(des.y || "")} · ${esc(des.o || "")}</span><h3>${esc(des.n)}</h3><span class="latin">${esc(des.en)}</span><p>${esc(des.t)}</p>
    <div class="row"><a class="btn" href="#/designer/${des.id}">작품과 영상 보기</a><span class="muted small">작품 ${des.works.length} · 영상 ${(des.vid || []).length}</span></div></div></div></section>`;
  html += grid(chunk(6));
  if (all && prods.length) html += `<section class="section">${sh("오늘의 제품", "#/shop", "제품 전체", DOM.obj[1])}<div class="hscroll">${prods.map(pcard).join("")}</div></section>`;
  if (all && projs.length) html += `<section class="section">${sh("도면으로 읽는 집", "#/ref", "레퍼런스 전체", DOM.ref[1])}<div class="jgrid">${projs.map(jcard).join("")}</div></section>`;
  html += grid(chunk(6));
  if (all && vids.length) html += `<section class="band dark">${sh("영상으로 보기", "#/watch", "영상 전체", DOM.vid[1])}<div class="vgrid">${vids.map(vcard).join("")}</div></section>`;
  if (all && dt) html += `<section class="section"><div class="grid" style="--min:300px">
    <a class="card pad hover" href="#/details/${enc(dt.c)}" data-open="${dt.id}"><span class="eyebrow">오늘의 시공 디테일 · ${esc(dt.c)}</span><h3 style="font-family:var(--serif);font-size:20px;margin:10px 0 6px">${esc(dt.n)}</h3><p class="muted small" style="margin:0">${esc(dt.s)}</p></a>
    <a class="card pad hover" href="#/ref"><span class="eyebrow">Reference sites</span><h3 style="font-family:var(--serif);font-size:20px;margin:10px 0 6px">현업이 쓰는 레퍼런스 사이트</h3><p class="muted">프로젝트 아카이브, 제품 DB, 한국·독일·오스트리아 구매처까지 한곳에 모았어요.</p></a></div></section>`;
  if (rest.length) html += `<section class="section">${sh(all ? "계속 보기" : "더 보기", "")}<div class="feed-grid" id="feedMore">${rest.map((m, i) => fcard(m).replace('class="fcard', `class="fcard${i >= 12 ? " hidep" : ""}`)).join("")}</div>
    ${rest.length > 12 ? `<button class="btn line more-btn" data-morecards="feedMore">더 보기 <span class="muted">(${rest.length - 12})</span></button>` : ""}</section>`;
  return html;
};
P.feed = f => P[""](f);

// ── 영상
P.watch = (f = "all") => {
  const chans = [...new Set(VFEED.map(v => v.ch))];
  const arr = f === "all" ? [...VIDS, ...BUILDVIDS, ...VFEED] : f === "des" ? VIDS : f === "build" ? BUILDVIDS : VFEED.filter(v => v.ch === f);
  return head("Watch", "영상", "디자이너가 직접 만든 필름, 다큐멘터리, 하우스 투어, 강연. 디자이너 필름은 직접 고른 것이고, 채널 피드는 디자인·건축 채널의 새 영상이 자동으로 들어옵니다.") +
    chips([["all", "전체", VIDS.length + BUILDVIDS.length + VFEED.length], ["des", "디자이너 필름", VIDS.length], ...(BUILDVIDS.length ? [["build", "시공 영상", BUILDVIDS.length]] : []), ...chans.map(c => [c, c, VFEED.filter(v => v.ch === c).length])], f, v => `#/watch/${enc(v)}`, "rail") +
    (arr.length ? `<div class="vgrid">${arr.slice(0, 60).map(vcard).join("")}</div>${arr.length > 60 ? `<p class="muted small" style="margin-top:20px">최근 60편만 보여요. 채널을 골라 더 보세요.</p>` : ""}` : empty("video", "영상이 아직 없어요", "잠시 후 다시 열어보세요."));
};
AFTER.watch = () => { if (!VFEED.length) feedReady.then(() => VFEED.length && rerender()); };
AFTER[""] = () => { if (!VFEED.length) feedReady.then(() => VFEED.length && $(".band.dark") === null && rerender()); };

function openVideo(id, from) {
  const v = vidFind(id); if (!v) return;
  const d = v.des && desById(v.des);
  const more = (d ? VIDS.filter(x => x.des === d.id) : v.cat ? BUILDVIDS.filter(x => x.cat === v.cat) : VFEED.filter(x => x.ch === v.ch)).filter(x => x.id !== v.id).slice(0, 4);
  openSheet(`<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${enc(v.id)}?autoplay=1&playsinline=1&rel=0" title="${esc(v.t)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
  <div class="in">${kicker("vid", v.ch)}<h2>${esc(v.t)}</h2>${v.ko ? `<p>${esc(v.ko)}</p>` : v.d ? `<p class="muted">${esc(v.d)}</p>` : ""}
  <div class="row" style="margin:14px 0 6px">${d ? `<a class="btn sm" href="#/designer/${d.id}">${esc(d.n)} ${ico("arrow", 15)}</a>` : ""}${bmWide("v:" + v.id)}<a class="btn line sm" href="https://www.youtube.com/watch?v=${enc(v.id)}" target="_blank" rel="noopener">YouTube ${ico("out", 15)}</a></div>
  ${more.length ? `<div class="section" style="margin-top:26px">${sh(d ? `${esc(d.n)}의 다른 영상` : `${esc(v.ch)}의 다른 영상`, "")}<div class="vgrid">${more.map(vcard).join("")}</div></div>` : ""}</div>`, from);
}
