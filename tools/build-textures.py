# Material swatches for the moodboards → data/tx/<id>.jpg + js/data-textures.js
#   python3.13 -m venv v && v/bin/pip install bpy pillow numpy        (Blender as a module, ~430 MB)
#   v/bin/python tools/build-textures.py <cache-dir> [new | all | develop | id id …]     new (default) = only swatches without an image; develop = only redo the white balance
# Every swatch is a Blender/Cycles render lit by a window and a real interior HDRI. Surfaces are CC0 scans from Poly Haven ("p:") and
# ambientCG ("a:"); tiles, lacquer and glass have modelled thickness, bevels, joints and reflections. Nothing here is a flat drawing.
# MAT_TEX says which swatch stands for each material name used on a board; null = not a surface material (plants, chairs, lamps).
import json, os, subprocess, sys, zipfile, zlib
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); C = os.path.abspath(sys.argv[1]); os.makedirs(C, exist_ok=True)
OUT = os.path.join(ROOT, "data/tx"); os.makedirs(OUT, exist_ok=True); N = 480; EXT = 1.6; M = 1100
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

# id | name | group | scan | share of the scan shown | tint ("" = own colour) | relief height | options
#   options: rough=<x> (multiplies the scan's roughness), metal, coat (lacquer/polish), fold (hanging cloth), bend (gently curved sheet)
SCAN = [l.split("|") for l in """oak|오크|나무|p:oak_veneer_01|.8||.002|
oak-light|밝은 원목|나무|p:oak_veneer_01|.8|#D9BE97|.002|
ash|물푸레|나무|p:ash_veneer|.8|#CDB594|.002|
walnut|월넛|나무|p:walnut_veneer|.8|#6E4A32|.002|
wood-dark|짙은 원목|나무|p:black_walnut_veneer_01|.8|#4A3125|.002|
wood-red|붉은 원목|나무|p:sapele_veneer|.8|#8E4526|.002|
wood-brown|적갈색 원목|나무|p:teak_veneer|.8|#9A5B34|.002|
wood-black|검은 착색 목재|나무|p:flamed_black_veneer|.8|#2C2927|.003|
wood-burgundy|버건디 착색 목재|나무|p:oak_veneer_01|.8|#5E1F2A|.002|
plywood|합판|나무|p:plywood|.8|#D6B587|.002|
plywood-yellow|노란빛 합판|나무|p:plywood|.8|#D9A95A|.002|
slats|세로결 목재|나무|p:synthetic_wood|.4|#B98A58|.03|
timber|원목 판재|나무|p:hinoki_planks|.5|#C99F6C|.012|
floor-wood|원목 마루|나무|p:oak_wood_planks|.6||.004|
floor-light|밝은 마루|나무|p:laminate_floor_02|.6|#D8C09C|.003|
parquet|쪽모이 마루|나무|p:rectangular_parquet|.5|#B07A45|.003|
concrete|노출 콘크리트|콘크리트 · 미장|p:concrete_wall_008|.7|#A9A69F|.006|
concrete-rough|거친 콘크리트|콘크리트 · 미장|p:rough_concrete|.6|#96938C|.05|
concrete-light|밝은 콘크리트|콘크리트 · 미장|a:Concrete034|.7|#CFCBC2|.004|
concrete-board|나뭇결 콘크리트|콘크리트 · 미장|p:wood_textured_concrete|.6|#A6A29A|.02|
plaster-white|흰 회벽|콘크리트 · 미장|a:Plaster003|.4|#EDEAE3|.008|
plaster-cream|크림 미장|콘크리트 · 미장|a:Plaster001|.45|#E9DDC6|.008|
plaster-beige|베이지 미장|콘크리트 · 미장|a:Plaster006|.6|#D3BFA3|.01|
plaster-greige|회베이지 미장|콘크리트 · 미장|p:clay_plaster|.6|#BDB1A2|.014|
plaster-grey|회색 미장|콘크리트 · 미장|p:grey_plaster|.7|#A8A6A1|.008|
plaster-char|먹색 미장|콘크리트 · 미장|p:grey_plaster|.7|#45454A|.008|
plaster-earth|흙빛 미장|콘크리트 · 미장|p:clay_plaster|.6|#A9825E|.016|
plaster-terra|테라코타 미장|콘크리트 · 미장|p:patterned_clay_plaster|.6|#BE7450|.016|
plaster-apricot|살구색 미장|콘크리트 · 미장|p:patterned_clay_plaster|.6|#E3B08C|.014|
plaster-green|초록 미장|콘크리트 · 미장|p:clay_plaster|.6|#5F7A5A|.014|
stone-wall|자연석 쌓기|돌 · 벽돌|p:stacked_stone_wall|.5|#A39A89|.08|
stone-light|밝은 석재|돌 · 벽돌|p:marble_01|.6|#DCD1BE|.004|
stone-dark|짙은 석재|돌 · 벽돌|p:slate_floor|.5|#45464A|.016|
stone-red|붉은 석재|돌 · 벽돌|p:granite_tile_03|.4|#94493A|.006|
gravel|자갈|돌 · 벽돌|p:clean_pebbles|.4|#A8A196|.05|
terrazzo|테라조|돌 · 벽돌|a:Terrazzo013|.5||0|
marble|무늬 대리석|돌 · 벽돌|a:Marble012|.7|#E9E6E1|0|
marble-green|녹색 대리석|돌 · 벽돌|a:Marble016|.6|#2F5143|0|vein
travertine|트래버틴|돌 · 벽돌|a:Travertine009|.7||0|rough=2
brick|붉은 벽돌|돌 · 벽돌|p:red_brick|.45||.03|
brick-old|옛 벽돌|돌 · 벽돌|p:brick_wall_001|.45||.04|
tile-terra|테라코타 타일|타일|p:terracotta_floor_tiles|.5|#B5653F|.012|
tile-grey|회색 바닥 타일|타일|p:granite_tile|.6|#A5A5A2|.006|
tile-long|긴 흰 타일|타일|p:long_white_tiles|.3||.012|
linen|리넨|패브릭 · 가죽|p:rough_linen|.5|#D9CDB8|.003|fold
fabric-ivory|아이보리 패브릭|패브릭 · 가죽|p:curly_teddy_natural|.5|#EADFCB|.03|
fabric-red|붉은 패브릭|패브릭 · 가죽|p:velour_velvet|.5|#8F2A2A|.004|fold
fabric-pink|분홍 패브릭|패브릭 · 가죽|p:velour_velvet|.5|#D9A3A0|.004|fold
fabric-blue|회청색 패브릭|패브릭 · 가죽|p:rough_linen|.4|#6F8496|.003|fold
fabric-grey|회색 패브릭|패브릭 · 가죽|p:rough_linen|.5|#A3A19D|.003|fold
carpet-cream|크림 카펫|패브릭 · 가죽|a:Carpet016|.5|#DDD0B9|.02|
carpet-yellow|노란 카펫|패브릭 · 가죽|a:Carpet016|.5|#CC9A3C|.02|
carpet-terra|테라코타 카펫|패브릭 · 가죽|a:Carpet015|.5|#B2583A|.02|
carpet-red|붉은 카펫|패브릭 · 가죽|a:Carpet016|.5|#8E2B2B|.02|
leather|검은 가죽|패브릭 · 가죽|a:Leather026|.5|#2B2826|.004|
tatami|다다미|패브릭 · 가죽|p:tatami_mat_borderless|.4|#C3B27F|.01|
rattan|라탄 짜임|패브릭 · 가죽|a:Wicker010A|.4||.03|
metal-corr|골판 금속|금속 · 유리|p:corrugated_iron|.4|#B4B7B9|.05|metal
steel|스테인리스|금속 · 유리|a:Metal009|.6|#C4C5C5|0|metal bend
aluminium|브러시드 알루미늄|금속 · 유리|a:Metal009|.4|#E0E1E1|0|metal bend rough=1.5
zinc|아연빛 금속|금속 · 유리|a:Metal038|.7|#A3A9AC|0|metal bend rough=1.4
metal-dark|검은 금속|금속 · 유리|a:Metal009|.5|#55534F|0|metal bend rough=1.6
brass|황동|금속 · 유리|a:Metal048C|.6|#D2A860|0|metal bend
paint-yellow|노란 도장|도장 · 상판|a:Plaster002|.35|#E4B92F|.004|
paint-mustard|머스터드 도장|도장 · 상판|a:Plaster002|.35|#C1912F|.004|
paint-orange|주황 도장|도장 · 상판|a:Plaster002|.35|#D26A2E|.004|
paint-coral|산호색 도장|도장 · 상판|a:Plaster002|.35|#E58A73|.004|
paint-pink|분홍 도장|도장 · 상판|a:Plaster002|.35|#DFA3A6|.004|
paint-magenta|자홍 도장|도장 · 상판|a:Plaster002|.35|#A82C6E|.004|
paint-red|붉은 도장|도장 · 상판|a:Plaster002|.35|#A83A26|.004|
paint-blue|파란 도장|도장 · 상판|a:Plaster002|.35|#1F6BB3|.004|
paint-navy|남색 도장|도장 · 상판|a:Plaster002|.35|#22355E|.004|
paint-sage|세이지 그린 도장|도장 · 상판|a:Plaster002|.35|#A3AF92|.004|
paint-lime|연두 도장|도장 · 상판|a:Plaster002|.35|#B4C46B|.004|
paint-mint|민트 도장|도장 · 상판|a:Plaster002|.35|#A9D2BF|.004|
paint-olive|올리브 도장|도장 · 상판|a:Plaster002|.35|#77753F|.004|
top-char|짙은 회색 상판|도장 · 상판|a:Concrete031|.7|#4A4B4D|.002|rough=.7
top-black|검은 상판|도장 · 상판|a:Marble016|.6|#2A2A2A|0|rough=3
top-white|세라믹 상판|도장 · 상판|a:Marble021|.8|#E4DFD6|0|rough=3
top-red|적갈색 상판|도장 · 상판|a:Concrete031|.6|#7C3B2A|.002|rough=.7
floor-pale|연한 바닥|도장 · 상판|a:Concrete034|.8|#D6D2C9|.001|rough=.5""".split("\n")]

# modelled: id | name | group | kind | colour | second colour (joint, other tile)
MODEL = [l.split("|") for l in """tile-white|흰 타일|타일|tile|#EFEDE7|#C6C1B7
tile-cream|크림 타일|타일|tile|#E6D9BE|#D8CFBD
tile-beige|베이지 타일|타일|tile|#D2BD9E|#DDD2C0
tile-black|검은 유광 타일|타일|tile|#1C1D1F|#4B4B4B
tile-ash|회색 타일|타일|tile|#A7A8A5|#CFCEC9
tile-green|초록 타일|타일|tile|#3F7156|#CDD2C6
tile-yellow|노란 타일|타일|tile|#E3B531|#C9622A
tile-pink|분홍 타일|타일|tile|#DDA6A0|#E6DBD4
tile-red|붉은 타일|타일|tile|#9A3726|#CBAE9A
tile-joint|색 줄눈 흰 타일|타일|tile|#F1EFEA|#C8503C
tile-teal|청록 타일|타일|tile|#17646F|#A9C4C4
tile-check|파랑 체크 타일|타일|check|#2C5594|#EFEDE6
mosaic-gold|황금빛 모자이크|타일|mosaic|#D9A548|#9A6A34
lacquer-red|붉은 래커|도장 · 상판|panel|#9E1F25|
lacquer-sky|하늘빛 래커|도장 · 상판|panel|#92BED6|
steel-blue|파란 도장 철|금속 · 유리|panel|#255391|
glass-reed|물결 유리|금속 · 유리|reed||
glass-frost|반투명 유리|금속 · 유리|frost||
glass-block|유리블록|금속 · 유리|block||""".split("\n")]

MAT_TEX = {}
for l in """oak: 원목 가구/원목 주방/원목 패널/목재/목재 벽 패널/원목 계단/오크 바닥/원목 천장/원목 곡면벽/곡면 목재 구조
oak-light: 밝은 원목/밝은 원목 상판/밝은 목재/밝은 목재 패널
walnut: 짙은 목재/짙은 목재 문/짙은 목가구
wood-dark: 짙은 원목/짙은 원목 패널
wood-red: 붉은 원목/붉은 원목 패널/붉은 목재 패널
wood-brown: 적갈색 목재
wood-black: 검은 목재/검은 착색 목재
wood-burgundy: 버건디 착색 목재
plywood: 합판 패널/밝은 합판
plywood-yellow: 노란빛 합판
slats: 세로결 목재/나무 격자/목재 격자
timber: 원목 골조
floor-wood: 원목 바닥
floor-light: 밝은 마루/밝은 원목 바닥
parquet: 쪽모이 바닥/쪽모이 마루
concrete: 노출 콘크리트/회색 콘크리트/노출 콘크리트 보
concrete-rough: 거친 콘크리트
concrete-light: 밝은 콘크리트 바닥/밝은 바닥/흰 바닥
plaster-white: 흰 벽/흰 도장 곡면벽/흰 회벽/흰 트러스/흰 미장 천장
plaster-cream: 크림 벽 페인트/크림 벽/크림 미장
plaster-beige: 베이지 미장
plaster-greige: 회베이지 미장
plaster-grey: 연회색 미장/회색 미장
plaster-char: 검은 거친 천장/먹색 미장/짙은 회색 미장
plaster-earth: 흙빛 미장/흙색 미장
plaster-terra: 테라코타 미장
plaster-apricot: 살구색 미장
plaster-green: 초록 미장
stone-wall: 자연석 벽/자연석/자연석 돌쌓기
stone-light: 밝은 석재 바닥
stone-dark: 검은 석재 욕실/짙은 욕실 석재/짙은 석재 바닥
stone-red: 붉은 석재
gravel: 자갈·콘크리트
brick: 붉은 벽돌 스크린/띄워 쌓은 벽돌
brick-old: 옛 벽돌
tile-terra: 붉은 바닥/테라코타 헤링본 타일
tile-grey: 회색 바닥 타일/밝은 바닥 타일
linen: 리넨/리넨 커튼
fabric-ivory: 아이보리 패브릭
fabric-red: 붉은 패브릭
fabric-pink: 분홍 패브릭
fabric-blue: 회청색 패브릭
fabric-grey: 회색 커튼
carpet-cream: 크림 카펫
carpet-yellow: 노란 카펫
carpet-terra: 테라코타 카펫
carpet-red: 붉은 카펫
leather: 검은 가죽
tatami: 다다미
metal-corr: 골판 금속/주름 패널
steel: 스테인리스/스테인리스 바/크롬 가구/브러시드 메탈/금속 천장/금속 펜던트
aluminium: 알루미늄/브러시드 알루미늄/곡면 금속판
zinc: 아연빛 금속 패널
metal-dark: 검은 금속 조명/검은 철제
brass: 황동·금빛 디테일
steel-blue: 파란 철골
glass-reed: 물결 유리·커튼/반투명 골판
glass-frost: 유리/곡면 유리/반투명 유리
glass-block: 유리블록
marble: 무늬 대리석
marble-green: 녹색 대리석
tile-cream: 크림 타일
tile-beige: 베이지 타일
tile-black: 검은 타일/검은 유광 타일
tile-ash: 회색 타일
tile-green: 초록 타일/초록 시멘트 타일
tile-yellow: 노란 타일형 마감/노란 타일
tile-pink: 분홍 타일/분홍 욕실 마감
tile-red: 붉은 세로 타일/붉은 욕실
tile-joint: 색 줄눈 흰 타일
tile-teal: 청록 바닥
tile-check: 파랑 체크 타일
mosaic-gold: 황금빛 모자이크
lacquer-red: 붉은 래커
lacquer-sky: 하늘빛 광택 래커
paint-yellow: 선명한 노랑/노란 곡선 프레임
paint-mustard: 머스터드 보
paint-orange: 주황 도장
paint-coral: 산호색 가구/산호색 상판
paint-pink: 분홍 도장 가구
paint-magenta: 자홍 도장
paint-red: 붉은 도장 문/원색 도장
paint-blue: 파랑 도장/파란 주방/파란 도장 패널
paint-navy: 남색 도장 패널
paint-sage: 세이지 그린
paint-lime: 연두 상판/연두 도장
paint-mint: 민트 선반
paint-olive: 올리브 곡면벽
top-char: 짙은 회색 상판
top-black: 검은 상판
top-white: 세라믹 상판
top-red: 적갈색 상판
floor-pale: 연한 바닥/연회색 바닥
null: 실내 식재/대형 식물/식물/주황 줄눈/검은 의자/벤트우드 의자/주황 의자/라탄 조명/잡지 표지/그림 미닫이/흰 조명 선반/간접조명/붉은 소품/빛 천장/적갈색 철물/종이 펜던트""".split("\n"):
    k, v = l.split(": ")
    for n in v.split("/"): MAT_TEX[n] = None if k == "null" else k


UA = ["curl", "-sfL", "-m", "90", "-A", "atelier-moodboard/1.0", "-o"]
def fetch(a):  # → {"color","normal","rough","height"}: file paths
    src, a = a.split(":")
    if src == "a":
        z = os.path.join(C, a + ".zip")
        if not os.path.exists(z): subprocess.run(UA + [z, f"https://ambientcg.com/get?file={a}_2K-JPG.zip"], check=True)
        r = {}
        with zipfile.ZipFile(z) as f:
            for k, n in dict(color="Color", normal="NormalGL", rough="Roughness", height="Displacement").items():
                e = f"{a}_2K-JPG_{n}.jpg"; o = os.path.join(C, e)
                if e not in f.namelist(): continue
                if not os.path.exists(o): open(o, "wb").write(f.read(e))
                r[k] = o
        return r
    j = os.path.join(C, a + ".json")
    if not os.path.exists(j): subprocess.run(UA + [j, "https://api.polyhaven.com/files/" + a], check=True)
    J, r = json.load(open(j)), {}
    for k, n in dict(color="Diffuse", normal="nor_gl", rough="Rough", height="Displacement").items():
        u = J.get(n, {}).get("2k", {}).get("jpg", {}).get("url")
        if not u: continue
        r[k] = os.path.join(C, f"{a}_2k_{k}.jpg")
        if not os.path.exists(r[k]): subprocess.run(UA + [r[k], u], check=True)
    return r
def hdri():
    f = os.path.join(C, "room.hdr")
    if not os.path.exists(f):
        j = json.loads(subprocess.run(["curl", "-sfL", "-A", "atelier-moodboard/1.0", "https://api.polyhaven.com/files/photo_studio_loft_hall"], capture_output=True, check=True).stdout)
        subprocess.run(UA + [f, j["hdri"]["2k"]["hdr"]["url"]], check=True)
    return f

def tint(a, h, vein):  # keep the scan's light and dark, take the colour from h
    L = a @ np.array([.299, .587, .114]); t = rgb(h)
    if vein: m = np.clip((L - np.percentile(L, 50)) / 150, 0, 1)[..., None]; return t * (.75 + .5 * (L / 255))[..., None] * (1 - m) + rgb("#C9D8CC") * m
    r = L / max(1, L.mean()); own = a / np.maximum(1, L)[..., None]; own = own / own.mean((0, 1))
    return t * (1 + (r - 1) * (1.7 if t.mean() < 85 else .85))[..., None] * (1 + (own - 1) * .3)
def part(f, share, mode="RGB"):  # the middle of the scan, wrapped where the plane reaches past it
    im = Image.open(f); im = Image.fromarray((np.asarray(im) / 257).astype("uint8")) if im.mode.startswith("I") else im
    a = np.asarray(im.convert(mode)); w = a.shape[0]; n = int(w * float(share) * EXT); i = (np.arange(n) + (w - n) // 2) % w
    return np.asarray(Image.fromarray(a[i][:, i % a.shape[1]]).resize((M, M), Image.LANCZOS), float)

Y, X = np.mgrid[0:M, 0:M] / M * EXT  # swatch widths; the picture shows about 1
def noise(seed, f, octaves=3):
    g = np.random.default_rng(seed); t = np.zeros((M, M)); amp = 1
    for k in range(octaves): t += amp * np.asarray(Image.fromarray(g.random((f * 2 ** k + 2,) * 2).astype("f")).resize((M, M), Image.BICUBIC)); amp *= .5
    return (t - t.mean()) / t.std()

def maps(r):  # one swatch → colour, roughness, height, metal mask, normal scan, material kind
    sd = zlib.crc32(r[0].encode())
    if r in SCAN:
        _, _, _, a, share, h, rel, opt = r; opt = opt.split(); f = fetch(a); c = part(f["color"], share)
        if h: c = tint(c, h, "vein" in opt)
        ro = part(f["rough"], share, "L") / 255 if "rough" in f else np.full((M, M), .5)
        ro = np.clip(ro * float(next((o[6:] for o in opt if o.startswith("rough=")), 1)), .04, 1)
        z = part(f["height"], share, "L") / 255 * float(rel) if "height" in f and float(rel) else np.zeros((M, M))
        if "fold" in opt: u = X + .05 * noise(sd, 2, 1) + .03 * Y; z = z + .055 * np.sin(u * 15) + .028 * np.sin(u * 26 + 1.3)
        if "bend" in opt: z = z - .12 * (X - EXT / 2) ** 2 + .0015 * noise(sd, 3, 2)
        return c, ro, z, float("metal" in opt), part(f["normal"], share) if "normal" in f else None, "cloth" if "fold" in opt or "carpet" in r[0] or "fabric" in r[0] else "solid"
    _, _, _, kind, h, h2 = r; g = np.random.default_rng(sd)
    if kind in ("reed", "frost"):
        z = .012 * np.abs(np.sin(X * np.pi * 17)) ** .8 if kind == "reed" else .0006 * noise(sd, 90, 1)
        return np.full((M, M, 3), 238.), np.full((M, M), .12 if kind == "reed" else .4), z, 0., None, "glass"
    n, jw, bev = dict(tile=(3.6, .012, .012), check=(3.6, .009, .01), mosaic=(13, .006, .005), panel=(1.25, .006, .012), block=(2.4, .03, .03))[kind]
    ox, oy = (.33, .21) if kind == "panel" else (.13, .17); u, v = (X + ox) * n, (Y + oy) * n; iu, iv = u.astype(int), v.astype(int); u, v = (u % 1) / n, (v % 1) / n; s = 1 / n
    # distance to the tile's edge, a hand-cut wobble included → rounded profile, tilt and a slightly uneven glaze
    wob = .0016 * noise(sd + 3, 24, 2) if kind in ("tile", "check") else 0
    d = np.minimum(np.minimum(u, s - u), np.minimum(v, s - v)) - jw / 2 + wob; on = d > 0; e = np.clip(d / bev, 0, 1); prof = np.sqrt(1 - (1 - e) ** 2)
    id_ = iu + 131 * iv; q = g.normal(size=(20000, 4))[id_]
    th = dict(tile=.016, check=.012, mosaic=.008, panel=.016, block=.03)[kind]; tl = dict(tile=.016, check=.008, mosaic=.1, panel=0, block=0)[kind]
    z = th * prof + (q[..., 0] * (u - s / 2) + q[..., 1] * (v - s / 2)) * tl
    if kind == "tile": z = z + .0011 * noise(sd, 9, 2)
    if kind == "check": z = z + .0005 * noise(sd, 9, 2)
    if kind == "panel": z = z + .00025 * noise(sd, 7, 2)
    if kind == "block": z = z + .006 * np.sin(u / s * 6 + 1.2 * np.sin(v / s * 5 + q[..., 2])) * np.clip(d / .05, 0, 1)
    z = np.where(on, z, -.002 + .0012 * noise(sd + 1, 160, 1))
    c = np.broadcast_to(rgb(h or "#EAF0EE"), (M, M, 3)) * (1 + dict(tile=.05, check=.02, mosaic=.14).get(kind, 0) * q[..., 3] )[..., None]
    if kind == "tile": c = c * (1 + .035 * noise(sd + 2, 6, 3))[..., None] * (.86 + .14 * np.clip(d / .02, 0, 1))[..., None]
    if kind in ("check", "mosaic"):
        alt = (iu + iv) % 2 == 1 if kind == "check" else q[..., 2] > .6; c = np.where(alt[..., None], rgb(h2) * (1 + .05 * q[..., 3])[..., None], c)
    j = dict(check="#C9C5BC", mosaic="#5F452A", panel="#1B1B1B", block="#DDDAD2").get(kind) or h2
    c = np.where(on[..., None], c, rgb(j) * (1 + .04 * noise(sd + 5, 200, 1))[..., None])
    ro = np.where(on, dict(tile=.1, check=.12, mosaic=.22, panel=.07, block=.03)[kind], .9)
    return c, ro, z, on * 1. if kind == "mosaic" else 0., None, ("block", on) if kind == "block" else "solid"

def scene():
    import bpy, math
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.device = "CPU"
    s.cycles.samples = 96; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .05; s.cycles.use_denoising = True; s.cycles.max_bounces = 8
    s.render.resolution_x = s.render.resolution_y = N; s.view_settings.view_transform = "Standard"; s.view_settings.exposure = EXPO; s.render.image_settings.file_format = "PNG"
    s.render.use_persistent_data = True
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = bpy.data.images.load(hdri())
    m = nt.nodes.new("ShaderNodeMapping"); t = nt.nodes.new("ShaderNodeTexCoord"); m.inputs["Rotation"].default_value = (math.radians(-60), 0, math.radians(40))
    nt.links.new(t.outputs["Generated"], m.inputs[0]); nt.links.new(m.outputs[0], e.inputs[0]); b = next(n for n in nt.nodes if n.type == "BACKGROUND"); nt.links.new(e.outputs[0], b.inputs[0]); b.inputs[1].default_value = .75
    for px in (-.33, .33):  # a tall window with two panes, upper left
        for py in (-.33, .33):
            L = bpy.data.lights.new("l", "AREA"); L.shape = "SQUARE"; L.size = .6; L.energy = 17; L.color = (1, .97, .92); o = bpy.data.objects.new("l", L); s.collection.objects.link(o)
            from mathutils import Vector, Matrix
            p = Vector((-1.5, 1.7, 1.55)); q = (-p).to_track_quat("-Z", "Y"); o.rotation_euler = q.to_euler(); o.location = p + q @ Vector((px, py, 0))
    cam = bpy.data.cameras.new("c"); cam.lens_unit = "FOV"; cam.angle = math.radians(30); o = bpy.data.objects.new("c", cam); s.collection.objects.link(o); s.camera = o
    a = math.radians(20); D = .5 / math.tan(math.radians(15)); o.location = (0, -D * math.sin(a), D * math.cos(a)); o.rotation_euler = (a, 0, 0)
    return s

def render(s, r):
    import bpy
    c, ro, z, me, nm, kind = maps(r); tmp = os.path.join(C, "tmp"); os.makedirs(tmp, exist_ok=True)
    def img(n, a, data=True):
        f = os.path.join(tmp, f"{r[0]}_{n}.png"); Image.fromarray(np.clip(a, 0, 255).astype("uint8")).save(f); i = bpy.data.images.load(f)
        if data: i.colorspace_settings.name = "Non-Color"
        return i
    # heightfield mesh
    K = 900; zz = np.asarray(Image.fromarray(z.astype("f")).resize((K, K), Image.BILINEAR)); g = np.linspace(0, 1, K); gx, gy = np.meshgrid(g, g)
    zz = zz - np.median(zz); v = np.stack([(gx - .5) * EXT, (.5 - gy) * EXT, zz], -1).reshape(-1, 3).astype("f"); i = np.arange(K * K).reshape(K, K)
    q = np.stack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]], -1).reshape(-1, 4)
    mesh = bpy.data.meshes.new("m"); mesh.vertices.add(K * K); mesh.vertices.foreach_set("co", v.ravel()); mesh.loops.add(q.size); mesh.loops.foreach_set("vertex_index", q.ravel().astype("i"))
    mesh.polygons.add(len(q)); mesh.polygons.foreach_set("loop_start", np.arange(0, q.size, 4, dtype="i")); mesh.update(calc_edges=True); mesh.polygons.foreach_set("use_smooth", np.ones(len(q), bool))
    uv = np.stack([gx, 1 - gy], -1).reshape(-1, 2)[q.ravel()].astype("f"); mesh.uv_layers.new().data.foreach_set("uv", uv.ravel())
    ob = bpy.data.objects.new("m", mesh); s.collection.objects.link(ob); extra = []
    mt = bpy.data.materials.new("m"); mt.use_nodes = True; nt = mt.node_tree; P = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); ln = nt.links.new
    def tex(i): t = nt.nodes.new("ShaderNodeTexImage"); t.image = i; t.interpolation = "Cubic"; return t.outputs[0]
    ln(tex(img("c", c, False)), P.inputs["Base Color"]); ln(tex(img("r", ro * 255)), P.inputs["Roughness"])
    if isinstance(me, np.ndarray): ln(tex(img("m", me * 255)), P.inputs["Metallic"])
    else: P.inputs["Metallic"].default_value = me
    if nm is not None: n = nt.nodes.new("ShaderNodeNormalMap"); n.inputs[0].default_value = .8; ln(tex(img("n", nm)), n.inputs[1]); ln(n.outputs[0], P.inputs["Normal"])
    if kind == "cloth": P.inputs["Sheen Weight"].default_value = .25; P.inputs["Sheen Roughness"].default_value = .4; P.inputs["Specular IOR Level"].default_value = .15
    glass = kind == "glass" or kind[0] == "block"
    if glass:  # a real room seen through it
        P.inputs["IOR"].default_value = 1.45
        if kind == "glass": P.inputs["Transmission Weight"].default_value = 1
        else: ln(tex(img("t", kind[1] * 255)), P.inputs["Transmission Weight"])
        bpy.ops.mesh.primitive_plane_add(size=3.4, location=(0, .25, -.55)); b = bpy.context.object; extra.append(b); bm = bpy.data.materials.new("b"); bm.use_nodes = True; bt = bm.node_tree; bt.nodes.clear()
        em = bt.nodes.new("ShaderNodeEmission"); o = bt.nodes.new("ShaderNodeOutputMaterial"); ti = bt.nodes.new("ShaderNodeTexImage"); ti.image = bpy.data.images.load(backdrop()); bt.links.new(ti.outputs[0], em.inputs[0]); em.inputs[1].default_value = 1.5; bt.links.new(em.outputs[0], o.inputs[0]); b.data.materials.append(bm)
    mesh.materials.append(mt); s.cycles.samples = 128 if glass else 64
    f = os.path.join(tmp, r[0] + ".png"); s.render.filepath = f; bpy.ops.render.render(write_still=True)
    for o in [ob] + extra: d = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d)
    for i in list(bpy.data.images):
        if i.filepath.startswith(tmp): bpy.data.images.remove(i)
    develop(f, r[0])

def develop(f, i):  # white balance and exposure, so that the white plaster (plaster-white) comes out neutral and bright; soft highlights
    x = (np.asarray(Image.open(f).convert("RGB"), float) / 255) ** 2.2 * np.array([1.32, 1.42, 1.62]); k = .72
    x = np.where(x > k, k + (1 - k) * np.tanh((x - k) / (1 - k) * .8), x) ** (1 / 2.2)
    Image.fromarray((np.clip(x, 0, 1) * 255).astype("uint8")).save(os.path.join(OUT, i + ".jpg"), quality=84, optimize=True, progressive=True)

def backdrop():  # a bright café (Poly Haven, CC0), for what glass lets through
    f = os.path.join(C, "cafe.png")
    if not os.path.exists(f): subprocess.run(UA + [f, "https://cdn.polyhaven.com/asset_img/primary/comfy_cafe.png?height=1000"], check=True)
    o = os.path.join(C, "back.png"); i = Image.open(f).convert("RGB"); w, h = i.size; i.crop((int(w * .43), int(h * .27), int(w * .43) + int(h * .5), int(h * .77))); i = i.resize((600, 600)).filter(ImageFilter.GaussianBlur(26)); Image.blend(i, Image.new("RGB", i.size, "#DCE3E0"), .35).save(o); return o

EXPO = 0.0
if __name__ == "__main__":
    want = sys.argv[2:] or ["new"]; allr = SCAN + MODEL
    todo = allr if want == ["all"] else [r for r in allr if not os.path.exists(os.path.join(OUT, r[0] + ".jpg"))] if want == ["new"] else [r for r in allr if r[0] in want]
    bad = []
    if want == ["develop"]:
        for r in allr: develop(os.path.join(C, "tmp", r[0] + ".png"), r[0])
    if todo:
        s = scene()
        for r in todo:
            try: render(s, r); print("rendered", r[0], flush=True)
            except Exception as e: bad.append(r[0]); print("FAILED", r[0], repr(e), flush=True)
    order = ["나무", "콘크리트 · 미장", "돌 · 벽돌", "타일", "패브릭 · 가죽", "금속 · 유리", "도장 · 상판"]
    link = lambda a: ("https://polyhaven.com/a/" if a[0] == "p" else "https://ambientcg.com/a/") + a[2:]
    T = sorted([{"id": r[0], "n": r[1], "g": r[2], "src": link(r[3])} for r in SCAN] + [{"id": r[0], "n": r[1], "g": r[2], "src": ""} for r in MODEL], key=lambda t: order.index(t["g"]))
    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    open(os.path.join(ROOT, "js/data-textures.js"), "w", encoding="utf8").write("// 무드보드 재질 샘플 (data/tx/<id>.jpg): 3D 렌더링. 생성: tools/build-textures.py. src = 표면으로 쓴 CC0 스캔, 없으면 형태까지 모델링한 재질\nwindow.TEXTURES = [\n" + ",\n".join(map(J, T)) +
        "\n];\n// 보드에 적힌 재료 이름 → 재질 샘플 id (null: 식물·의자·조명처럼 마감 재질이 아닌 것)\nwindow.MAT_TEX = {\n" + ",\n".join(f"{J(k)}:{J(v)}" for k, v in MAT_TEX.items()) + "\n};\n")
    print(len(T), "swatches", "FAILED: " + " ".join(bad) if bad else "ok"); sys.exit(1 if bad else 0)
