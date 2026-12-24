# Reference moodboards: for each project in tools/boards-in.json (written by build-recent.js) read its official photos once,
# take the palette and three close material crops from them, and write js/data-boards.js. Photos stay linked, never stored here.
#   python3 tools/build-boards.py <cache-dir>            only projects that have no board yet; existing boards stay as they are
#   python3 tools/build-boards.py <cache-dir> ad123 …    also rebuild these (after editing tools/boards-fix.json); "all" rebuilds everything
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from PIL import Image, ImageFilter, ImageStat
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CACHE = sys.argv[1]; os.makedirs(CACHE, exist_ok=True)
IN = json.load(open(os.path.join(ROOT, "tools/boards-in.json"), encoding="utf8"))
FIX = json.load(open(os.path.join(ROOT, "tools/boards-fix.json"), encoding="utf8")) if os.path.exists(os.path.join(ROOT, "tools/boards-fix.json")) else {}
PRE = "https://images.adsttc.com/media/images/"

def load(u):
    f = os.path.join(CACHE, u.replace(PRE, "").split("/large_jpg/")[0].replace("/", "") + ".jpg")
    if not os.path.exists(f):
        subprocess.run(["curl", "-s", "-m", "25", "-o", f, u.replace("/large_jpg/", "/medium_jpg/")])
    try:
        im = Image.open(f).convert("RGB"); im.load(); return im
    except Exception:
        if os.path.exists(f): os.remove(f)
        return None

def dist(a, b):  # perceptual-ish RGB distance
    r = (a[0] + b[0]) / 2
    return ((2 + r / 256) * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + (2 + (255 - r) / 256) * (a[2] - b[2]) ** 2) ** .5
sat = lambda c: max(c) - min(c)

def palette(ims, n=5):
    S = Image.new("RGB", (120 * len(ims), 90))
    for k, im in enumerate(ims): S.paste(im.resize((120, 90)), (120 * k, 0))
    q = S.quantize(24, kmeans=2); p = q.getpalette(); tot = S.width * S.height
    cs = [(tuple(p[i * 3:i * 3 + 3]), c / tot) for c, i in q.getcolors()]
    out = [max(cs, key=lambda x: x[1])[0]]
    while len(out) < n:
        out.append(max(cs, key=lambda x: min(dist(x[0], o) for o in out) * (x[1] ** .5) * (1 + sat(x[0]) / 160))[0])
    return ["#%02X%02X%02X" % c for c in sorted(out, key=lambda c: -sum(c))]

def crops(us, ims):
    cand = []
    for u, im in zip(us, ims):
        w, h = im.size; s = int(min(w, h) * .2)
        e = im.convert("L").filter(ImageFilter.FIND_EDGES)
        for x in range(int(w * .04), int(w * .96) - s, s // 2):
            for y in range(int(h * .04), int(h * .96) - s, s // 2):
                b = (x, y, x + s, y + s); st = ImageStat.Stat(im.crop(b)); m = st.mean; L = sum(m) / 3; sd = sum(st.stddev) / 3; ed = ImageStat.Stat(e.crop(b)).mean[0]
                if not 38 < L < 226 or sd > 20: continue            # one even surface, not blown out, not black
                cand.append((ed / (sd + 6) + min(ed, 14) / 14 + sat(m) / 110, tuple(m), u, x, y, s, w, h))
    cand.sort(key=lambda c: -c[0]); out = []
    for lim in (90, 60, 35, 0):
        for c in cand:
            if len(out) == 3: break
            if all(dist(c[1], o[1]) > lim for o in out) and sum(o[2] == c[2] for o in out) < 1: out.append(c)
    # stored as [photo, centre x %, centre y %, width of the crop as a share of the photo, photo ratio]
    return [[u.replace(PRE, "@"), round((x + s / 2) / w * 100, 1), round((y + s / 2) / h * 100, 1), round(s / w, 3), round(w / h, 3)] for _, _, u, x, y, s, w, h in out]

def one(b):
    us = [u for u, _ in b["img"]][:16]; tags = dict(b["img"]); ims = [load(u) for u in us]
    ok = [(u, i) for u, i in zip(us, ims) if i]; us = [u for u, _ in ok]; ims = [i for _, i in ok]
    if len(us) < min(6, len(b["img"])) or (b["p"] in FIX and len(us) < len(b["img"][:16])):
        print("SKIPPED", b["p"], "photos did not load, run again"); return None  # a missing photo would shift the indices
    size = {u: i.size for u, i in ok}
    # close-ups for the board: few tagged objects, upright framing; the rest are the finished rooms
    score = lambda u: len(tags[u].split(",")) - (1.5 if size[u][1] > size[u][0] else 0)
    fx = FIX.get(b["p"], {})
    det = [us[i] for i in fx["det"]] if "det" in fx else sorted(us[1:], key=score)[:2]
    real = [us[i] for i in fx["real"]] if "real" in fx else [u for u in us if u not in det][:6]
    keep = [k for k, u in enumerate(us) if u in det or u in real]  # colours and crops only from the photos shown
    us2, ims = [us[k] for k in keep], [ims[k] for k in keep]
    return {"p": b["p"], "g": b["g"], "m": b["m"], "pal": fx.get("pal") or palette(ims), "chips": crops(us2, ims), "det": [u.replace(PRE, "@") for u in det], "real": [u.replace(PRE, "@") for u in real], "_us": us}

if __name__ == "__main__":
    DST, IDX, redo = os.path.join(ROOT, "js/data-boards.js"), os.path.join(CACHE, "index.json"), sys.argv[2:]
    old = {b["p"]: b for b in (json.loads(l.strip().rstrip(",")) for l in open(DST, encoding="utf8") if l.startswith("{"))} if os.path.exists(DST) else {}
    todo = [b for b in IN if b["p"] not in old or b["p"] in redo or "all" in redo]
    with ThreadPoolExecutor(8) as ex: list(ex.map(load, [u for b in todo for u, _ in b["img"][:16]]))
    with ProcessPoolExecutor() as ex: new = {o["p"]: o for o in ex.map(one, todo) if o}
    index = json.load(open(IDX)) if os.path.exists(IDX) else {}
    index.update({k: o.pop("_us") for k, o in new.items()}); json.dump(index, open(IDX, "w"))
    out = [new.get(b["p"]) or old.get(b["p"]) for b in IN]; out = [o for o in out if o]
    open(DST, "w", encoding="utf8").write(
        "// 참고 무드보드: 실제 공간의 공식 사진에서 뽑은 컬러·재료 조각 + 같은 공간의 완성 사진. 생성: tools/build-boards.py\nwindow.BOARDS = [\n" +
        ",\n".join(json.dumps(o, ensure_ascii=False, separators=(",", ":")) for o in out) + "\n];\n")
    print(len(new), "built,", len(out), "boards")
