# Material swatches for the moodboards → data/tx/<id>.jpg + js/data-textures.js
#   python3 tools/build-textures.py <cache-dir>
# Photos: Poly Haven texture maps (CC0, free to host). The normal map adds side light so the surface reads. Metals, glass, lacquer, marble and
# glazed tiles are not in Poly Haven in the needed colours and are drawn here (src "").
# MAT_TEX says which swatch stands for each material name used on a board; null = not a surface material (plants, chairs, lamps).
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); C = sys.argv[1]; os.makedirs(C, exist_ok=True)
OUT = os.path.join(ROOT, "data/tx"); os.makedirs(OUT, exist_ok=True); N = 420
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

# id, name, group, Poly Haven asset, share of the map shown, tint ("" = own colour), relief
PH = [l.split("|") for l in """oak|오크|나무|oak_veneer_01|.8||.6
oak-light|밝은 원목|나무|oak_veneer_01|.8|#D9BE97|.6
ash|물푸레|나무|ash_veneer|.8|#CDB594|.6
walnut|월넛|나무|walnut_veneer|.8|#6E4A32|.6
wood-dark|짙은 원목|나무|black_walnut_veneer_01|.8|#4A3125|.6
wood-red|붉은 원목|나무|sapele_veneer|.8|#8E4526|.6
wood-brown|적갈색 원목|나무|teak_veneer|.8|#9A5B34|.6
wood-black|검은 착색 목재|나무|flamed_black_veneer|.8|#2C2927|.8
wood-burgundy|버건디 착색 목재|나무|oak_veneer_01|.8|#5E1F2A|.6
plywood|합판|나무|plywood|.8|#D6B587|.5
plywood-yellow|노란빛 합판|나무|plywood|.8|#D9A95A|.5
slats|세로결 목재|나무|synthetic_wood|.5|#B98A58|1
timber|원목 판재|나무|hinoki_planks|.6|#C99F6C|.8
floor-wood|원목 마루|나무|oak_wood_planks|.7||.6
floor-light|밝은 마루|나무|laminate_floor_02|.7|#D8C09C|.5
parquet|쪽모이 마루|나무|rectangular_parquet|.6|#B07A45|.6
concrete|노출 콘크리트|콘크리트 · 미장|concrete_wall_008|.7|#A9A69F|.9
concrete-rough|거친 콘크리트|콘크리트 · 미장|rough_concrete|.6|#96938C|1
concrete-light|밝은 콘크리트|콘크리트 · 미장|concrete_wall_008|.7|#CFCBC2|.7
concrete-board|나뭇결 콘크리트|콘크리트 · 미장|wood_textured_concrete|.6|#A6A29A|1
plaster-white|흰 회벽|콘크리트 · 미장|white_stucco|.5|#EFECE5|.9
plaster-cream|크림 미장|콘크리트 · 미장|beige_wall_001|.6|#E9DDC6|1
plaster-beige|베이지 미장|콘크리트 · 미장|plastered_wall|.6|#D3BFA3|1
plaster-greige|회베이지 미장|콘크리트 · 미장|clay_plaster|.6|#BDB1A2|.7
plaster-grey|회색 미장|콘크리트 · 미장|grey_plaster|.7|#A8A6A1|.8
plaster-char|먹색 미장|콘크리트 · 미장|grey_plaster|.7|#45454A|.8
plaster-earth|흙빛 미장|콘크리트 · 미장|clay_plaster|.6|#A9825E|.8
plaster-terra|테라코타 미장|콘크리트 · 미장|patterned_clay_plaster|.6|#BE7450|.8
plaster-apricot|살구색 미장|콘크리트 · 미장|patterned_clay_plaster|.6|#E3B08C|.7
plaster-green|초록 미장|콘크리트 · 미장|clay_plaster|.6|#5F7A5A|.7
stone-wall|자연석 쌓기|돌 · 벽돌|stacked_stone_wall|.6|#A39A89|1
stone-light|밝은 석재|돌 · 벽돌|marble_01|.6|#DCD1BE|.6
stone-dark|짙은 석재|돌 · 벽돌|slate_floor|.5|#45464A|.9
stone-red|붉은 석재|돌 · 벽돌|granite_tile_03|.4|#94493A|.7
gravel|자갈|돌 · 벽돌|clean_pebbles|.5|#A8A196|1
terrazzo|테라조|돌 · 벽돌|terrazzo_tiles|.4|#D8D0C4|.4
brick|붉은 벽돌|돌 · 벽돌|red_brick|.5||1
brick-old|옛 벽돌|돌 · 벽돌|brick_wall_001|.5||1
tile-terra|테라코타 타일|타일|terracotta_floor_tiles|.5|#B5653F|.8
tile-grey|회색 바닥 타일|타일|granite_tile|.6|#A5A5A2|.6
tile-long|긴 흰 타일|타일|long_white_tiles|.35||1
linen|리넨|패브릭 · 가죽|rough_linen|.35|#D9CDB8|1
fabric-ivory|아이보리 패브릭|패브릭 · 가죽|curly_teddy_natural|.5|#EADFCB|1
fabric-red|붉은 패브릭|패브릭 · 가죽|velour_velvet|.5|#8F2A2A|1
fabric-pink|분홍 패브릭|패브릭 · 가죽|velour_velvet|.5|#D9A3A0|1
fabric-blue|회청색 패브릭|패브릭 · 가죽|rough_linen|.35|#6F8496|1
fabric-grey|회색 패브릭|패브릭 · 가죽|rough_linen|.35|#A3A19D|1
carpet-cream|크림 카펫|패브릭 · 가죽|dirty_carpet|.4|#DDD0B9|.45
carpet-yellow|노란 카펫|패브릭 · 가죽|dirty_carpet|.4|#C2944A|.45
carpet-terra|테라코타 카펫|패브릭 · 가죽|dirty_carpet|.4|#B2583A|.45
carpet-red|붉은 카펫|패브릭 · 가죽|dirty_carpet|.4|#8E2B2B|.45
leather|검은 가죽|패브릭 · 가죽|brown_leather|.4|#2B2826|1
tatami|다다미|패브릭 · 가죽|tatami_mat_borderless|.4||1
metal-corr|골판 금속|금속 · 유리|corrugated_iron|.4|#B4B7B9|1""".split("\n")]

# drawn: id, name, group, kind, colour, (second colour)
DRAW = [l.split("|") for l in """steel|스테인리스|금속 · 유리|brushed|#B9BBBC
aluminium|브러시드 알루미늄|금속 · 유리|brushed|#CDCFD0
zinc|아연빛 금속|금속 · 유리|brushed|#9DA3A6
metal-dark|검은 금속|금속 · 유리|brushed|#33322F
brass|황동|금속 · 유리|brushed|#BF9650
steel-blue|파란 도장 철|금속 · 유리|lacquer|#2F5E9E
glass-reed|물결 유리|금속 · 유리|reed|#CFDAD6
glass-frost|반투명 유리|금속 · 유리|frost|#DCE6E6
glass-block|유리블록|금속 · 유리|block|#C6D8D6
marble|무늬 대리석|돌 · 벽돌|marble|#ECE8E1|#77736E
marble-green|녹색 대리석|돌 · 벽돌|marble|#2F5143|#B9CDBD
tile-white|흰 타일|타일|tile|#EFEDE7|#B9B3A8
tile-cream|크림 타일|타일|tile|#E6D9BE|#F4EEE2
tile-beige|베이지 타일|타일|tile|#D2BD9E|#EDE4D5
tile-black|검은 유광 타일|타일|tile|#232426|#4B4B4B
tile-ash|회색 타일|타일|tile|#A7A8A5|#DAD9D4
tile-green|초록 타일|타일|tile|#4E7A5F|#DDE2D6
tile-yellow|노란 타일|타일|tile|#E3BC3F|#C9622A
tile-pink|분홍 타일|타일|tile|#DDA6A0|#F1E6DF
tile-red|붉은 타일|타일|tile|#A03F2C|#D8B9A4
tile-joint|색 줄눈 흰 타일|타일|tile|#F1EFEA|#C8503C
tile-teal|청록 타일|타일|tile|#1F7480|#A9C9C9
tile-check|파랑 체크 타일|타일|check|#35619E|#EFEDE6
mosaic-gold|황금빛 모자이크|타일|mosaic|#C79A45|#8C5F2B
lacquer-red|붉은 래커|도장 · 상판|lacquer|#A3262A
lacquer-sky|하늘빛 래커|도장 · 상판|lacquer|#9CC4D8
paint-yellow|노란 도장|도장 · 상판|paint|#E4B92F
paint-mustard|머스터드 도장|도장 · 상판|paint|#C1912F
paint-orange|주황 도장|도장 · 상판|paint|#D26A2E
paint-coral|산호색 도장|도장 · 상판|paint|#E58A73
paint-pink|분홍 도장|도장 · 상판|paint|#DFA3A6
paint-magenta|자홍 도장|도장 · 상판|paint|#A82C6E
paint-red|붉은 도장|도장 · 상판|paint|#A83A26
paint-blue|파란 도장|도장 · 상판|paint|#1F6BB3
paint-navy|남색 도장|도장 · 상판|paint|#22355E
paint-sage|세이지 그린 도장|도장 · 상판|paint|#A3AF92
paint-lime|연두 도장|도장 · 상판|paint|#B4C46B
paint-mint|민트 도장|도장 · 상판|paint|#A9D2BF
paint-olive|올리브 도장|도장 · 상판|paint|#77753F
top-char|짙은 회색 상판|도장 · 상판|top|#4A4B4D
top-black|검은 상판|도장 · 상판|top|#262626
top-white|세라믹 상판|도장 · 상판|top|#E4DFD6
top-red|적갈색 상판|도장 · 상판|top|#7C3B2A
floor-pale|연한 바닥|도장 · 상판|top|#D6D2C9""".split("\n")]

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

def fetch(a, m):
    f = os.path.join(C, f"{a}_{m}.jpg")
    if not os.path.exists(f):
        j = os.path.join(C, a + ".json")
        if not os.path.exists(j): subprocess.run(["curl", "-sf", "-m", "30", "-A", "atelier-moodboard/1.0", "-o", j, "https://api.polyhaven.com/files/" + a])
        u = json.load(open(j)).get({"diff": "Diffuse", "nor": "nor_gl"}[m], {}).get("1k", {}).get("jpg", {}).get("url")
        if not u: return None
        subprocess.run(["curl", "-sf", "-m", "40", "-A", "atelier-moodboard/1.0", "-o", f, u])
    return f

def tint(a, h, keep=.9):  # keep the surface's light and dark, take its colour from h
    L = a @ np.array([.299, .587, .114]); r = L / max(1, L.mean()); own = a / np.maximum(1, L)[..., None]; own = own / own.mean((0, 1))
    return rgb(h) * (1 + (r - 1) * keep)[..., None] * (1 + (own - 1) * .35)

def photo(r):
    i, _, _, a, share, h, rel = r
    d, n = fetch(a, "diff"), fetch(a, "nor"); im = Image.open(d).convert("RGB"); w = im.width; s = int(w * float(share)); o = (w - s) // 2
    x = np.asarray(im.crop((o, o, o + s, o + s)).resize((N, N), Image.LANCZOS), float)
    if h: x = tint(x, h, .55 if a == "dirty_carpet" else .9)
    if n:
        q = np.asarray(Image.open(n).convert("RGB").crop((o, o, o + s, o + s)).resize((N, N), Image.LANCZOS), float) / 127.5 - 1
        x = x * (1 + float(rel) * (.85 * (-q[..., 0] * .7 + q[..., 1] * .7)))[..., None]  # light from the upper left
    return x

Y, X = np.mgrid[0:N, 0:N] / N
def noise(seed, sx, sy, octaves=4):
    g = np.random.default_rng(seed); t = np.zeros((N, N)); amp = 1
    for k in range(octaves):
        m = g.random((max(2, int(sy * 2 ** k)) + 1, max(2, int(sx * 2 ** k)) + 1)); t += amp * np.asarray(Image.fromarray(m.astype("f")).resize((N, N), Image.BICUBIC)); amp *= .5
    return (t - t.mean()) / t.std()
def grid(n, m, joint):  # tiles: joint mask, tile number, position in the tile
    u, v = X * n % 1, Y * m % 1; j = (np.minimum(u, 1 - u) < joint * n / 2) | (np.minimum(v, 1 - v) < joint * m / 2)
    return j, (X * n).astype(int) + 97 * (Y * m).astype(int), u, v
def draw(r):
    i, _, _, kind, h, *more = r; c = rgb(h); sd = sum(map(ord, i)); g = np.random.default_rng(sd); one = np.ones((N, N))
    if kind == "brushed": f = 1 + .035 * noise(sd, 3, 210, 1) + .02 * noise(sd + 1, 12, 200, 1) + .16 * np.sin((X * .8 + Y * .35) * 5.2 + .6)
    elif kind == "lacquer": f = 1 + .02 * noise(sd, 2, 2, 2) + .42 * np.exp(-((X * .9 + Y * .5 - .42) / .13) ** 2) - .16 * Y
    elif kind == "paint": f = 1 + .018 * noise(sd, 60, 60, 3) + .012 * noise(sd + 1, 2, 2, 3) + .07 * (.5 - X * .5 - Y * .5)
    elif kind == "top": f = 1 + .03 * noise(sd, 130, 130, 2) + .02 * noise(sd + 1, 4, 4, 4) + .08 * (.5 - X * .5 - Y * .5)
    elif kind == "reed": u = X * 13 % 1; f = 1 + .22 * np.sin(u * np.pi * 2 + .5) - .25 * (u < .05) + .06 * noise(sd, 2, 3, 2)
    elif kind == "frost": f = 1 + .06 * noise(sd, 2, 2, 3) + .015 * noise(sd + 1, 150, 150, 1) + .1 * (.5 - Y)
    elif kind == "marble":
        w = noise(sd, 2, 2, 5); v = np.abs(np.sin((X * 1.6 + Y * 2.3 + .33 * w) * 3.1)); w2 = noise(sd + 7, 3, 3, 5); v2 = np.abs(np.sin((X * 3 - Y * 1.7 + .3 * w2) * 3.4))
        m = np.clip(np.exp(-v * 16) * .8 + np.exp(-v2 * 32) * .45 + .06 * (w > 0) * w, 0, 1)[..., None]
        return c * (1 - m) + rgb(more[0]) * m
    else:
        n, m, jw = {"tile": (4, 4, .012), "check": (4, 4, .008), "mosaic": (14, 14, .012), "block": (3, 3, .03)}[kind]
        j, t, u, v = grid(n, m, jw); var = g.normal(0, .035 if kind != "mosaic" else .16, 100000)[t]
        f = 1 + var + .05 * noise(sd, 5, 5, 2) + .16 * np.exp(-((u + v - .55) / .16) ** 2) * (kind != "mosaic") - .1 * ((u > .93) | (v > .93)) + .1 * ((u < .06) | (v < .06))
        if kind == "block": f = f + .12 * np.sin(u * 9 + 2 * np.sin(v * 7)) ; j2 = rgb("#EEF0EC")
        else: j2 = rgb(more[0])
        x = c * f[..., None]
        if kind == "check": odd = ((X * n).astype(int) + (Y * m).astype(int)) % 2 == 1; x[odd] = (rgb(more[0]) * f[..., None])[odd]; j2 = rgb("#CFCBC2")
        if kind == "mosaic": pick = g.random(100000)[t] < .3; x[pick] = (rgb(more[0]) * f[..., None])[pick]; j2 = rgb("#6B4E2A")
        x[j] = j2; return x
    return c * (f * one)[..., None]

def save(r, fn):
    try: x = fn(r)
    except Exception as e: print("FAILED", r[0], e); return False
    Image.fromarray(np.clip(x, 0, 255).astype("uint8")).filter(ImageFilter.UnsharpMask(1, 40, 2)).save(os.path.join(OUT, r[0] + ".jpg"), quality=80, optimize=True, progressive=True); return True

if __name__ == "__main__":
    with ThreadPoolExecutor(8) as ex: list(ex.map(lambda a: (fetch(a, "diff"), fetch(a, "nor")), sorted({r[3] for r in PH})))
    ok = all([save(r, photo) for r in PH] + [save(r, draw) for r in DRAW])
    order = ["나무", "콘크리트 · 미장", "돌 · 벽돌", "타일", "패브릭 · 가죽", "금속 · 유리", "도장 · 상판"]
    T = sorted([{"id": r[0], "n": r[1], "g": r[2], "src": "https://polyhaven.com/a/" + r[3]} for r in PH] + [{"id": r[0], "n": r[1], "g": r[2], "src": ""} for r in DRAW], key=lambda t: order.index(t["g"]))
    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    open(os.path.join(ROOT, "js/data-textures.js"), "w", encoding="utf8").write("// 무드보드 재질 샘플 (data/tx/<id>.jpg). 생성: tools/build-textures.py. src가 있으면 Poly Haven(CC0) 질감 사진, 없으면 직접 그린 샘플\nwindow.TEXTURES = [\n" + ",\n".join(map(J, T)) +
        "\n];\n// 보드에 적힌 재료 이름 → 재질 샘플 id (null: 식물·의자·조명처럼 마감 재질이 아닌 것)\nwindow.MAT_TEX = {\n" + ",\n".join(f"{J(k)}:{J(v)}" for k, v in MAT_TEX.items()) + "\n};\n")
    print(len(T), "swatches", "ok" if ok else "with failures"); sys.exit(0 if ok else 1)
