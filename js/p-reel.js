/* Atelier — 릴: 실제 쇼츠 · 틱톡 · 디자인 뉴스를 인테리어 · 건축 · 아트 · 시공으로 (Kiosk Reel 방식)
   Data: data/shorts.json, data/tiktok.json, data/news.json (+ Shorts from data/videos.json), rebuilt at deploy. */
"use strict";
const REEL_F = [["all", "전체"], ["int", "인테리어", null, DOM.int[1]], ["a", "건축", null, DOM.a[1]], ["g", "아트", null, DOM.g[1]], ["build", "시공", null, "#A9B97A"], ["news", "뉴스", null, "var(--d-vid)"]];
const REEL_DOM = { int: ["인테리어", "var(--d-int)"], a: ["건축", "var(--d-arc)"], g: ["아트", "var(--d-art)"], build: ["시공", "#A9B97A"] };
const reel = { q: [], shown: 0, io: null, f: "all", muted: true, active: null, seed: Math.floor(Math.random() * 1e9) };

function reelPool(f) {
  const vids = shuffle([...SHORTS, ...TIKS], reel.seed), news = [...NEWS].sort((a, b) => b.ts - a.ts);
  if (f === "news") return news;
  const byDom = x => f === "all" || x.dom === f;
  const V = vids.filter(byDom), N = news.filter(byDom), out = [];
  // like Kiosk: mostly video, a news story every third item, neighbours from different sources
  while (V.length || N.length) {
    if (N.length && (out.length % 3 === 2 || !V.length)) { out.push(N.shift()); continue; }
    const prev = out[out.length - 1], i = V.slice(0, 12).findIndex(x => !prev || (x.ch || x.author) !== (prev.ch || prev.author || prev.src));
    out.push(V.splice(Math.max(0, i), 1)[0]);
  }
  return out;
}

const poster = x => x.kind === "short" ? `https://i.ytimg.com/vi/${x.id}/oardefault.jpg` : x.kind === "tiktok" ? x.thumb : x.img;
const openUrl = x => x.kind === "short" ? `https://www.youtube.com/shorts/${x.id}` : x.kind === "tiktok" ? x.url : x.link;
const bmKey = x => (x.kind === "short" ? "v:" : x.kind === "tiktok" ? "t:" : "n:") + x.id;
function reelItem(x, i) {
  const D = REEL_DOM[x.dom] || REEL_DOM.int, k = bmKey(x), on = isBm(k), isNews = x.kind === "news";
  const pic = poster(x), lazy = i > 1 ? "lazy" : "eager";
  const fallback = x.kind === "short" ? `this.onerror=null;this.src='https://i.ytimg.com/vi/${esc(x.id)}/hqdefault.jpg'` : `this.style.visibility='hidden'`;
  return `<section class="reel-item ${isNews ? "is-news" : "is-video"}" data-ri="${i}" aria-label="${esc(x.t)}">
    ${pic ? `<div class="bgblur" style="background-image:url('${esc(pic)}')"></div>` : ""}
    <div class="media"><div class="vframe">${pic ? `<img src="${esc(pic)}" alt="" loading="${lazy}" decoding="async" referrerpolicy="no-referrer" onerror="${fallback}">` : ""}
      ${isNews ? "" : `<div class="reel-spin" aria-hidden="true"></div><button class="reel-play" data-rplay aria-label="재생">${ico("play", 34)}</button>`}</div></div>
    <div class="reel-shade"></div>
    ${i === 0 ? `<div class="reel-hint" aria-hidden="true">${ico("up", 22)}<span>위로 넘기기</span></div>` : ""}
    <div class="reel-info">
      <div class="reel-meta"><span class="kicker" style="--c:${D[1]}">${D[0]}</span><span>${esc(isNews ? x.src : x.kind === "tiktok" ? "TikTok · @" + (x.author || "") : "Shorts · " + (x.ch || ""))}</span>${x.ts ? `<span>${ago(x.ts)}</span>` : ""}</div>
      <h2>${esc(x.t)}</h2>
      ${isNews && x.d ? `<p>${esc(x.d)}</p>` : ""}
      ${isNews ? `<a class="go" href="${esc(x.link)}" target="_blank" rel="noopener">기사 읽기 ${ico("out", 15)}</a>` : ""}
    </div>
    <div class="reel-rail">
      ${isNews ? "" : `<button data-rsound aria-label="소리">${ico(reel.muted ? "mute" : "sound", 22)}<span>${reel.muted ? "소리 켜기" : "소리 끄기"}</span></button>`}
      <button data-bm="${esc(k)}" class="${on ? "on" : ""}" aria-pressed="${on}" aria-label="저장">${ico("bookmark", 22)}<span>저장</span></button>
      <button data-rshare="${i}" aria-label="공유">${ico("share", 22)}<span>공유</span></button>
      <a href="${esc(openUrl(x))}" target="_blank" rel="noopener" aria-label="원본 열기">${ico("out", 22)}<span>${isNews ? "원문" : x.kind === "tiktok" ? "TikTok" : "YouTube"}</span></a>
    </div>
    <div class="reel-burst" aria-hidden="true">${ico("bookmark", 110)}</div>
  </section>`;
}
const reelEnd = () => `<section class="reel-item reel-end"><div><div style="font-family:var(--latin);font-style:italic;font-size:44px">Fin.</div><h2>여기까지 다 봤어요</h2><p>새 쇼츠와 뉴스는 하루에 몇 번 자동으로 들어와요. 순서를 다시 섞어 볼 수도 있어요.</p>
  <div class="row" style="justify-content:center"><button class="btn" data-rrestart>다시 섞기</button><a class="btn line" style="color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.4)" href="#/">피드로</a></div></div></section>`;
const reelEmpty = () => `<section class="reel-item reel-end"><div>${ico("reel", 44)}<h2>아직 들어온 영상이 없어요</h2><p>쇼츠·틱톡·뉴스는 배포할 때 새로 받아와요. 인터넷 연결을 확인하거나 잠시 후 다시 열어보세요.</p><a class="btn" href="#/watch">영상 탭 보기</a></div></section>`;

let reelLoaded = false;
P.reel = (f = "all") => {
  if (!REEL_F.some(x => x[0] === f)) f = "all";
  reel.f = f;
  const head = `<header class="reel-head"><a class="brand" href="#/" aria-label="피드로">Atelier</a>${chips(REEL_F, f, v => `#/reel/${v}`)}</header>`;
  if (!reelLoaded) return `<div class="reel" id="reel" tabindex="-1">${head}<section class="reel-item reel-end"><div><div class="reel-spin on" aria-label="불러오는 중"></div></div></section></div>`;
  reel.q = reelPool(f); reel.shown = Math.min(5, reel.q.length);
  return `<div class="reel" id="reel" tabindex="-1">${head}${reel.q.length ? reel.q.slice(0, reel.shown).map(reelItem).join("") + (reel.shown >= reel.q.length ? reelEnd() : "") : reelEmpty()}</div>`;
};

function reelAppend(n = 5) {
  const box = $("#reel"); if (!box || reel.shown >= reel.q.length) return;
  const from = reel.shown; reel.shown = Math.min(reel.q.length, from + n);
  box.insertAdjacentHTML("beforeend", reel.q.slice(from, reel.shown).map((x, k) => reelItem(x, from + k)).join("") + (reel.shown >= reel.q.length ? reelEnd() : ""));
  $$(".reel-item", box).slice(from).forEach(el => reel.io.observe(el));
}
// players: one at a time, started when an item settles in view, removed when it leaves
const ytSrc = (id, muted) => `https://www.youtube-nocookie.com/embed/${enc(id)}?autoplay=1&mute=${muted ? 1 : 0}&playsinline=1&loop=1&playlist=${enc(id)}&rel=0&modestbranding=1&enablejsapi=1${location.protocol.startsWith("http") ? "&origin=" + enc(location.origin) : ""}`;
// a clip that cannot be embedded (removed, private, embedding off) falls back to its poster plus an outbound link
function reelFail(el) {
  const x = el && reel.q[+el.dataset.ri]; if (!x || el.classList.contains("failed")) return;
  reelStop(el); el.classList.add("failed");
  $(".vframe", el).insertAdjacentHTML("beforeend", `<a class="reel-fallback" href="${esc(openUrl(x))}" target="_blank" rel="noopener">${ico("out", 16)} ${x.kind === "tiktok" ? "TikTok" : "YouTube"}에서 보기</a>`);
}
window.addEventListener("message", e => {
  if (!/youtube(-nocookie)?\.com$/.test(new URL(e.origin || "http://x").hostname)) return;
  let d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; }
  if (d?.event !== "onError") return;
  const el = $$("#reel .player iframe").find(f => f.contentWindow === e.source)?.closest(".reel-item");
  reelFail(el);
});
const ttSrc = id => `https://www.tiktok.com/player/v1/${enc(id)}?autoplay=1&loop=1&rel=0&music_info=1&description=1`;
function reelStart(el) {
  const x = reel.q[+el.dataset.ri]; if (!x || x.kind === "news" || $(".player", el) || el.classList.contains("failed")) return;
  el.classList.add("loading");
  $(".vframe", el).insertAdjacentHTML("beforeend", `<div class="player"><iframe src="${x.kind === "short" ? ytSrc(x.id, reel.muted) : ttSrc(x.id)}" title="${esc(x.t)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`);
  $("iframe", el).addEventListener("load", e => {
    el.classList.remove("loading");
    // subscribe to player events so onError reaches the window listener
    if (x.kind === "short") e.target.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: x.id, channel: "widget" }), "*");
    if (x.kind === "tiktok") setTimeout(() => reelCmd(el, reel.muted ? "mute" : "unMute"), 600);
  }, { once: true });
}
function reelStop(el) { if (!el) return; $(".player", el)?.remove(); el.classList.remove("loading", "paused"); }
// YouTube (enablejsapi) and TikTok player v1 both accept postMessage commands
function reelCmd(el, cmd) {
  const x = el && reel.q[+el.dataset.ri], w = el && $("iframe", el)?.contentWindow; if (!x || !w) return;
  if (x.kind === "short") w.postMessage(JSON.stringify({ event: "command", func: { play: "playVideo", pause: "pauseVideo", mute: "mute", unMute: "unMute" }[cmd], args: [] }), "*");
  else w.postMessage({ "x-tiktok-player": true, type: cmd, value: null }, "*");
}
function reelSound() {
  reel.muted = !reel.muted;
  $$("[data-rsound]").forEach(b => b.innerHTML = `${ico(reel.muted ? "mute" : "sound", 22)}<span>${reel.muted ? "소리 켜기" : "소리 끄기"}</span>`);
  reelCmd(reel.active, reel.muted ? "mute" : "unMute");
}
// tap on a video toggles play/pause; the iframe ignores pointers so swipes keep scrolling the feed
function reelToggle(el) {
  if (!$(".player", el)) { reelStart(el); return; }
  reelCmd(el, el.classList.toggle("paused") ? "pause" : "play");
}
AFTER.reel = () => {
  if (!reelLoaded) { reelReady.then(() => { reelLoaded = true; if (location.hash.startsWith("#/reel")) rerender(); }); return; }
  const box = $("#reel"); if (!box) return;
  reel.io?.disconnect();
  reel.io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { reel.active = e.target; reelStart(e.target); if (+e.target.dataset.ri >= reel.shown - 2) reelAppend(); }
    else { reelStop(e.target); if (reel.active === e.target) reel.active = null; }
  }), { root: box, threshold: .7 });
  $$(".reel-item", box).forEach(el => reel.io.observe(el));
  box.focus({ preventScroll: true });
};
async function reelShare(i) {
  const x = reel.q[i]; if (!x) return;
  const url = openUrl(x);
  try { if (navigator.share) await navigator.share({ title: x.t, url }); else { await navigator.clipboard.writeText(url); toast("링크를 복사했어요"); } } catch { /* cancelled */ }
}
