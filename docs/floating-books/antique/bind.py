# Binds a set of blank hardbacks and photographs each one: neutral cloth, plus a mask of the cloth, so a page can dye it.
import bpy, sys, math, json, random
from mathutils import Euler, Vector
args = sys.argv[sys.argv.index("--") + 1:]
OUT, SIZE, SAMPLES = args[0], int(args[1]), int(args[2]); ONLY = args[3].split(",") if len(args) > 3 else None
BOARD, SQUARE = 0.27, 0.34          # board thickness; how far the boards stand out past the pages (cm)

# w, h, t in cm. cloth: fine | linen | grain | marble. deco: what's stamped on it. view: pitch, roll, yaw in degrees.
BOOKS = {
  "a": dict(w=15, h=23, t=3.1, cloth="fine", deco=["sprigs"], view=(14, -13, 27)),
  "b": dict(w=13, h=20, t=4.4, cloth="grain", deco=["ribs", "spinelabel", "frame"], view=(-12, 17, 50)),
  "c": dict(w=12.4, h=19, t=1.9, cloth="linen", deco=["label"], view=(-24, 24, -22), open=21),
  "d": dict(w=14, h=21.5, t=3.5, cloth="marble", deco=["quarter"], view=(30, 12, -30)),
  "e": dict(w=10.5, h=15.6, t=2.3, cloth="fine", deco=["dots", "ribbon"], view=(-16, -21, 34)),
  "f": dict(w=15.6, h=23.6, t=5.0, cloth="linen", deco=["blind", "bands"], view=(20, -16, 42)),
  "g": dict(w=13, h=20, t=2.6, cloth="grain", deco=["rules", "onesprig"], view=(34, 21, -26), open=30),
  "h": dict(w=12, h=19, t=3.0, cloth="marble", deco=["quarter", "bands"], view=(-20, -28, 40)),
  "i": dict(w=11.4, h=17.6, t=2.0, cloth="fine", deco=["waves"], view=(24, 33, 20)),
  "j": dict(w=14, h=21, t=3.7, cloth="linen", deco=["spinepaper"], view=(-30, 14, 60)),
  "k": dict(w=12.6, h=19.4, t=2.9, cloth="linen", deco=["bands", "frame2"], view=(10, -30, -34), open=14),
}

def nodes(m):
    m.use_nodes = True; m.node_tree.nodes.clear(); return m.node_tree
class N:
    """A few node helpers so a material reads as arithmetic."""
    def __init__(s, t): s.t = t
    def add(s, kind, **kw):
        n = s.t.nodes.new(kind)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def link(s, a, b): s.t.links.new(a, b)
    def put(s, sock, v): s.link(v, sock) if isinstance(v, bpy.types.NodeSocket) else setattr(sock, "default_value", v)
    def math(s, op, a, b=0.0, c=0.0, clamp=False):
        n = s.add("ShaderNodeMath", operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            if i < len(n.inputs): s.put(n.inputs[i], v)
        return n.outputs[0]
    def xyz(s):
        c = s.add("ShaderNodeTexCoord"); p = s.add("ShaderNodeSeparateXYZ"); s.link(c.outputs["Object"], p.inputs[0]); return c.outputs["Object"], p.outputs
    def noise(s, vec, scale, detail=4, rough=.55, distort=0):
        n = s.add("ShaderNodeTexNoise"); s.link(vec, n.inputs["Vector"]); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = rough; n.inputs["Distortion"].default_value = distort; return n.outputs[0]
    def scaled(s, vec, v):
        n = s.add("ShaderNodeVectorMath", operation="MULTIPLY"); s.link(vec, n.inputs[0]); n.inputs[1].default_value = v; return n.outputs[0]
    def step(s, v, lo, hi):
        n = s.add("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP"); s.link(v, n.inputs[0]); n.inputs[1].default_value = lo; n.inputs[2].default_value = hi; return n.outputs[0]
    def grey(s, v):
        n = s.add("ShaderNodeCombineColor"); [s.put(n.inputs[i], v) for i in range(3)]; return n.outputs[0]
    def out(s, shader): s.link(shader, s.add("ShaderNodeOutputMaterial").inputs[0])

def edge_wear(n, radius=.11):
    b = n.add("ShaderNodeBevel", samples=8); b.inputs["Radius"].default_value = radius
    g = n.add("ShaderNodeNewGeometry"); d = n.add("ShaderNodeVectorMath", operation="DOT_PRODUCT"); n.link(b.outputs[0], d.inputs[0]); n.link(g.outputs["Normal"], d.inputs[1])
    return n.step(n.math("SUBTRACT", 1, d.outputs["Value"]), .015, .24)

def surface(kind, mask, tint=None):
    """What the boards are covered in. `mask` paints it white for the dye mask, or black if it keeps its own colour."""
    m = bpy.data.materials.new(kind); n = N(nodes(m))
    if mask: e = n.add("ShaderNodeEmission"); e.inputs[0].default_value = (0, 0, 0, 1) if tint else (1, 1, 1, 1); n.out(e.outputs[0]); return m
    vec, (x, y, z) = n.xyz(); across = n.math("ADD", x, y)
    mottle = n.noise(vec, .35, 5, .6); rub = n.noise(vec, 1.7, 8, .7); base = {"fine": .6, "linen": .64, "grain": .55, "marble": .62, "strip": .66}[kind]
    tone = n.math("ADD", base, n.math("MULTIPLY", n.math("SUBTRACT", mottle, .5), .2))
    if kind in ("fine", "linen", "strip"):
        k = {"fine": 34, "linen": 23, "strip": 27}[kind]; wob = n.math("MULTIPLY", n.noise(vec, 2.4, 3), 2.2)
        warp = n.math("SINE", n.math("ADD", n.math("MULTIPLY", across, k), wob)); weft = n.math("SINE", n.math("ADD", n.math("MULTIPLY", z, k), wob))
        slub = n.math("ADD", n.noise(n.scaled(vec, (9, 9, .5)), 1, 3), n.noise(n.scaled(vec, (.5, .5, 9)), 1, 3))
        height = n.math("ADD", n.math("MULTIPLY", n.math("MULTIPLY", warp, weft), .5), n.math("MULTIPLY", slub, 1.1 if kind != "fine" else .5))
        tone = n.math("ADD", tone, n.math("MULTIPLY", n.math("SUBTRACT", height, .9 if kind != "fine" else .5), .2 if kind != "fine" else .12)); strength, rough = (.8 if kind != "fine" else .55), .92
    elif kind == "grain":
        v = n.add("ShaderNodeTexVoronoi", feature="SMOOTH_F1"); n.link(vec, v.inputs["Vector"]); v.inputs["Scale"].default_value = 6.5; height = n.math("ADD", v.outputs["Distance"], n.math("MULTIPLY", rub, .4)); strength, rough = .3, .55
    else:  # combed marbled paper, tone on tone
        drift = n.math("MULTIPLY", n.math("SUBTRACT", n.noise(vec, .5, 3), .5), 1.5); xx = n.math("ADD", x, n.math("MULTIPLY", n.math("SUBTRACT", n.noise(vec, .8, 2), .5), .3))
        tooth = n.math("POWER", n.math("ABSOLUTE", n.math("SINE", n.math("MULTIPLY", xx, 2.9))), .55); s_ = n.math("FRACT", n.math("MULTIPLY", n.math("ADD", n.math("ADD", z, drift), n.math("MULTIPLY", tooth, .95)), .8))
        band = lambda lo, hi: n.math("MULTIPLY", n.step(s_, lo, lo + .035), n.math("SUBTRACT", 1, n.step(s_, hi, hi + .035)))
        tone = n.math("ADD", n.math("ADD", n.math("ADD", .3, n.math("MULTIPLY", band(.04, .2), .5)), n.math("MULTIPLY", band(.34, .43), .32)), n.math("MULTIPLY", band(.6, .86), .2)); height, strength, rough = rub, .05, .5
    worn = n.math("MULTIPLY", edge_wear(n), n.step(rub, .36, .62)); tone = n.math("ADD", tone, n.math("MULTIPLY", worn, .3), clamp=True)
    scuff = n.step(n.noise(n.scaled(vec, (1, 1, .35)), 1.3, 9, .72), .63, .78); tone = n.math("ADD", tone, n.math("MULTIPLY", scuff, .09), clamp=True)
    p = n.add("ShaderNodeBsdfPrincipled"); p.inputs["Roughness"].default_value = rough; p.inputs["Specular IOR Level"].default_value = .28
    if tint:
        c = n.add("ShaderNodeVectorMath", operation="SCALE"); c.inputs[0].default_value = tint; n.put(c.inputs["Scale"], n.math("MULTIPLY", tone, 1.45)); n.link(c.outputs[0], p.inputs["Base Color"])
    else: n.link(n.grey(tone), p.inputs["Base Color"])
    b = n.add("ShaderNodeBump"); b.inputs["Strength"].default_value = strength; b.inputs["Distance"].default_value = .03; n.link(height, b.inputs["Height"]); n.link(b.outputs[0], p.inputs["Normal"]); n.out(p.outputs[0]); return m

def pages(mask):
    m = bpy.data.materials.new("pages"); n = N(nodes(m))
    if mask: e = n.add("ShaderNodeEmission"); e.inputs[0].default_value = (0, 0, 0, 1); n.out(e.outputs[0]); return m
    vec, _ = n.xyz(); leaf = n.noise(n.scaled(vec, (.12, 26, .1)), 1, 6, .75); section = n.noise(n.scaled(vec, (.05, 4.2, .04)), 1, 2); age = n.noise(vec, .5, 4)
    v = n.math("ADD", .5, n.math("ADD", n.math("MULTIPLY", leaf, .5), n.math("MULTIPLY", section, .16))); v = n.math("SUBTRACT", v, n.math("MULTIPLY", n.step(age, .5, .8), .1))
    c = n.add("ShaderNodeVectorMath", operation="SCALE"); c.inputs[0].default_value = (.86, .765, .6); n.link(v, c.inputs["Scale"])
    p = n.add("ShaderNodeBsdfPrincipled"); n.link(c.outputs[0], p.inputs["Base Color"]); p.inputs["Roughness"].default_value = .9; p.inputs["Specular IOR Level"].default_value = .15
    b = n.add("ShaderNodeBump"); b.inputs["Strength"].default_value = .8; b.inputs["Distance"].default_value = .05; n.link(leaf, b.inputs["Height"]); n.link(b.outputs[0], p.inputs["Normal"]); n.out(p.outputs[0]); return m

def flat(name, colour, mask, metal=0., rough=.6, worn=0., white=False):
    m = bpy.data.materials.new(name); n = N(nodes(m))
    if mask: s = n.add("ShaderNodeEmission"); s.inputs[0].default_value = (1, 1, 1, 1) if white else (0, 0, 0, 1)
    else: s = n.add("ShaderNodeBsdfPrincipled"); s.inputs["Base Color"].default_value = (*colour, 1); s.inputs["Metallic"].default_value = metal; s.inputs["Roughness"].default_value = rough
    if worn:  # gilt rubs off, and the cloth shows through
        vec, _ = n.xyz(); w = n.step(n.noise(vec, 2.6, 9, .78), .60 - worn * .12, .66 - worn * .06); t = n.add("ShaderNodeBsdfTransparent"); x = n.add("ShaderNodeMixShader"); n.link(w, x.inputs[0]); n.link(s.outputs[0], x.inputs[1]); n.link(t.outputs[0], x.inputs[2]); n.out(x.outputs[0])
    else: n.out(s.outputs[0])
    return m

def mesh(name, verts, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for q in (mat if isinstance(mat, list) else [mat]): me.materials.append(q)
    if smooth: me.shade_smooth()
    return o

def section(w, t):
    """The boards and spine seen from above, on the inside: front fore-edge, the groove, round the back, and out again."""
    f, L, hy = w / 2 + SQUARE, -w / 2, t / 2; bulge = min(.62, t * .16); pts = [(f - .3 * i / 5, -hy) for i in range(5)] + [(f - .3 + (L + 1.35 - f) * i / 22, -hy) for i in range(23)]
    pts += [(L + .86, -hy + .035), (L + .72, -hy + .13), (L + .58, -hy + .185), (L + .44, -hy + .15), (L + .3, -hy + .055), (L + .17, -hy + .0)]
    arc = [(L + .05 - bulge * math.cos(a), hy * .985 * math.sin(a)) for a in (math.radians(-86 + 172 * i / 28) for i in range(29))]
    return pts + arc + [(x, -y) for x, y in reversed(pts)]

def offset(path, d):
    out = []
    for i, (x, y) in enumerate(path):
        (x0, y0), (x1, y1) = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]; tx, ty = x1 - x0, y1 - y0; l = math.hypot(tx, ty) or 1; out.append((x + ty / l * d, y - tx / l * d))
    return out

def strip(path, z0, z1, mat, name="strip", d=0.):
    p = offset(path, -d) if d else path; k = len(p); return mesh(name, [(x, y, z) for z in (z0, z1) for x, y in p], [(i, i + 1, i + 1 + k, i + k) for i in range(k - 1)], mat)

def line(points, mat, r, closed=False, flatten=1.):
    c = bpy.data.curves.new("gilt", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 2; s = c.splines.new("POLY"); s.points.add(len(points) - 1)
    for q, p in zip(s.points, points): q.co = (*p, 1)
    s.use_cyclic_u = closed; o = bpy.data.objects.new("gilt", c); c.materials.append(mat); bpy.context.collection.objects.link(o); return o

def frame(cx, w, h, y, mat, r, notch):
    """A ruled border with its corners scooped in, as on old bindings."""
    p = []
    for sx, sz, a0 in ((1, 1, 180), (-1, 1, 270), (-1, -1, 0), (1, -1, 90)):
        X, Z = cx + sx * w / 2, sz * h / 2
        arc = [(X + notch * math.cos(math.radians(a0 + 90 * i / 10)), y, Z + notch * math.sin(math.radians(a0 + 90 * i / 10))) for i in range(11)]
        p += arc[::-1] if notch else [(X, y, Z)]
    return line(p, mat, r, True)

def bind(b, mask):
    w, h, t, deco = b["w"], b["h"], b["t"], b["deco"]; H = h / 2 + SQUARE; kind = b["cloth"]; quarter = "quarter" in deco
    cover = surface(kind, mask); gilt = flat("gilt", (.9, .64, .26), mask, .72, .42, .45); parts = []
    path = section(w, t); n = len(path); r, ang = .3, math.radians(b.get("open", 0)); hinge = (-w / 2 + .62, -t / 2); zs = [H - r * (k / 5) for k in range(6)]; zs = [-z for z in zs] + [(-H + r) + (2 * H - 2 * r) * k / 30 for k in range(1, 30)] + zs[::-1]; rows = len(zs) - 1; F0 = w / 2 + SQUARE
    def bow(x): return .16 * (max(0, x + w / 2) / w) ** 2 * (1 if ang else .25)
    def board(x, y, z):
        if x > F0 - r and abs(z) > H - r:
            dx, dz = x - (F0 - r), abs(z) - (H - r); l = max(dx, dz); k = l / math.hypot(dx, dz) if l else 1; x, z = F0 - r + dx * k, math.copysign(H - r + dz * k, z)
        if y < -t / 2 + .01 and x > hinge[0] + .3 or (y < 0 and x > hinge[0] + .1 and ang):
            y -= bow(x); dx, dy = x - hinge[0], y - hinge[1]; x, y = hinge[0] + dx * math.cos(ang) + dy * math.sin(ang), hinge[1] - dx * math.sin(ang) + dy * math.cos(ang)
        return x, y, z
    vs = [board(x, y, z) for z in zs for x, y in path]
    fs = [(j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1) for j in range(rows) for i in range(n - 1)]
    case = mesh("case", vs, fs, [cover, surface("strip", mask, (.8, .72, .58))] if quarter else cover); parts.append(case)
    if quarter:
        edge = -w / 2 + w * .24
        for poly in case.data.polygons: poly.material_index = 1 if poly.center.x < edge else 0
    s = case.modifiers.new("board", "SOLIDIFY"); s.thickness = BOARD; s.offset = 1; s.use_even_offset = True
    v = case.modifiers.new("edge", "BEVEL"); v.width = .055; v.segments = 3; v.limit_method = "ANGLE"; v.angle_limit = math.radians(50); v.harden_normals = False
    # The pages: rounded at the back, so hollow at the front.
    L, F, hy = -w / 2 + .1, w / 2, t / 2 - .015; bulge, m = min(.5, t * .13), 22; sec = [(F - bulge * .9 * math.cos(math.radians(90 * k / m)), hy * k / m) for k in range(-m, m + 1)] + [(L - bulge * math.cos(math.radians(90 * k / m)), hy * k / m) for k in range(m, -m - 1, -1)]
    sec = [(x, yy * (.8 if x < L + 1.1 else 1)) for x, yy in sec]; sec.insert(2 * m + 1, (L + 1.12, hy)); sec.insert(2 * m + 2, (L + 1.0, hy * .8)); sec.append((L + 1.0, -hy * .8)); sec.append((L + 1.12, -hy)); c, K = len(sec), 24; zs = [-h / 2 + h * j / K for j in range(K + 1)]
    pv = [(x, y, z) for z in zs for x, y in sec]; pf = [(j * c + i, j * c + (i + 1) % c, (j + 1) * c + (i + 1) % c, (j + 1) * c + i) for j in range(K) for i in range(c)] + [tuple(range(c))[::-1], tuple(K * c + i for i in range(c))]
    block = mesh("pages", pv, pf, pages(mask), False); parts.append(block)
    y, cx = -(t / 2 + BOARD + .004), .42; outer = [p for p in path if p[0] < -w / 2 + .25]
    for sgn in (1, -1):  # head and tail bands
        parts.append(line([(x + .13, yy * .93, sgn * (h / 2 + .05)) for x, yy in outer], flat("band", (.62, .2, .14) if sgn > 0 else (.62, .2, .14), mask, rough=.8), .1))
    FW, FH = w - 2.3, h - 1.7; foil = flat("foil", (.93, .88, .76), mask, rough=.5, worn=.4); shut = len(parts)
    def petal(px, pz, a, l, wd): return [(px + math.cos(a) * l * u - math.sin(a) * wd * v, pz + math.sin(a) * l * u + math.cos(a) * wd * v) for u, v in [(0, 0), (.18, .6), (.42, 1), (.7, .72), (1, 0), (.7, -.72), (.42, -1), (.18, -.6)]]
    def stamp(polys, mat):
        vv, ff = [], []
        for q in polys: ff.append(tuple(range(len(vv), len(vv) + len(q)))); vv += [(X, y - .012, Z) for X, Z in q]
        parts.append(mesh("stamp", vv, ff, mat, False))
    def sprig(px, pz, sz, lean, flip=1):
        out = []; X, Z, A = px - math.cos(lean) * sz * .5, pz - math.sin(lean) * sz * .5, lean - .35 * flip; N_ = 9
        for k in range(N_):
            X2, Z2 = X + math.cos(A) * sz / N_, Z + math.sin(A) * sz / N_; hw = sz * .012; nx, nz = -math.sin(A) * hw, math.cos(A) * hw; out.append([(X + nx, Z + nz), (X2 + nx, Z2 + nz), (X2 - nx, Z2 - nz), (X - nx, Z - nz)]); X, Z = X2, Z2; A += .7 / N_ * flip
            if 1 <= k < N_ - 1:
                l = sz * (.34 - .022 * k)
                for sgn in (1, -1): out.append(petal(X, Z, A + sgn * (.95 - .04 * k), l, l * .24))
        out.append(petal(X, Z, A, sz * .22, sz * .05)); return out
    if "frame2" in deco: parts += [frame(cx, FW, FH, y, gilt, .05, 1.15), frame(cx, FW - .62, FH - .62, y, gilt, .022, 1.15)]
    if "frame" in deco: parts.append(frame(cx, FW, FH, y, gilt, .038, .0 if kind == "fine" else .85))
    if "blind" in deco: parts += [frame(cx, FW, FH, y + .03, cover, .1, 0), frame(cx, FW - 1.1, FH - 1.1, y + .03, cover, .06, .9)]
    if "rules" in deco: parts += [line([(-w / 2 + 1.15, y, zz), (w / 2 + SQUARE, y, zz)], gilt, r) for zz, r in ((h * .38, .05), (h * .38 - .42, .024), (-h * .38, .05), (-h * .38 + .42, .024))]
    if "onesprig" in deco: stamp(sprig(cx, 0, h * .36, math.radians(82)), gilt)
    if "frame2" in deco: stamp(sprig(cx, 0, h * .3, math.radians(98), -1), gilt)
    if "sprigs" in deco:
        cols, step, p = 4, (w - 1.5) / 4, []; rowsn = int((h - .6) / (step * 1.12))
        for i in range(cols):
            for j in range(rowsn): p += sprig(-w / 2 + 1.5 + step * (i + .5), -h / 2 + .75 + (h - 1.5) * (j + (.68 if i % 2 else .32)) / rowsn, step * .86, math.radians(68 if (i + j) % 2 else 112), 1 if (i + j) % 2 else -1)
        stamp(p, foil)
    if "dots" in deco: stamp([petal(-w / 2 + 1.85 + (w - 2.4) * (i + (.5 if j % 2 else 0)) / 6, -h / 2 + .55 + (h - 1.7) * j / 12, math.radians(90), .86, .2) for j in range(13) for i in range(7 if not j % 2 else 6)], gilt)
    if "waves" in deco:
        for j in range(9):
            z0 = -h / 2 + h * (j + .5) / 9; parts.append(line([(-w / 2 + 1.35 + (w - 1.15) * k / 60, y - .008, z0 + .36 * math.sin(k * .42 + (math.pi if j % 2 else 0))) for k in range(61)], foil, .05))
    if "label" in deco:
        paper, ink = flat("paper", (.82, .74, .6), mask, rough=.95), flat("ink", (.09, .07, .06), mask, rough=.9); lw, lh, lz = w * .5, w * .32, h * .2
        parts.append(mesh("label", [(cx - lw / 2, y - .012, lz - lh / 2), (cx + lw / 2, y - .012, lz - lh / 2 + .05), (cx + lw / 2 - .03, y - .012, lz + lh / 2), (cx - lw / 2 + .04, y - .012, lz + lh / 2 - .03)], [(0, 1, 2, 3)], paper, False))
        o = frame(cx, lw - .5, lh - .5, y - .016, ink, .018, 0); o.location.z = lz; parts.append(o)
    front = parts[shut:]
    for o in front:  # the stamping follows the bow of the board
        if o.type == "MESH":
            for v_ in o.data.vertices: v_.co.y -= bow(v_.co.x + o.location.x)
        elif o.type == "CURVE":
            for sp in o.data.splines:
                for q in sp.points: q.co.y -= bow(q.co.x + o.location.x)
        else: o.location.y -= bow(o.location.x) + .01
    if ang:  # leaves that have come away from the block, each with its own bend
        rnd = random.Random(w); lm = flat("leafpaper", (.88, .8, .66), mask, rough=.9); hz = h / 2 - .02
        for k in range(1, 12):
            a0, dip, pt = ang * .93 * (k / 11.5) ** 1.2, rnd.uniform(-.1, .06), [(-w / 2 + .75, -t / 2 + .12)]
            for q in range(24): ph = a0 * (1.06 - .12 * q / 24) + dip * math.sin(math.pi * q / 24); pt.append((pt[-1][0] + (w - .8) / 24 * math.cos(ph), pt[-1][1] - (w - .8) / 24 * math.sin(ph)))
            K_ = len(pt); parts.append(mesh("leaf", [(X, Y, Z) for Z in (-hz, hz) for X, Y in pt], [(q, q + 1, q + 1 + K_, q + K_) for q in range(K_ - 1)], lm))
    spine = [p for p in path if p[0] < -w / 2 + .12]
    if "bands" in deco: parts += [line([(x, yy, zz) for x, yy in offset(spine, -(BOARD + .004))], gilt, r) for zz, r in ((h * .4, .05), (h * .4 - .4, .026), (-h * .4, .05), (-h * .4 + .4, .026), (h * .2, .03), (h * .2 - .3, .03))]
    if "ribs" in deco:
        for q in (.3, .12, -.08, -.27): parts.append(line([(x, yy, h * q) for x, yy in offset(spine, -(BOARD - .02))], cover, .2))
    if "spinelabel" in deco: parts.append(strip(spine[4:-4], h * .135, h * .285, flat("lab", (.05, .035, .03), mask, rough=.45), "lab", BOARD + .012)); parts += [line([(x, yy, zz) for x, yy in offset(spine[4:-4], -(BOARD + .016))], gilt, .03) for zz in (h * .15, h * .27)]
    if "spinepaper" in deco: parts.append(strip(spine[4:-4], h * .16, h * .34, flat("lab", (.82, .74, .6), mask, rough=.95), "lab", BOARD + .012)); parts += [line([(x, yy, zz) for x, yy in offset(spine[6:-6], -(BOARD + .015))], flat("ink", (.09, .07, .06), mask), .02) for zz in (h * .18, h * .32)]
    if "ribbon" in deco:
        r = flat("ribbon", (.55, .1, .09), mask, rough=.5); a = [(-w / 2 + 2.2 + .3 * math.sin(k * .7), -.1 + .35 * math.sin(k * .45), -h / 2 + .4 - k * .32) for k in range(11)]; parts.append(mesh("ribbon", [(x + d, yy, z) for x, yy, z in a for d in (-.22, .22)], [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(10)], r))
    root = bpy.data.objects.new("book", None); bpy.context.collection.objects.link(root)
    lid = bpy.data.objects.new("lid", None); bpy.context.collection.objects.link(lid); lid.parent = root; lid.location = (*hinge, 0); lid.rotation_euler = (0, 0, -ang)
    for p in parts:
        if p in front: p.location.x -= hinge[0]; p.location.y -= hinge[1]; p.parent = lid
        else: p.parent = root
    pitch, roll, yaw = b["view"]; root.rotation_euler = (Euler((0, math.radians(roll), 0)).to_matrix() @ Euler((math.radians(pitch), 0, 0)).to_matrix() @ Euler((0, 0, math.radians(yaw))).to_matrix()).to_euler(); return root

def stage(mask):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "OPTIX"; pr.get_devices(); [setattr(d, "use", d.type in ("OPTIX",)) for d in pr.devices]; s.cycles.device = "GPU"
    s.cycles.samples = 16 if mask else SAMPLES; s.cycles.use_denoising = not mask; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = SIZE; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard" ; s.view_settings.look = "None"; s.cycles.transparent_max_bounces = 16
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (1, .985, .96, 1); bg.inputs[1].default_value = 0 if mask else .22
    cam = bpy.data.cameras.new("c"); cam.lens = 78; co = bpy.data.objects.new("c", cam); co.location = (0, -78, 0); co.rotation_euler = (math.radians(90), 0, 0); s.collection.objects.link(co); s.camera = co
    if not mask:
        for loc, size, power, col in (((-34, -44, 46), 22, 37000, (1, .965, .91)), ((44, -18, 12), 22, 9000, (.9, .95, 1)), ((10, 40, 34), 24, 20000, (1, 1, 1))):
            l = bpy.data.lights.new("l", "AREA"); l.size = size; l.energy = power; l.color = col; o = bpy.data.objects.new("l", l); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler(); s.collection.objects.link(o)

for name, b in BOOKS.items():
    if ONLY and name not in ONLY: continue
    for mask in (False, True):
        stage(mask); bind(b, mask); bpy.context.scene.render.filepath = f"{OUT}/{name}-{'mask' if mask else 'lit'}.png"; bpy.ops.render.render(write_still=True)
