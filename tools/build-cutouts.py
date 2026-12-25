# Collage pieces for the moodboards → data/cut/<id>.webp (transparent) + data/cut/ground-<id>.jpg + js/data-cutouts.js
#   v/bin/python tools/build-cutouts.py <cache-dir> [new | all | develop | id …]      (same venv and cache as tools/build-textures.py)
# One physical sample per material of build-textures.py, seen from straight above in low sun from the upper left: boards and slabs with an
# edge, sheets of tiles, bent metal, simulated cloth, a hide. Plus botanicals, small objects, a frayed fabric chip (tinted in the page)
# and grounds. The page adds the shadows (css .k-m), so pieces can be moved freely.
import importlib.util, json, math, os, sys, zlib
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sp = importlib.util.spec_from_file_location("bt", os.path.join(HERE, "build-textures.py")); B = importlib.util.module_from_spec(sp); sp.loader.exec_module(B)
CUT = os.path.join(B.ROOT, "data/cut"); os.makedirs(CUT, exist_ok=True); TMP = os.path.join(B.C, "cut"); os.makedirs(TMP, exist_ok=True)
M, X, Y, EXT = B.M, B.X - B.EXT / 2, B.Y - B.EXT / 2, B.EXT; R = 800
ROW = {r[0]: r for r in B.SCAN + B.MODEL}
GAIN = np.array([.99, 1.04, 1.17])

def shape(i):  # → name, width, height (1 = the picture)
    if i == "slats": return "slats", .66, .94
    if i.startswith(("fabric", "cloth-")) and i != "fabric-ivory" or i == "linen": return "cloth", .8, .94
    if i.startswith("carpet") or i in ("fabric-ivory", "rattan"): return "soft", .84, .74
    if i == "leather": return "hide", .9, .9
    if i in ("terrazzo", "brass", "travertine", "gravel"): return "round", .84, .84
    if i in ("tile-check", "mosaic-gold") or i.startswith("tile-") and ROW[i] in B.MODEL: return "tiles", 0, 0
    if i.startswith(("paint", "lacquer")) or i == "steel-blue": return "door", .74, .78
    if i in ("steel", "aluminium", "zinc", "metal-dark"): return "sheet", .6, .94
    if i.startswith(("marble", "stone", "top", "floor-pale", "tile")): return "slab", .78, .9
    if i.startswith(("concrete", "plaster", "brick")): return "slab", .84, .76
    if i.startswith("glass"): return "glass", .66, .9
    return "slab", .62, .94

def rect(w, h, r=.006): q = np.maximum(np.abs(X) - w / 2 + r, 0), np.maximum(np.abs(Y) - h / 2 + r, 0); return r - np.hypot(*q) + np.minimum(np.maximum(np.abs(X) - w / 2 + r, np.abs(Y) - h / 2 + r), 0) * -1
roll = lambda d, b: np.sqrt(np.clip(1 - (1 - np.clip(d / b, 0, 1)) ** 2, 0, 1))
def outline(sd, rad, wob):  # irregular closed outline → signed distance (approx.)
    g = np.random.default_rng(sd); t = np.arctan2(Y, X); r = np.full_like(X, rad)
    for k in range(2, 13): r = r + wob * g.normal() / k ** .8 * np.cos(k * t + g.random() * 7)
    return r - np.hypot(X, Y) + wob * .05 * B.noise(sd, 18, 3)

def flat(i):  # heightfield piece → colour, roughness, height, metal, normal scan, kind, signed distance to the outline
    r, (sh, w, h) = ROW[i], shape(i); sd = zlib.crc32(i.encode())
    if sh == "slats":
        c, ro, _, _, nm, _ = B.maps([*"w w w".split(), "p:walnut_veneer", ".8", "#8A5A36", "0", ""] if 0 else ROW["walnut"]); c = B.tint(c, "#93643E", False); n = 9; s = w / n; u = ((X + w / 2) / s) % 1 * s; e = np.minimum(u, s * .74 - u)
        k = ((X + w / 2) / s).astype(int); q = np.random.default_rng(3).normal(size=64)[k % 64]; on = e > 0; z = np.where(on, .05 * roll(e, .006), 0)
        c = np.where(on[..., None], c * (1 + .09 * q)[..., None], 14); return c, np.where(on, ro, .95), z, 0., nm, "solid", rect(w, h)
    if sh == "tiles":
        n, nx, ny = {"tile-check": (4, 3, 4), "mosaic-gold": (13, 10, 12)}.get(i, (4, 3, 4)); g = np.random.default_rng(sd); mo = i == "mosaic-gold"; s = 1 / n * (.92 if not mo else 1); jw = .006 if mo else .011
        px, py = X + nx * s / 2, Y + ny * s / 2; iu, iv = np.floor(px / s).astype(int), np.floor(py / s).astype(int); u, v = px - iu * s, py - iv * s
        d = np.minimum(np.minimum(u, s - u), np.minimum(v, s - v)) - jw / 2 + (0 if mo else .0014 * B.noise(sd + 3, 24, 2)); q = g.normal(size=(4096, 4))[(iu + 9) * 31 + iv + 9]
        ins = (iu >= 0) & (iu < nx) & (iv >= 0) & (iv < ny); z = .02 * roll(d, .012 if not mo else .005) + (q[..., 0] * (u - s / 2) + q[..., 1] * (v - s / 2)) * (.09 if mo else .012) + (.0009 * B.noise(sd, 9, 2) if not mo else 0)
        h1, h2 = B.rgb(r[4]), B.rgb(r[5]); c = np.broadcast_to(h1, (M, M, 3)) * (1 + (.14 if mo else .045) * q[..., 3])[..., None]
        if not mo: c = c * (1 + .03 * B.noise(sd + 2, 6, 3))[..., None] * (.84 + .16 * np.clip(d / .02, 0, 1))[..., None]
        if i == "tile-check": c = np.where(((iu + iv) % 2 == 1)[..., None], h2 * (1 + .03 * q[..., 3])[..., None], c)
        if mo: c = np.where((q[..., 2] > .6)[..., None], h2 * (1 + .1 * q[..., 3])[..., None], c)
        j = B.rgb("#C9C5BC" if i == "tile-check" else "#5F452A" if mo else r[5]); on = d > 0; c = np.where(on[..., None], c, j * (1 + .05 * B.noise(sd + 5, 200, 1))[..., None])
        return c, np.where(on, .22 if mo else .1, .9), np.where(on, z, .004), on * .45 if mo else 0., None, "solid", np.where(ins, np.where(on, .02, rect(nx * s - jw, ny * s - jw)), -1)
    if sh == "cloth":  # laid flat on one side, swept into long folds that fan out from a corner on the other
        r = [*r[:7], ""]; B.SCAN.append(r); c, ro, z, me, nm, _ = B.maps(r); B.SCAN.pop(); g = np.random.default_rng(sd % 997); sg = 1 if sd % 2 else -1; x = X * sg
        px, py = -.30 + .04 * g.normal(), -.95; t = np.arctan2(x - px, Y - py); rr = np.hypot(x - px, Y - py); t = t + .035 * np.sin(rr * 5 + g.random() * 6) + .012 * B.noise(sd, 3, 2)
        amp = np.clip((t + .02) / .30, 0, 1) ** 1.2 * np.clip((rr - .35) / .7, 0, 1.25); ph = t * 21 + 1.1 * np.sin(t * 9 + 1) + g.random() * 6; rid = (.5 + .5 * np.sin(ph + .55 * np.sin(ph))) ** 1.5; rid2 = (.5 + .5 * np.sin(ph * 1.9 + 2)) ** 2
        zf = amp * (.085 * rid + .022 * rid2) + .004 * B.noise(sd + 1, 4, 2)
        d = np.minimum(np.minimum(x + .42, .40 + .035 * amp * np.sin(ph + 1) - .10 * np.clip(-Y, 0, 1) - x), np.minimum(Y + .47, .45 + .05 * amp * np.sin(ph) - Y)) + .0012 * B.noise(sd + 4, 120, 1)
        return c * (1 - .28 * amp * (1 - rid) ** 3)[..., None], ro, z + zf + .01 * roll(d, .008), me, nm, "cloth", d
    if sh == "door":  # boards with V-grooves, painted
        g = np.random.default_rng(sd); c = np.broadcast_to(B.rgb(r[5] if r in B.SCAN else r[4]), (M, M, 3)) * 1.; gl = i.startswith(("lac", "steel")); n = 2 if gl else 3; s = w / n
        u = np.abs(((X + w / 2) / s + .5) % 1 - .5) * s; inn = np.abs(X) < w / 2 - s / 2; z = -.012 * np.exp(-(u / .0035) ** 2) * inn + (.00035 if gl else .00025) * B.noise(sd, 7 if gl else 40, 2 if gl else 3); c = c * np.where(inn, 1 - .5 * np.exp(-(u / .003) ** 2), 1)[..., None]
        d = rect(w, h); return c, np.full((M, M), .12 if gl else .42), z + .02 * roll(d, .006), 0., None, "solid", d
    if sh == "glass":
        d = rect(w, h); k = i.split("-")[1]
        if k == "block":
            c, ro, z, me, nm, kd = B.maps(r); s = 1 / 2.4; ox, oy = .13, .17; w2 = 2 * s - .03; cx, cy = (np.floor((.8 + ox) / s) + 0) * s - ox - .8, (np.floor((.8 + oy) / s)) * s - oy - .8; q = np.maximum(np.abs(X - cx) - w2 / 2, np.abs(Y - cy) - w2 / 2); return c, ro, z, me, nm, kd, -q
        z = {"reed": .022 * np.abs(np.sin(X * np.pi * 17)) ** .7}.get(k, .0007 * B.noise(sd, 90, 1)); return np.full((M, M, 3), 236.), np.full((M, M), .1 if k == "reed" else .38), z + .02 * roll(d, .012), 0., None, "glass", d
    c, ro, z, me, nm, kind = B.maps(r)
    if sh == "sheet": z = z + .055 * np.sin(Y * 5.2 + .7 + X * .9) + .02 * np.sin(Y * 11 + 2 - X); return c, ro, z, me, nm, kind, rect(w, h, .012)
    if sh == "hide": d = np.minimum(outline(23, .47, .055), np.minimum(X + .36, .40 - Y)); return c, ro, z + .016 * B.noise(sd, 3, 2) * np.clip(d / .1, 0, 1) + .008 * roll(d, .01), me, nm, "solid", d
    if i == "brass": me = .55; c = c * 1.25
    if sh == "round": d = outline(5, w / 2 - .02, .02) if i == "gravel" else w / 2 - np.hypot(X, Y); return c, ro, z + (0 if i == "gravel" else .02 * roll(d, .007)), me, nm, kind, d
    if sh == "soft": d = rect(w, h, .012) + .0035 * B.noise(sd, 110, 1); return c, ro, z * 1.4 + .035 * roll(d, .03), me, nm, kind, d
    rough = .004 if i.startswith(("brick", "stone-wall", "concrete-rough")) else .0012 if i.startswith(("concrete", "plaster")) else 0
    d = rect(w, h, .004) + rough * B.noise(sd, 50, 2); return c, ro, z + .02 * roll(d, .006), me, nm, kind, d

def scene():
    import bpy
    s = B.scene()
    for o in [o for o in s.collection.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)
    L = bpy.data.lights.new("sun", "SUN"); L.energy = 4.2; L.angle = math.radians(4); L.color = (1, .96, .9); o = bpy.data.objects.new("sun", L); s.collection.objects.link(o)
    from mathutils import Vector
    o.rotation_euler = (-Vector((-1, 1.05, 1.15))).to_track_quat("-Z", "Y").to_euler()
    next(n for n in s.world.node_tree.nodes if n.type == "BACKGROUND").inputs[1].default_value = .8
    s.camera.data.type = "ORTHO"; s.camera.data.ortho_scale = 1; s.camera.location = (0, 0, 4); s.camera.rotation_euler = (0, 0, 0)
    s.render.resolution_x = s.render.resolution_y = R; s.render.film_transparent = True; s.render.image_settings.color_mode = "RGBA"; s.cycles.samples = 24; s.cycles.adaptive_threshold = .08; s.cycles.max_bounces = 5; s.cycles.denoising_quality = "BALANCED"; s.cycles.denoising_prefilter = "FAST"
    return s

def principled(name="m"):
    import bpy
    mt = bpy.data.materials.new(name); mt.use_nodes = True; return mt, mt.node_tree, next(n for n in mt.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
def image(i, n, a, data=True):
    import bpy
    f = os.path.join(TMP, f"{i}_{n}.png"); Image.fromarray(np.clip(a, 0, 255).astype("uint8")).save(f); im = bpy.data.images.load(f)
    if data: im.colorspace_settings.name = "Non-Color"
    return im
def tex(nt, im): t = nt.nodes.new("ShaderNodeTexImage"); t.image = im; t.interpolation = "Cubic"; return t.outputs[0]
def shoot(s, i): import bpy; s.render.filepath = os.path.join(TMP, i + ".png"); bpy.ops.render.render(write_still=True)
def clear(s):
    import bpy
    for o in [o for o in s.collection.all_objects if o.type in ("MESH", "CURVE")]: bpy.data.objects.remove(o)
    for col in (bpy.data.meshes, bpy.data.curves, bpy.data.materials):
        for d in list(col):
            if not d.users: col.remove(d)
    for im in list(bpy.data.images):
        if im.filepath.startswith(TMP): bpy.data.images.remove(im)

def material(i, m):  # scan maps → material
    c, ro, _, me, nm, kind = m; mt, nt, P = principled(); ln = nt.links.new
    ln(tex(nt, image(i, "c", c, False)), P.inputs["Base Color"]); ln(tex(nt, image(i, "r", ro * 255)), P.inputs["Roughness"])
    if isinstance(me, np.ndarray): ln(tex(nt, image(i, "m", me * 255)), P.inputs["Metallic"])
    else: P.inputs["Metallic"].default_value = me
    if nm is not None: n = nt.nodes.new("ShaderNodeNormalMap"); ln(tex(nt, image(i, "n", nm)), n.inputs[1]); ln(n.outputs[0], P.inputs["Normal"])
    if kind == "cloth": P.inputs["Sheen Weight"].default_value = .04; P.inputs["Specular IOR Level"].default_value = .15
    return mt, nt, P

def field(s, i, m, z):  # heightfield mesh
    import bpy
    K = 900; zz = np.asarray(Image.fromarray(z.astype("f")).resize((K, K), Image.BILINEAR)); g = np.linspace(0, 1, K); gx, gy = np.meshgrid(g, g); v = np.stack([(gx - .5) * EXT, (.5 - gy) * EXT, zz], -1).reshape(-1, 3).astype("f"); n = np.arange(K * K).reshape(K, K)
    q = np.stack([n[1:, :-1], n[1:, 1:], n[:-1, 1:], n[:-1, :-1]], -1).reshape(-1, 4); me = bpy.data.meshes.new("f"); me.vertices.add(K * K); me.vertices.foreach_set("co", v.ravel()); me.loops.add(q.size); me.loops.foreach_set("vertex_index", q.ravel().astype("i"))
    me.polygons.add(len(q)); me.polygons.foreach_set("loop_start", np.arange(0, q.size, 4, dtype="i")); me.update(calc_edges=True); me.polygons.foreach_set("use_smooth", np.ones(len(q), bool)); me.uv_layers.new().data.foreach_set("uv", np.stack([gx, 1 - gy], -1).reshape(-1, 2)[q.ravel()].astype("f").ravel())
    o = bpy.data.objects.new("f", me); s.collection.objects.link(o); me.materials.append(m); return o

# ── botanicals
def tube(s, pts, r0, r1, m):
    import bpy
    c = bpy.data.curves.new("t", "CURVE"); c.dimensions = "3D"; c.bevel_depth = 1; c.bevel_resolution = 3; sp = c.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for k, p in enumerate(pts): sp.points[k].co = (*p, 1); sp.points[k].radius = r0 + (r1 - r0) * k / (len(pts) - 1)
    o = bpy.data.objects.new("t", c); s.collection.objects.link(o); c.materials.append(m)
def leafmat(h, var=.25, trans=.25):
    import bpy
    mt, nt, P = principled("leaf"); c = (B.rgb(h) / 255) ** 2.2; info = nt.nodes.new("ShaderNodeObjectInfo"); hs = nt.nodes.new("ShaderNodeHueSaturation"); mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs[3].default_value = 1 - var * 1.6; mr.inputs[4].default_value = 1 + var * 1.8
    hs.inputs["Color"].default_value = (*c, 1); nt.links.new(info.outputs["Random"], mr.inputs[0]); nt.links.new(mr.outputs[0], hs.inputs["Value"]); no = nt.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 55; mx = nt.nodes.new("ShaderNodeMixRGB"); mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = .5
    nt.links.new(hs.outputs[0], mx.inputs[1]); nt.links.new(no.outputs[0], mx.inputs[2]); br = nt.nodes.new("ShaderNodeBrightContrast"); br.inputs[1].default_value = .02; nt.links.new(mx.outputs[0], br.inputs[0]); nt.links.new(br.outputs[0], P.inputs["Base Color"]); P.inputs["Roughness"].default_value = .48
    P.inputs["Subsurface Weight"].default_value = trans; P.inputs["Subsurface Radius"].default_value = (.02, .012, .008); return mt
def leafmesh(w, l, cup, point):  # leaf along +Y from the origin
    import bpy
    U, V = 9, 15; vs = []; fs = []
    for b in range(V):
        t = b / (V - 1); wd = w / 2 * (np.sin(np.pi * t ** (.75 if point else .8)) ** (1.1 if point else .62)); wd = max(wd, 1e-4)
        for a in range(U): q = a / (U - 1) * 2 - 1; vs.append((q * wd, t * l, cup * (q * q) * w - .10 * l * np.sin(t * np.pi) + .010 * l * np.sin(t * 13 + q * 3)))
    for b in range(V - 1):
        for a in range(U - 1): k = b * U + a; fs.append((k, k + 1, k + U + 1, k + U))
    me = bpy.data.meshes.new("l"); me.from_pydata(vs, [], fs); me.polygons.foreach_set("use_smooth", [True] * len(fs)); return me
def put(s, me, loc, d, roll_, tilt, k):
    import bpy
    from mathutils import Matrix, Vector
    o = bpy.data.objects.new("l", me); s.collection.objects.link(o); o.matrix_world = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(math.atan2(d[1], d[0]) - math.pi / 2, 4, "Z") @ Matrix.Rotation(tilt, 4, "X") @ Matrix.Rotation(roll_, 4, "Y") @ Matrix.Scale(k, 4); return o
def walk(g, p, a, n, st, bend):  # a wandering stem
    r = [p]; 
    for _ in range(n): a += bend + g.normal() * .035; p = (p[0] + st * math.cos(a), p[1] + st * math.sin(a), p[2] + g.normal() * .001); r.append(p)
    return r
def sprig(s, i, leaf, w, l, stem, kind, sd):
    g = np.random.default_rng(sd); lm, sm = leafmat(leaf), leafmat(stem, .05, 0); me = [leafmesh(w * q, l * q, c, kind == "olive") for q, c in ((1, .10), (.95, -.08), (1, .2))]
    for m in me: m.materials.append(lm)
    main = walk(g, (.06, -.47, .03), math.radians(97), 46, .0205, -.004); tube(s, main, .0052, .0018, sm); br = [main]
    for at, sg in ((9, 1), (16, -1), (24, 1), (31, -1)): d = math.atan2(main[at + 1][1] - main[at][1], main[at + 1][0] - main[at][0]); b = walk(g, main[at], d - sg * .75, 22 - at // 3, .0175, sg * .022); tube(s, b, .0032, .0013, sm); br.append(b)
    for n, b in enumerate(br):
        for k in range(6 if n == 0 else 3, len(b) - 1, 4 if kind == "euc" else 2):
            f = 1 - .5 * k / len(b); d = np.array(b[k + 1]) - np.array(b[k]); a = math.atan2(d[1], d[0])
            for sg in (1, -1):
                if g.random() < .1: continue
                t = a + sg * (g.uniform(.7, 1.25) if kind == "euc" else g.uniform(.35, .7)); p = np.array(b[k]) + (0, 0, .004); put(s, me[g.integers(3)], p, (math.cos(t), math.sin(t)), g.normal() * .4, g.uniform(-.15, .35), f * g.uniform(.8, 1.15))
        e = b[-1]; d = np.array(b[-1]) - np.array(b[-2]); put(s, me[0], e, d, .3, .1, .5)
def thistle(s, i, h, stemc, sd):
    import bpy
    g = np.random.default_rng(sd); hm, sm, bm = leafmat(h, .3, .1), leafmat(stemc, .1, 0), leafmat(h, .35, .15)
    bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=.0042, depth=.03, location=(0, 0, .015)); c = bpy.context.object; bpy.ops.object.transform_apply(location=True); sk = c.data; sk.materials.append(hm); bpy.data.objects.remove(c)
    bl = leafmesh(.016, .13, .4, True); bl.materials.append(bm); from mathutils import Matrix, Vector
    def head(p, d, k):
        d = Vector(d).normalized(); q = d.to_track_quat("Z", "Y").to_matrix().to_4x4(); T = Matrix.Translation(Vector(p)) @ q @ Matrix.Scale(k, 4)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=1); o = bpy.context.object; o.matrix_world = T @ Matrix.Translation((0, 0, .045)) @ Matrix.Diagonal((.033, .033, .046, 1)); o.data.materials.append(hm)
        for n in range(230):
            z = 1 - 1.75 * (n + .5) / 230; r = math.sqrt(max(0, 1 - z * z)); a = n * 2.39996; v = Vector((r * math.cos(a), r * math.sin(a), z)); o = bpy.data.objects.new("k", sk); s.collection.objects.link(o)
            o.matrix_world = T @ Matrix.Translation((v.x * .032, v.y * .032, .045 + v.z * .045)) @ (v + Vector((0, 0, .35))).to_track_quat("Z", "Y").to_matrix().to_4x4() @ Matrix.Scale(g.uniform(.6, 1.05), 4)
        for n in range(17):
            a = n * 2 * math.pi / 17 + g.normal() * .1; o = bpy.data.objects.new("b", bl); s.collection.objects.link(o); up = g.uniform(.25, .75); v = Vector((math.cos(a), math.sin(a), up)); o.matrix_world = T @ Matrix.Translation((0, 0, .004)) @ v.to_track_quat("Y", "Z").to_matrix().to_4x4() @ Matrix.Scale(g.uniform(.65, 1.1), 4)
            for _ in range(3):  # side spines
                t = g.uniform(.25, .7) * .11; w = Vector((g.normal(), g.normal(), g.normal())).normalized() * .6 + v; o = bpy.data.objects.new("k", sk); s.collection.objects.link(o); o.matrix_world = T @ Matrix.Translation(v.normalized() * t + Vector((0, 0, .004))) @ w.to_track_quat("Z", "Y").to_matrix().to_4x4() @ Matrix.Scale(.8, 4)
    main = walk(g, (.09, -.48, .05), math.radians(101), 30, .0205, .002); tube(s, main, .0065, .004, sm); tips = [(main, .98)]
    for at, a, n, k in ((14, -.62, 17, .9), (17, .75, 20, .82), (23, -.4, 15, .74), (12, 1.05, 14, .6)): d = math.atan2(main[at + 1][1] - main[at][1], main[at + 1][0] - main[at][0]); b = walk(g, main[at], d + a, n, .0195, -a * .022); tube(s, b, .004, .0028, sm); tips.append((b, k))
    for b, k in tips: d = np.array(b[-1]) - np.array(b[-4]); head(b[-1], (d[0], d[1], .012), k)
    for at in (14, 23):
        for n in range(6): a = g.random() * 6.3; put(s, bl, main[at], (math.cos(a), math.sin(a)), g.normal() * .5, g.uniform(0, .5), .6)
def ball(s, i, kind):
    import bpy
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=.44, location=(0, 0, .44)); o = bpy.context.object; bpy.ops.object.shade_smooth(); mt, nt, P = principled()
    c, me, ro = {"steel": ("#C9C8C6", 1, .36), "brass": ("#D0A052", 1, .32), "opal": ("#F6F0E4", 0, .12)}[kind]; P.inputs["Base Color"].default_value = (*((B.rgb(c) / 255) ** 2.2), 1); P.inputs["Metallic"].default_value = me; P.inputs["Roughness"].default_value = ro
    if kind == "opal": P.inputs["Subsurface Weight"].default_value = .6; P.inputs["Subsurface Radius"].default_value = (.3, .26, .2); P.inputs["Emission Color"].default_value = (1, .86, .66, 1); P.inputs["Emission Strength"].default_value = .22
    else: no = nt.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 9; no.inputs["Detail"].default_value = 9; mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs[3].default_value = ro * .7; mr.inputs[4].default_value = ro * 1.7; nt.links.new(no.outputs[0], mr.inputs[0]); nt.links.new(mr.outputs[0], P.inputs["Roughness"])
    o.data.materials.append(mt)

EXTRA = {  # id: name, how to make it
    "euc-rust": ("마른 유칼립투스", lambda s, i: sprig(s, i, "#B5552C", .115, .102, "#5A2A1C", "euc", 4)), "euc-sage": ("유칼립투스", lambda s, i: sprig(s, i, "#8FA58F", .115, .102, "#6D5B4A", "euc", 9)),
    "olive": ("올리브 가지", lambda s, i: sprig(s, i, "#7F8B5C", .03, .115, "#6A5B48", "olive", 6)), "olive-dry": ("마른 잎가지", lambda s, i: sprig(s, i, "#C9A878", .03, .115, "#8A6B4A", "olive", 12)),
    "thistle-blue": ("푸른 엉겅퀴", lambda s, i: thistle(s, i, "#33507E", "#5A7096", 3)), "thistle-dry": ("마른 엉겅퀴", lambda s, i: thistle(s, i, "#B08A5A", "#A8895E", 8)),
    "ball-steel": ("금속 구", lambda s, i: ball(s, i, "steel")), "ball-brass": ("황동 구", lambda s, i: ball(s, i, "brass")), "ball-opal": ("오팔 유리 조명", lambda s, i: ball(s, i, "opal"))}
for _i, _n, _h, _s in (("cloth-navy", "남색 천", "#2B3550", ".5"), ("cloth-sage", "세이지 천", "#8C9880", ".5"), ("cloth-brown", "갈색 천", "#6A4A38", ".5"), ("cloth-ochre", "황토색 천", "#B98A4A", ".5"), ("cloth-char", "먹색 천", "#3C3B3D", ".5")):
    ROW[_i] = [_i, _n, "", "p:rough_linen", _s, _h, ".003", "fold"]; EXTRA[_i] = (_n, None)
GROUND = {"ground-grey": ("a:Concrete034", 1, "#B9B4AC", .003), "ground-warm": ("a:Plaster001", .8, "#D9D2C6", .005), "ground-white": ("a:Plaster001", .9, "#F0EDE7", .003), "ground-dark": ("a:Concrete031", 1, "#4B4A4A", .003), "ground-sand": ("p:rough_linen", 1, "#CFC7B9", .004)}

def make(s, i):
    if i in EXTRA and EXTRA[i][1]: EXTRA[i][1](s, i); shoot(s, i)
    elif i in GROUND:
        a, sh, h, rel = GROUND[i]; r = [i, "", "", a, str(sh), h, str(rel), ""]; B.SCAN.append(r); m = B.maps(r); B.SCAN.pop(); field(s, i, material(i, m)[0], m[2]); s.camera.data.ortho_scale = 1.5; s.render.resolution_x = s.render.resolution_y = 1100; shoot(s, i); s.camera.data.ortho_scale = 1; s.render.resolution_x = s.render.resolution_y = R
    elif i == "chip":  # frayed swatch of cloth, neutral: the page multiplies the colour in
        r = [i, "", "", "p:rough_linen", ".4", "#ECECEA", ".004", ""]; B.SCAN.append(r); m = B.maps(r); B.SCAN.pop(); d = rect(.8, .8, .02) + .012 * B.noise(2, 5, 2); g = np.random.default_rng(1)
        for V, U in ((X, Y), (Y, X)):  # loose threads past the edge
            k = ((V + EXT / 2 + .004 * B.noise(7, 14, 2)) * 115).astype(int); l = g.gamma(2, .017, 600)[k % 600] * (g.random(600)[k % 600] > .25); f = ((V + EXT / 2 + .004 * B.noise(7, 14, 2)) * 115) % 1; d = np.maximum(d, np.where((np.abs(f - .5) < .3) & (np.abs(V) < .4), .4 + l - np.abs(U), -1))
        z = m[2] + .02 * roll(d, .05) + .012 * B.noise(3, 3, 2); np.save(os.path.join(TMP, i + ".npy"), d.astype("f")); field(s, i, material(i, (m[0], m[1], z, 0., m[4], "cloth"))[0], z); shoot(s, i)
    else:
        import bpy
        *m, d = flat(i); np.save(os.path.join(TMP, i + ".npy"), d.astype("f")); mt, nt, P = material(i, m); gl = m[5] == "glass" or m[5][0] == "block"; z = m[2] - np.median(m[2])
        if gl:
            P.inputs["IOR"].default_value = 1.45
            if m[5] == "glass": P.inputs["Transmission Weight"].default_value = .5 if i == "glass-reed" else 1
            else: nt.links.new(tex(nt, image(i, "t", m[5][1] * 255)), P.inputs["Transmission Weight"])
            bpy.ops.mesh.primitive_plane_add(size=3.4, location=(0, 0, -.4)); b = bpy.context.object; bm, bt, _ = principled(); bt.nodes.clear(); em = bt.nodes.new("ShaderNodeEmission"); o = bt.nodes.new("ShaderNodeOutputMaterial"); bt.links.new(tex(bt, bpy.data.images.load(B.backdrop())), em.inputs[0]); em.inputs[1].default_value = 1.7; bt.links.new(em.outputs[0], o.inputs[0]); b.data.materials.append(bm)
        field(s, i, mt, z); shoot(s, i)
    clear(s); develop(i)

META = {}
def develop(i):  # white balance, outline, trim, save
    a = np.asarray(Image.open(os.path.join(TMP, i + ".png")).convert("RGBA"), float) / 255; x = a[..., :3] ** 2.2 * GAIN; k = .74; x = np.where(x > k, k + (1 - k) * np.tanh((x - k) / (1 - k) * .8), x) ** (1 / 2.2); al = a[..., 3]
    if i in GROUND: Image.fromarray((np.clip(x, 0, 1) * 255).astype("uint8")).save(os.path.join(CUT, i + ".jpg"), quality=80, optimize=True, progressive=True); return
    f = os.path.join(TMP, i + ".npy")
    if os.path.exists(f):
        d = np.load(f); n = d.shape[0]; w = int(round(n / EXT)); o = (n - w) // 2; al = np.asarray(Image.fromarray(np.clip(d[o:o + w, o:o + w] * n / EXT + .5, 0, 1)).resize((R, R), Image.LANCZOS)) * (.78 if i in ("glass-reed", "glass-frost") else 1); al = np.clip(al, 0, 1)
    im = Image.fromarray((np.clip(np.dstack([x, al]), 0, 1) * 255).astype("uint8"), "RGBA"); bb = im.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox(); im = im.crop(bb); im.thumbnail((720, 720), Image.LANCZOS); im.save(os.path.join(CUT, i + ".webp"), quality=80, alpha_quality=85, method=6)

if __name__ == "__main__":
    allr = [r[0] for r in B.SCAN + B.MODEL] + list(EXTRA) + list(GROUND) + ["chip"]; want = sys.argv[2:] or ["new"]
    path = lambda i: os.path.join(CUT, i + (".jpg" if i in GROUND else ".webp"))
    todo = allr if want == ["all"] else [i for i in allr if not os.path.exists(path(i))] if want == ["new"] else [i for i in want if i in allr]; bad = []
    if want == ["develop"]: [develop(i) for i in allr if os.path.exists(os.path.join(TMP, i + ".png"))]
    elif todo:
        s = scene()
        for i in todo:
            try: make(s, i); print("rendered", i, flush=True)
            except Exception as e: import traceback; traceback.print_exc(); bad.append(i); print("FAILED", i, repr(e), flush=True); clear(s)
    A = {}
    for i in allr:
        if i not in GROUND and os.path.exists(path(i)): w, h = Image.open(path(i)).size; A[i] = round(w / h, 3)
    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    open(os.path.join(B.ROOT, "js/data-cutouts.js"), "w", encoding="utf8").write("// 무드보드 콜라주 조각 (data/cut/<id>.webp). 생성: tools/build-cutouts.py\n// id → 가로/세로 비율\nwindow.CUTS = " + J(A) + ";\n// 재질이 아닌 소품: id → 이름\nwindow.PROPS = " + J({k: v[0] for k, v in EXTRA.items()}) + ";\n")
    print(len(A), "pieces", "FAILED: " + " ".join(bad) if bad else "ok"); sys.exit(1 if bad else 0)
