/* Atelier — core: helpers, images, store, icons, router, sheet, lightbox.
   Classic scripts share top-level consts, so page files (p-*.js) use these directly. */
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const enc = encodeURIComponent;
const view = $("#view");
const P = {};          // route → (args) => html
const AFTER = {};      // route → () => void, runs after render
const DAY = Math.floor(Date.now() / 864e5);

// ── store
const S = Object.assign({ theme: "system", size: "m", bm: {}, chk: {}, last: null, seen: {} }, JSON.parse(localStorage.getItem("atelier") || "{}"));
if (S.theme === "light" || S.theme === "dark" || S.theme === "system") {} else S.theme = "system";
const save = () => { try { localStorage.setItem("atelier", JSON.stringify(S)); } catch { /* storage full or blocked */ } };
const toast = m => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 1800); };
function applyTheme() {
  const dark = S.theme === "dark" || (S.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.dataset.size = S.size;
}
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applyTheme);

// ── icons (one stroke set, 1.6px)
const IC = {
  feed: "M4 5h13v14H6a2 2 0 0 1-2-2V5Z M17 9h3v8a2 2 0 0 1-2 2 M8 9h5 M8 13h5",
  shop: "M5 8h14l-1 12H6L5 8Z M9 8V6a3 3 0 0 1 6 0v2",
  plan: "M3 4h18v16H3z M3 11h7 M10 4v10 M14 11h7 M14 11v9",
  reel: "M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z M10.5 9.5v5l4-2.5-4-2.5Z",
  library: "M5 4h3v16H5z M10 4h3v16h-3z M15.5 5l2.9-.8 3.6 15.4-2.9.8z",
  search: "M11 4.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z M20 20l-4.2-4.2",
  bookmark: "M6 4h12v16l-6-4-6 4V4Z",
  moon: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4",
  play: "M8 5.5v13l11-6.5-11-6.5Z",
  share: "M12 3v12 M7 8l5-5 5 5 M5 13v6h14v-6",
  out: "M14 4h6v6 M20 4l-9 9 M18 14v5H5V6h5",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  back: "M15 6l-6 6 6 6", chev: "M9 6l6 6-6 6", up: "M6 15l6-6 6 6", x: "M6 6l12 12 M18 6 6 18", check: "M5 12l5 5 9-10",
  style: "M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.3-1.8-.3-1 .3-2 1.4-2H17a4 4 0 0 0 4-4c0-5.5-4-10.2-9-10.2z M7.5 11h.01 M10 7h.01 M15 7.5h.01",
  arch: "M3 21h18 M5 21V10 M19 21V10 M9 21v-7 M15 21v-7 M2.5 10 12 3.5l9.5 6.5",
  art: "M4 4h16v16H4z M4 15l5-5 4 4 3-3 4 4 M15.5 8.5h.01",
  history: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2",
  space: "M3 3h18v18H3z M3 9h18 M9 9v12",
  color: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",
  details: "M3 17 17 3l4 4L7 21z M7 13l2 2 M10 10l2 2 M13 7l2 2",
  materials: "M12 3 3 7.5l9 4.5 9-4.5z M3 12l9 4.5 9-4.5 M3 16.5 12 21l9-4.5",
  furniture: "M5 11V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4 M3 11a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v6H3z M5 17v3 M19 17v3",
  systems: "M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",
  brands: "M3 9l1.5-5h15L21 9 M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z M5 13v8h14v-8",
  glossary: "M4 19V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z M8 7h8 M8 11h6",
  designers: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0",
  field: "M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  tools: "M5 3h14v18H5z M8 7h8 M8 11h.01 M12 11h.01 M16 11h.01 M8 15h.01 M12 15h.01 M8 18h.01 M12 18h.01 M16 15v3",
  video: "M3 6h13v12H3z M16 10l5-3v10l-5-3",
  board: "M3 3h8v10H3z M13 3h8v6h-8z M13 11h8v10h-8z M3 15h8v6H3z",
  settings: "M4 7h10 M18 7h2 M4 17h4 M12 17h8 M16 5v4 M10 15v4",
  mute: "M4 9h4l5-4v14l-5-4H4z M17 9l4 6 M21 9l-4 6",
  sound: "M4 9h4l5-4v14l-5-4H4z M16.5 8.5a5 5 0 0 1 0 7 M19 6a8.5 8.5 0 0 1 0 12",
};
const ico = (n, s = 20) => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n] || ""}"/></svg>`;
$$("[data-i]").forEach(el => { el.innerHTML = ico(el.dataset.i, 21); });

// ── domains (dot colours in kickers)
const DOM = {
  int: ["인테리어", "var(--d-int)"], a: ["건축", "var(--d-arc)"], g: ["미술", "var(--d-art)"],
  obj: ["제품", "var(--d-obj)"], ref: ["레퍼런스", "var(--d-ref)"], vid: ["영상", "var(--d-vid)"], des: ["디자이너", "var(--d-int)"],
};
const kicker = (d, extra = "") => `<span class="kicker" style="--c:${DOM[d][1]}">${DOM[d][0]}${extra ? ` · ${esc(extra)}` : ""}</span>`;

// ── images (Wikimedia Commons paths "x/xy/File.jpg", or full URLs)
const CU = "https://upload.wikimedia.org/wikipedia/commons/";
const cpath = u => { // full Commons URL → path; already a path → itself
  if (!u) return ""; u = String(u).split("?")[0];
  if (!/^https?:/.test(u)) return u;
  const m = u.match(/\/wikipedia\/commons\/(?:thumb\/)?([0-9a-f]\/[0-9a-f]{2}\/[^/]+)/);
  return m ? m[1] : "";
};
const T = (p, w = 960) => { // Commons path → thumbnail URL
  const n = p.split("/").pop();
  if (/\.svg$/i.test(n)) return `${CU}thumb/${p}/${w}px-${n}.png`;
  if (/\.tiff?$/i.test(n)) return `${CU}thumb/${p}/lossy-page1-${w}px-${n}.jpg`;
  if (/\.pdf$/i.test(n)) return `${CU}thumb/${p}/page1-${w}px-${n}.jpg`;
  return `${CU}thumb/${p}/${w}px-${n}`;
};
const src = (u, w = 960) => { const p = cpath(u); return p ? T(p, w) : u; }; // any image ref → displayable URL
const fileOf = u => { const p = cpath(u); return p ? decodeURIComponent(p.split("/").pop()) : ""; };
// Wikimedia answers 429 for thumbnails it has not rendered yet; retry with backoff, then try the original file.
window.imgRetry = im => {
  const n = +(im.dataset.r || 0), base = im.src.split("?")[0];
  if (n < 3) { im.dataset.r = n + 1; setTimeout(() => { im.src = base + "?r=" + (n + 1); }, 1100 * (n + 1) + Math.random() * 1400); return; }
  const p = cpath(base);
  if (n === 3 && p && /\/thumb\//.test(base) && !/\.(svg|tiff?|pdf)$/i.test(p)) { im.dataset.r = 4; im.src = CU + p; return; }
  const fr = im.closest(".fr"); if (fr) { fr.classList.add("ok"); im.remove(); } else im.closest(".gal")?.classList.add("fail");
};
window.imgOk = im => { im.classList.remove("ld"); im.closest(".fr")?.classList.add("ok"); };
// framed image: skeleton, fade-in, retry. opts: {cls, w, alt, eager, ref:"o" for off-Commons}
const fr = (u, alt = "", o = {}) => {
  if (!u) return `<span class="fr ok ${o.cls || ""}" style="${o.style || ""}">${o.empty || ""}</span>`;
  const s = /^https?:/.test(u) && !cpath(u) ? u : src(u, o.w || 500);
  return `<span class="fr ${o.cls || ""}" style="${o.style || ""}"><img class="ld" src="${esc(s)}" alt="${esc(alt)}" ${o.eager ? "" : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer" onload="imgOk(this)" onerror="imgRetry(this)">${o.inner || ""}</span>`;
};
// framed image that opens the lightbox
const frBtn = (u, desc, cap = "", o = {}) => `<button class="fr ${o.cls || ""}" data-full="${esc(src(u, 960))}" data-file="${esc(fileOf(u))}" data-desc="${esc(desc)}" data-cap="${esc(cap)}" aria-label="${esc(desc)} 크게 보기"><img class="ld" src="${esc(src(u, o.w || 500))}" alt="${esc(desc)}" ${o.eager ? "" : 'loading="lazy"'} decoding="async" onload="imgOk(this)" onerror="imgRetry(this)"></button>`;
const typo = (big, small) => `<span class="typo"><small>${esc(small)}</small><b>${esc(big)}</b></span>`;

// Atelier reference galleries (js/refs.js): REFS[id] = {c:[captions], i:[[path, capIdx, desc]]}
const refsOf = (R, id) => { const r = R && R[id]; return r ? r.i.map(([p, ci, d]) => [p, r.c[ci], d]) : []; };
const refs = id => refsOf(window.REFS, id);
const coverOfStyle = s => { const im = window.IMG && IMG[s.img]; return im ? im.src : refs(s.id)[0]?.[0]; };

// gallery: items [path|url, caption, desc, href?, sub?]
const STEP = 24;
const gallery = (arr, cls = "", step = STEP) => !arr.length ? "" :
  `<div class="gallery ${cls}">${arr.map((r, i) => `<button class="gal${i >= step ? " hide" : ""}" data-full="${esc(src(r[0], 960))}" data-file="${esc(fileOf(r[0]))}" data-cap="${esc(r[1] || "")}" data-desc="${esc(r[2] || "")}"${r[5] ? ` data-credit="${esc(r[5])}" data-srcurl="${esc(r[6] || "")}"` : ""}${r[3] ? ` data-href="${esc(r[3])}" data-sub="${esc(r[4] || "")}"` : ""}><img loading="lazy" decoding="async" src="${esc(src(r[0], 500))}" alt="${esc((r[2] || r[1] || "").slice(0, 120))}" onerror="imgRetry(this)"><span class="cap">${esc(r[2] || r[1] || "")}<small>${r[4] ? esc(r[4]) + " · " : ""}${esc(r[1] || "")}</small></span></button>`).join("")}</div>${arr.length > step ? `<button class="btn line more-btn" data-more>이미지 더 보기 <span class="muted">(${arr.length - step}장 남음)</span></button>` : ""}`;

// ── small builders
const head = (eb, t, p) => `<header class="page-head fade"><div class="eyebrow">${eb}</div><h1>${t}</h1>${p ? `<p>${p}</p>` : ""}</header>`;
const list = a => `<ul class="list">${a.map(x => `<li>${x}</li>`).join("")}</ul>`;
const flags = s => String(s || "").split(/\s+/).filter(Boolean).map(c => `<span class="flag ${c}">${c}</span>`).join("");
const tier = n => n ? `<span class="tier" aria-label="가격대 ${n}/4">${"€".repeat(n)}<span class="off">${"€".repeat(4 - n)}</span></span>` : "";
const pyeong = m2 => (m2 / 3.3058).toFixed(m2 < 100 ? 1 : 0);
const sh = (title, href, label = "모두 보기", c = "") => `<div class="section-head"${c ? ` style="--c:${c}"` : ""}><h2>${c ? '<span class="dot"></span>' : ""}${title}</h2>${href ? `<a href="${href}">${label} ${ico("arrow", 15)}</a>` : ""}</div>`;
const chips = (items, cur, hrefFn, cls = "") => `<div class="chips ${cls}" role="group">${items.map(([v, label, n, c]) => `<a class="chip ${v === cur ? "on" : ""}" href="${hrefFn(v)}"${v === cur ? ' aria-current="true"' : ""}>${c ? `<i style="--c:${c}"></i>` : ""}${label}${n != null ? ` <span class="n">${n}</span>` : ""}</a>`).join("")}</div>`;
const empty = (icon, t, d = "", act = "") => `<div class="empty">${ico(icon, 40)}<b>${t}</b>${d}${act ? `<div style="margin-top:18px">${act}</div>` : ""}</div>`;
// deterministic daily shuffle
const rng = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const shuffle = (arr, seed = DAY) => { const a = arr.slice(), r = rng(seed); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (arr, k = 0) => arr.length ? arr[(DAY + k) % arr.length] : null;

// ── bookmarks: keys "s:id" style, "a:id"/"g:id" movement, "p:id" product, "j:id" project, "d:id" designer, "v:id" video, "dt:id" detail
const isBm = k => !!S.bm[k];
const bmBtn = (k, label = "저장", cls = "bm") => `<button class="${cls}${isBm(k) ? " on" : ""}" data-bm="${esc(k)}" aria-pressed="${isBm(k)}" aria-label="${esc(label)}" title="${esc(label)}">${ico("bookmark", 18)}</button>`;
const bmWide = k => `<button class="btn line sm${isBm(k) ? " on" : ""}" data-bm="${esc(k)}" aria-pressed="${isBm(k)}">${ico("bookmark", 16)}<span>${isBm(k) ? "저장됨" : "저장"}</span></button>`;
function toggleBm(k, el) {
  if (S.bm[k]) delete S.bm[k]; else S.bm[k] = Date.now();
  save(); toast(S.bm[k] ? "저장함에 담았어요" : "저장함에서 뺐어요");
  $$(`[data-bm="${CSS.escape(k)}"]`).forEach(b => { b.classList.toggle("on", !!S.bm[k]); b.setAttribute("aria-pressed", !!S.bm[k]); const s = $("span", b); if (s) s.textContent = S.bm[k] ? "저장됨" : "저장"; });
}

// ── lazy script loader (sibling reference galleries)
const loaded = {};
const loadScript = s => loaded[s] || (loaded[s] = new Promise((ok, no) => { const e = document.createElement("script"); e.src = s; e.onload = ok; e.onerror = no; document.head.append(e); }));

// ── bottom sheet (video player, quick views) — like Kiosk's reader
const sheet = $("#sheet"), sheetBody = $("#sheetBody");
let sheetFrom = null;
function openSheet(html, from) {
  sheetFrom = from || document.activeElement;
  sheetBody.innerHTML = `<div class="grab" aria-hidden="true"></div><button class="icon-btn sheet-x" data-close aria-label="닫기">${ico("x", 20)}</button>${html}`;
  sheet.hidden = false; document.body.style.overflow = "hidden";
  $(".sheet-x", sheetBody).focus({ preventScroll: true });
}
function closeSheet() {
  if (sheet.hidden) return;
  sheet.hidden = true; sheetBody.innerHTML = ""; document.body.style.overflow = "";
  sheetFrom?.focus?.({ preventScroll: true });
  if (location.hash.includes("?v=")) history.replaceState(null, "", location.hash.split("?")[0]);
}

// ── lightbox: browse images inside the same .gallery / [data-lbset]
const lb = $("#lb"); let LB = [], LI = 0, lbFrom = null;
lb.innerHTML = `<button class="lb-x" aria-label="닫기">${ico("x", 22)}</button><button class="lb-p" aria-label="이전 이미지">${ico("back", 24)}</button><img alt=""><div class="lb-cap"></div><button class="lb-n" aria-label="다음 이미지">${ico("chev", 24)}</button>`;
function lbShow() {
  const g = LB[LI].dataset, im = $("img", lb);
  lb.classList.toggle("plan", "plan" in g);
  im.removeAttribute("src"); im.dataset.r = 0; im.onerror = () => imgRetry(im); im.src = g.full; im.alt = g.desc || g.cap || "";
  $(".lb-p", lb).hidden = $(".lb-n", lb).hidden = LB.length < 2;
  $(".lb-cap", lb).innerHTML = `<b>${esc(g.desc || g.cap)}</b>${g.cap && g.desc ? `<small>${g.sub ? esc(g.sub) + " · " : ""}${esc(g.cap)}</small>` : ""}<small>${LB.length > 1 ? `${LI + 1} / ${LB.length} · ` : ""}${g.file ? `<a href="https://commons.wikimedia.org/wiki/File:${enc(g.file)}" target="_blank" rel="noopener">출처 · 라이선스 (Wikimedia Commons)</a>` : g.credit ? `${esc(g.credit)}${g.srcurl ? ` · <a href="${esc(g.srcurl)}" target="_blank" rel="noopener">원본 보기</a>` : ""}` : ""}${g.href ? ` · <a href="${esc(g.href)}" data-lbgo>설명 보기 →</a>` : ""}</small>`;
}
function lbOpen(el) {
  lbFrom = el; const set = el.closest(".gallery, [data-lbset]");
  LB = set ? $$(".gal, [data-full]", set).filter(x => !x.classList.contains("fail")) : [el];
  LI = Math.max(0, LB.indexOf(el)); lbShow(); lb.hidden = false; document.body.style.overflow = "hidden"; $(".lb-x", lb).focus();
}
const lbClose = () => { lb.hidden = true; $("img", lb).removeAttribute("src"); document.body.style.overflow = ""; lbFrom?.focus({ preventScroll: true }); };

// ── navigation
const TABS = [["", "feed", "피드"], ["shop", "shop", "제품"], ["ref", "plan", "레퍼런스"], ["mood", "board", "무드보드"], ["library", "library", "라이브러리"]];
const TAB_OF = { "": "", feed: "", style: "", m: "", shop: "shop", p: "shop", brand: "shop", col: "shop", ref: "ref", project: "ref", mood: "mood", render: "mood" };
$("#topnav").innerHTML = TABS.map(([r, , n]) => `<a href="#/${r}" data-tab="${r}">${n}</a>`).join("");
$("#tabbar").innerHTML = TABS.map(([r, i, n]) => `<a href="#/${r}" data-tab="${r}">${ico(i, 23)}<span>${n}</span></a>`).join("");

let curRoute = null;
function route() {
  const raw = location.hash.replace(/^#\/?/, "").split("?")[0];
  const [r = "", ...args] = raw.split("/").map(x => { try { return decodeURIComponent(x); } catch { return x; } });
  const fn = P[r] || P[""];
  const key = r in P ? r : "";
  const same = curRoute === raw;
  curRoute = raw;
  closeSheet();
  view.className = "view";
  view.innerHTML = fn(...args);
  const tab = key in TAB_OF ? TAB_OF[key] : "library";
  $$("[data-tab]").forEach(a => { const on = a.dataset.tab === tab; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  $("#rprog").style.width = "0";
  if (!same && !pendingOpen) scrollTo(0, 0);
  AFTER[key]?.(...args);
  if (pendingOpen) { const el = document.getElementById(pendingOpen); if (el) { el.open = true; setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 60); } pendingOpen = null; }
  const h = $("h1", view); document.title = (h && key ? h.textContent.trim() + " — " : "") + "Atelier — 인테리어 스터디";
}
let pendingOpen = null;
// re-render in place (keeps scroll and open accordions)
function rerender() { const y = scrollY, open = $$("details.acc[open]").map(x => x.id); const c = curRoute; curRoute = null; route(); curRoute = c; open.forEach(id => { const el = document.getElementById(id); if (el) el.open = true; }); scrollTo(0, y); }
