/* Atelier — global events, then first render */
"use strict";
addEventListener("hashchange", route);

// top bar hairline + reading progress + TOC highlight
addEventListener("scroll", () => {
  $("#topbar").classList.toggle("scrolled", scrollY > 4);
  const art = $(".prose"), bar = $("#rprog");
  if (!art) { bar.style.width = "0"; return; }
  const top = art.getBoundingClientRect().top + scrollY, h = art.offsetHeight - innerHeight * .6;
  bar.style.width = Math.max(0, Math.min(100, (scrollY - top + innerHeight * .3) / h * 100)) + "%";
  let cur = -1; $$(".prose .sec").forEach((c, i) => { if (c.getBoundingClientRect().top < innerHeight * .35) cur = i; });
  $$("[data-toc]").forEach((a, i) => a.classList.toggle("on", i === cur));
}, { passive: true });

$("#themeBtn").addEventListener("click", () => {
  const dark = document.documentElement.dataset.theme === "dark";
  S.theme = dark ? "light" : "dark"; save(); applyTheme();
});

document.addEventListener("click", e => {
  const t = e.target;
  const a = t.closest("[data-bm]"); if (a) { e.preventDefault(); e.stopPropagation(); toggleBm(a.dataset.bm, a); return; }
  const v = t.closest("[data-video]"); if (v) { e.preventDefault(); openVideo(v.dataset.video, v); return; }
  if (t.closest("[data-close]")) { closeSheet(); return; }
  if (t.closest("[data-rsound]")) { reelSound(); return; }
  const rv = t.closest(".reel-item.is-video");
  if (rv && (t.closest("[data-rplay]") || !t.closest("a, button, .reel-info"))) { clearTimeout(reel.tap); reel.tap = setTimeout(() => reelToggle(rv), 230); return; }
  const rs = t.closest("[data-rshare]"); if (rs) { reelShare(+rs.dataset.rshare); return; }
  if (t.closest("[data-rrestart]")) { reel.seed = Math.floor(Math.random() * 1e9); rerender(); $("#reel")?.scrollTo(0, 0); return; }
  const toc = t.closest("[data-toc]"); if (toc) { e.preventDefault(); document.getElementById("ch-" + toc.dataset.toc)?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  const cp = t.closest("[data-copy]"); if (cp) { navigator.clipboard?.writeText(cp.dataset.copy); toast(cp.dataset.copy + " 복사됨"); return; }
  const ck = t.closest("[data-chk]"); if (ck) { S.chk[ck.dataset.chk] = ck.checked; save(); return; }
  const st = t.closest("[data-set]"); if (st) { S[st.dataset.set] = st.dataset.val; save(); applyTheme(); rerender(); return; }
  if (t.closest("[data-reset]")) { if (confirm("저장함과 체크리스트 기록을 모두 지울까요?")) { S.bm = {}; S.chk = {}; S.last = null; save(); toast("비웠어요"); rerender(); } return; }
  const bk = t.closest("[data-bk]"); if (bk) { BF.k = bk.dataset.bk; $$("[data-bk]").forEach(b => b.classList.toggle("on", b === bk)); renderBrands(); return; }
  const bc = t.closest("[data-bc]"); if (bc) { BF.c = bc.dataset.bc; $$("[data-bc]").forEach(b => b.classList.toggle("on", b === bc)); renderBrands(); return; }
  const op = t.closest("[data-open]"); if (op) pendingOpen = op.dataset.open;
  const mb = t.closest("[data-more]");
  if (mb) { const hid = $$(".gal.hide", mb.previousElementSibling); hid.slice(0, STEP * 2).forEach(x => x.classList.remove("hide"));
    const left = hid.length - STEP * 2; left > 0 ? $(".muted", mb).textContent = `(${left}장 남음)` : mb.remove(); return; }
  const mc = t.closest("[data-morecards]");
  if (mc) { const hid = $$(".hidep", document.getElementById(mc.dataset.morecards)); hid.slice(0, 12).forEach(x => x.classList.remove("hidep"));
    const left = hid.length - 12; left > 0 ? $(".muted", mc).textContent = `(${left})` : mc.remove(); return; }
  // lightbox
  const g = t.closest(".gal, [data-full]");
  if (g && lb.hidden) { e.preventDefault(); lbOpen(g); return; }
  if (!lb.hidden) {
    if (t.closest(".lb-x") || t === lb || t.closest("[data-lbgo]")) lbClose();
    else if (t.closest(".lb-p")) { LI = (LI - 1 + LB.length) % LB.length; lbShow(); }
    else if (t.closest(".lb-n")) { LI = (LI + 1) % LB.length; lbShow(); }
  }
});

// double-tap / double-click on a reel item saves it
document.addEventListener("dblclick", e => {
  const it = e.target.closest(".reel-item"); if (!it || e.target.closest("button, a")) return;
  clearTimeout(reel.tap);
  const x = reel.q[+it.dataset.ri]; if (!x) return;
  if (!isBm(bmKey(x))) toggleBm(bmKey(x), $(`[data-bm="${CSS.escape(bmKey(x))}"]`, it));
  const b = $(".reel-burst", it); b.classList.remove("go"); void b.offsetWidth; b.classList.add("go");
});

document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); location.hash = "#/search"; return; }
  if (e.key === "Escape") { if (!lb.hidden) lbClose(); else closeSheet(); return; }
  if (!lb.hidden) { if (e.key === "ArrowLeft") $(".lb-p", lb).click(); else if (e.key === "ArrowRight") $(".lb-n", lb).click(); return; }
  const box = $("#reel");
  if (box && !e.target.closest("input, textarea, select") && ["ArrowDown", "ArrowUp", "j", "k", "PageDown", "PageUp"].includes(e.key)) {
    e.preventDefault(); const dir = ["ArrowDown", "j", "PageDown"].includes(e.key) ? 1 : -1;
    box.scrollBy({ top: dir * box.clientHeight, behavior: "smooth" });
  }
  if (e.key === "/" && !e.target.closest("input, textarea, select")) { e.preventDefault(); location.hash = "#/search"; }
});

applyTheme();
route();
