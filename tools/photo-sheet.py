# Contact sheets with numbered photos, to LOOK at before writing about a project or fixing a board.
#   python3 tools/photo-sheet.py raw <cache-dir> <out.png> <candidates.json> [id …]   candidates from fetch-more.js
#   python3 tools/photo-sheet.py boards <cache-dir> <out.png> [ad<id> …]              numbers = indices for tools/boards-fix.json; D = on the board, r = finished room
import json, os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
mode, cache, out, *rest = sys.argv[1:]
os.makedirs(cache, exist_ok=True)
sys.argv = [sys.argv[0], cache]
from importlib import import_module
bb = import_module("build-boards")
P, COLS = bb.PRE, 8
rows = []
if mode == "raw":
    for r in json.load(open(rest[0], encoding="utf8")):
        if rest[1:] and str(r["id"]) not in rest[1:]: continue
        rows.append((f'{r["id"]} {r["n"]}', [i["u"] for i in r["items"] if i["kind"] == "photo"][:16], None))
else:
    order = json.load(open(os.path.join(cache, "index.json")))
    for l in open(os.path.join(ROOT, "js/data-boards.js"), encoding="utf8"):
        if l.startswith("{"):
            b = json.loads(l.strip().rstrip(","))
            if b["p"] in order and (not rest or b["p"] in rest): rows.append((b["p"], order[b["p"]], b))
with ThreadPoolExecutor(8) as ex: list(ex.map(bb.load, [u for _, us, _ in rows for u in us]))
W, H = 190, 150
C = Image.new("RGB", (COLS * W + 220, sum(16 + H * ((len(us) + COLS - 1) // COLS) for _, us, _ in rows)), "white"); d = ImageDraw.Draw(C); y = 0
for name, us, b in rows:
    d.text((3, y + 2), name.encode("latin-1", "replace").decode("latin-1"), fill="black"); y += 16
    for k, u in enumerate(us):
        im = bb.load(u); x, yy = k % COLS * W, y + k // COLS * H
        if im: im = im.copy(); im.thumbnail((W - 4, H - 4)); C.paste(im, (x, yy))
        c = u.replace(P, "@"); d.rectangle((x, yy, x + 26, yy + 12), fill="white")
        d.text((x + 2, yy), str(k) + (("D" if c in b["det"] else "r" if c in b["real"] else "") if b else ""), fill="red")
    if b:
        for k, h in enumerate(b["pal"]): d.rectangle((COLS * W + k * 40, y, COLS * W + k * 40 + 38, y + 40), fill=h)
        for k, (u, cx, cy, w, _) in enumerate(b["chips"]):
            im = bb.load(u.replace("@", P)); X, Y = im.size; q = w * X / 2
            C.paste(im.crop((int(cx / 100 * X - q), int(cy / 100 * Y - q), int(cx / 100 * X + q), int(cy / 100 * Y + q))).resize((68, 68)), (COLS * W + k * 72, y + 48))
    y += H * ((len(us) + COLS - 1) // COLS)
C.save(out); print(out, C.size)
