# Binds the modern hardbacks from covers.mjs and photographs each: undyed, plus a map of which ink is where, so a page
# can dye them. blender -b -P modern.py -- <art dir> <out dir> <size> <samples> [names]
import bpy, sys, math, random
from mathutils import Euler, Vector
args = sys.argv[sys.argv.index("--") + 1:]
ART, OUT, SIZE, SAMPLES = args[0], args[1], int(args[2]), int(args[3]); ONLY = args[4].split(",") if len(args) > 4 else None
BOARD, SQUARE = 0.25, 0.34          # board thickness; how far the boards stand out past the pages (cm)

# w, h, t in cm, as in covers.mjs. view: pitch, roll, yaw in degrees (a negative yaw turns the page edges to you).
# print: foil | white.
BOOKS = {
  "tulips": dict(w=14.2, h=21.6, t=3.6, view=(17, -11, -33), print="white"),
  "moth": dict(w=13.4, h=20.4, t=4.6, view=(23, 15, 31), print="foil"),
  "dagger": dict(w=14, h=21.6, t=5, view=(-15, -14, -30), print="foil", open=17, ribbon=True),
  "check": dict(w=13, h=19.8, t=2.9, view=(18, 16, 30), print="white"),
  "cutouts": dict(w=14.6, h=21.4, t=3.2, view=(-20, 19, 27), print="white", ribbon=True),
  "scales": dict(w=14, h=21.6, t=5.4, view=(22, -20, -40), print="foil"),
}
RED = (.80, .045, .045)             # the logo's red

class N:
    """A few node helpers so a material reads as arithmetic."""
    def __init__(s, m): m.use_nodes = True; m.node_tree.nodes.clear(); s.t = m.node_tree
    def add(s, kind, **kw):
        n = s.t.nodes.new(kind)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def link(s, a, b): s.t.links.new(a, b)
    def put(s, sock, v): s.link(v, sock) if isinstance(v, bpy.types.NodeSocket) else setattr(sock, "default_value", v)
    def math(s, op, a, b=0.0, clamp=False):
        n = s.add("ShaderNodeMath", operation=op, use_clamp=clamp); s.put(n.inputs[0], a); s.put(n.inputs[1], b); return n.outputs[0]
    def vec(s): return s.add("ShaderNodeTexCoord").outputs["Object"]
    def noise(s, vec, scale, detail=4, rough=.55):
        n = s.add("ShaderNodeTexNoise"); s.link(vec, n.inputs["Vector"]); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = rough; return n.outputs[0]
    def scaled(s, vec, v):
        n = s.add("ShaderNodeVectorMath", operation="MULTIPLY"); s.link(vec, n.inputs[0]); n.inputs[1].default_value = v; return n.outputs[0]
    def step(s, v, lo, hi):
        n = s.add("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP"); s.link(v, n.inputs[0]); n.inputs[1].default_value = lo; n.inputs[2].default_value = hi; return n.outputs[0]
    def grey(s, v):
        n = s.add("ShaderNodeCombineColor"); [s.put(n.inputs[i], v) for i in range(3)]; return n.outputs[0]
    def mix(s, f, a, b):
        n = s.add("ShaderNodeMix", data_type="RGBA"); s.put(n.inputs[0], f); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return n.outputs[2]
    def image(s, path):
        n = s.add("ShaderNodeTexImage", interpolation="Cubic"); n.image = bpy.data.images.load(path, check_existing=True); n.image.colorspace_settings.name = "Non-Color"; n.extension = "EXTEND"; return n.outputs[0]
    def out(s, shader): s.link(shader, s.add("ShaderNodeOutputMaterial").inputs[0])
    def glow(s, c): e = s.add("ShaderNodeEmission"); s.put(e.inputs[0], c); s.out(e.outputs[0])

def case(name, foil, mask):
    """The printed sheet: matt laminate, with the foil blocked into it."""
    m = bpy.data.materials.new("case"); n = N(m); ink = n.image(f"{ART}/{name}-ink.png")
    if mask: n.glow(ink); return m
    tone = n.image(f"{ART}/{name}-tone.png"); sep = n.add("ShaderNodeSeparateColor"); n.link(ink, sep.inputs[0]); printed = sep.outputs[2]; vec = n.vec()
    grain = n.noise(vec, 38, 3); rub = n.noise(vec, 1.4, 8, .7)
    # The board's corners, where the laminate has rubbed.
    b = n.add("ShaderNodeBevel", samples=8); b.inputs["Radius"].default_value = .07; g = n.add("ShaderNodeNewGeometry"); d = n.add("ShaderNodeVectorMath", operation="DOT_PRODUCT"); n.link(b.outputs[0], d.inputs[0]); n.link(g.outputs["Normal"], d.inputs[1])
    worn = n.math("MULTIPLY", n.step(n.math("SUBTRACT", 1, d.outputs["Value"]), .02, .2), n.step(rub, .42, .6))
    ts = n.add("ShaderNodeSeparateColor"); n.link(tone, ts.inputs[0]); t = n.math("ADD", n.math("MULTIPLY", n.math("POWER", ts.outputs[0], 1.35), .6), n.math("MULTIPLY", n.math("SUBTRACT", grain, .5), .035)); t = n.math("ADD", t, n.math("MULTIPLY", worn, .22), True)
    base = n.mix(printed, n.grey(t), n.mix(ts.outputs[0], (0, 0, 0, 1), (1, .73, .34, 1) if foil else (.93, .9, .83, 1)))
    p = n.add("ShaderNodeBsdfPrincipled"); n.link(base, p.inputs["Base Color"]); p.inputs["Specular IOR Level"].default_value = .5
    n.put(p.inputs["Roughness"], n.math("SUBTRACT", .4, n.math("MULTIPLY", printed, .12 if foil else 0))); n.put(p.inputs["Metallic"], n.math("MULTIPLY", printed, .5 if foil else 0))
    bump = n.add("ShaderNodeBump"); bump.inputs["Strength"].default_value = .35; bump.inputs["Distance"].default_value = .02; n.put(bump.inputs["Height"], n.math("ADD", n.math("MULTIPLY", grain, .25), n.math("MULTIPLY", printed, -.8 if foil else 0))); n.link(bump.outputs[0], p.inputs["Normal"]); n.out(p.outputs[0]); return m

def paper(kind, mask, colour=(.88, .81, .68)):
    """The pages. sprayed: dyed in the second ink, with the leaves showing through. plain: their faces. end: the endpapers."""
    m = bpy.data.materials.new(kind); n = N(m)
    if mask: n.glow((0, 1, 0, 1) if kind in ("sprayed", "end") else (0, 0, 0, 1)); return m
    vec = n.vec(); leaf = n.noise(n.scaled(vec, (.1, 30, .08)), 1, 6, .75); sect = n.noise(n.scaled(vec, (.05, 3.6, .04)), 1, 2); p = n.add("ShaderNodeBsdfPrincipled"); p.inputs["Roughness"].default_value = .8; p.inputs["Specular IOR Level"].default_value = .2
    if kind == "sprayed": n.link(n.grey(n.math("ADD", -.06, n.math("ADD", n.math("MULTIPLY", leaf, .8), n.math("MULTIPLY", sect, .24)))), p.inputs["Base Color"])
    elif kind == "end": p.inputs["Base Color"].default_value = (.5, .5, .5, 1)
    else: p.inputs["Base Color"].default_value = (*colour, 1)
    if kind == "sprayed": b = n.add("ShaderNodeBump"); b.inputs["Strength"].default_value = .7; b.inputs["Distance"].default_value = .05; n.link(leaf, b.inputs["Height"]); n.link(b.outputs[0], p.inputs["Normal"])
    n.out(p.outputs[0]); return m

def cloth(colour, mask):
    m = bpy.data.materials.new("cloth"); n = N(m)
    if mask: n.glow((0, 0, 0, 1)); return m
    p = n.add("ShaderNodeBsdfPrincipled"); p.inputs["Base Color"].default_value = (*colour, 1); p.inputs["Roughness"].default_value = .42; p.inputs["Sheen Weight"].default_value = .3; n.out(p.outputs[0]); return m

def mesh(name, verts, faces, mats, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for q in (mats if isinstance(mats, list) else [mats]): me.materials.append(q)
    if smooth: me.shade_smooth()
    return o

def section(w, t):
    """The boards and spine from above, on the inside: front fore-edge, the groove, round a nearly square back, and out."""
    f, L, hy = w / 2 + SQUARE, -w / 2, t / 2; bulge = min(.34, t * .08)
    pts = [(f - .2 * i / 4, -hy) for i in range(4)] + [(f - .2 + (L + 1.25 - f) * i / 24, -hy) for i in range(25)] + [(L + .9, -hy + .02), (L + .74, -hy + .12), (L + .58, -hy + .17), (L + .42, -hy + .12), (L + .28, -hy + .03), (L + .14, -hy)]
    k = [math.radians(-84 + 168 * i / 32) for i in range(33)]; sq = lambda v: math.copysign(abs(v) ** .62, v)
    return pts, [(L + .02 - bulge * abs(math.cos(a)) ** .5, hy * .99 * sq(math.sin(a)) / sq(math.sin(k[-1]))) for a in k]

def bind(name, b, mask):
    w, h, t = b["w"], b["h"], b["t"]; H = h / 2 + SQUARE; ang = math.radians(b.get("open", 0)); hinge = (-w / 2 + .58, -t / 2); F0, r = w / 2 + SQUARE, .16
    front, back = section(w, t); path = front + back + [(x, -y) for x, y in reversed(front)]; n = len(path)
    # Where each point falls on the printed sheet: the front board, the spine and the back board, each its own stretch.
    F, S = w + SQUARE, t * 1.22; W = 2 * F + S; run = [0]
    for (x0, y0), (x1, y1) in zip(path, path[1:]): run.append(run[-1] + math.hypot(x1 - x0, y1 - y0))
    a0, a1, end = run[len(front) - 1], run[len(front) + len(back)], run[-1]
    def u(d): return (W - F * d / a0) / W if d <= a0 else (F + S * (a1 - d) / (a1 - a0)) / W if d <= a1 else F * (end - d) / (end - a1) / W
    us = [u(d) for d in run]; zs = [H - r * k / 4 for k in range(5)]; zs = [-z for z in zs] + [-H + r + (2 * H - 2 * r) * k / 30 for k in range(1, 30)] + zs[::-1]
    def bow(x): return .2 * (max(0, x + w / 2) / w) ** 2 * (1 if ang else .3)
    def board(x, y, z):
        if x > F0 - r and abs(z) > H - r:
            dx, dz = x - (F0 - r), abs(z) - (H - r); l = max(dx, dz); k = l / math.hypot(dx, dz) if l else 1; x, z = F0 - r + dx * k, math.copysign(H - r + dz * k, z)
        if y < 0 and x > hinge[0] + (.1 if ang else .3): y -= bow(x); dx, dy = x - hinge[0], y - hinge[1]; x, y = hinge[0] + dx * math.cos(ang) + dy * math.sin(ang), hinge[1] - dx * math.sin(ang) + dy * math.cos(ang)
        return x, y, z
    rows = len(zs) - 1; fs = [(j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1) for j in range(rows) for i in range(n - 1)]
    o = mesh("case", [board(x, y, z) for z in zs for x, y in path], fs, [case(name, b["print"] == "foil", mask), paper("end", mask)]); uv = o.data.uv_layers.new(name="sheet")
    for loop in o.data.loops: j, i = divmod(loop.vertex_index, n); uv.data[loop.index].uv = (us[i], (zs[j] + H) / (2 * H))
    s = o.modifiers.new("board", "SOLIDIFY"); s.thickness = BOARD; s.offset = 1; s.use_even_offset = True; parts = [o]
    v = o.modifiers.new("edge", "BEVEL"); v.width = .05; v.segments = 3; v.limit_method = "ANGLE"; v.angle_limit = math.radians(50)
    # The page block: square at the back, a touch hollow at the front.
    L, X, hy = -w / 2 + .12, w / 2, t / 2 - .015; hollow, m = min(.3, t * .06), 22
    sec = [(X - hollow * math.cos(math.radians(90 * k / m)), hy * k / m) for k in range(-m, m + 1)] + [(L + .9, hy), (L + .8, hy * .86), (L, hy * .86), (L, -hy * .86), (L + .8, -hy * .86), (L + .9, -hy)]
    c, K = len(sec), 24; zz = [-h / 2 + h * j / K for j in range(K + 1)]; pf = [(j * c + i, j * c + (i + 1) % c, (j + 1) * c + (i + 1) % c, (j + 1) * c + i) for j in range(K) for i in range(c)] + [tuple(range(c))[::-1], tuple(K * c + i for i in range(c))]
    block = mesh("pages", [(x, y, z) for z in zz for x, y in sec], pf, [paper("sprayed", mask), paper("plain", mask)], False); parts.append(block)
    for q in block.data.polygons:
        if abs(q.normal.y) > .8: q.material_index = 1      # the first and last leaf's faces aren't sprayed
    for sgn in (1, -1):                                     # head and tail bands
        cu = bpy.data.curves.new("band", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = .1; sp = cu.splines.new("POLY"); pts = [(x + .2, y * .9, sgn * (h / 2 + .04)) for x, y in back]; sp.points.add(len(pts) - 1)
        for a, p in zip(sp.points, pts): a.co = (*p, 1)
        cu.materials.append(cloth(RED if b.get("ribbon") else (.86, .82, .73), mask)); q = bpy.data.objects.new("band", cu); bpy.context.collection.objects.link(q); parts.append(q)
    if ang:  # leaves that have come away from the block, each with its own bend, their edges sprayed with the rest
        rnd = random.Random(int(w * 10)); hz = h / 2 - .02; lp = paper("plain", mask); ed = paper("sprayed", mask)
        for k in range(1, 15):
            lean, dip, pt = ang * .95 * (k / 14.5) ** 1.15, rnd.uniform(-.08, .05), [(-w / 2 + .8, -t / 2 + .12)]
            for q in range(26): ph = lean * (1.06 - .12 * q / 26) + dip * math.sin(math.pi * q / 26); pt.append((pt[-1][0] + (w - .9) / 26 * math.cos(ph), pt[-1][1] - (w - .9) / 26 * math.sin(ph)))
            pt.append((pt[-1][0] + .07 * math.cos(ph), pt[-1][1] - .07 * math.sin(ph)))
            cols = [-hz, -hz + .035, hz - .035, hz]; K_ = len(pt); me = mesh("leaf", [(x, y, z) for z in cols for x, y in pt], [(j * K_ + q, j * K_ + q + 1, (j + 1) * K_ + q + 1, (j + 1) * K_ + q) for j in range(3) for q in range(K_ - 1)], [lp, ed]); parts.append(me)
            for i, q in enumerate(me.data.polygons): q.material_index = 1 if i // (K_ - 1) != 1 or i % (K_ - 1) == K_ - 2 else 0
    if b.get("ribbon"):  # the bookmark, cut like the logo's own tail
        hw, z0, len_ = .42, -h / 2 + .5, 5.4; mid = lambda k: (-.6 + .5 * math.sin(k * .5 + .4), -.2 + .55 * math.sin(k * .62), z0 - len_ * k / 14); vs = []
        for k in range(15): x, y, z = mid(k); tw = .35 * math.sin(k * .4); vs += [(x - hw * math.cos(tw), y - hw * math.sin(tw), z - (.55 if k == 14 else 0)), (x, y, z), (x + hw * math.cos(tw), y + hw * math.sin(tw), z - (.55 if k == 14 else 0))]
        rb = mesh("ribbon", vs, [(3 * k + q, 3 * k + q + 1, 3 * k + q + 4, 3 * k + q + 3) for k in range(14) for q in (0, 1)], cloth(RED, mask)); sd = rb.modifiers.new("t", "SOLIDIFY"); sd.thickness = .03; parts.append(rb)
    root = bpy.data.objects.new("book", None); bpy.context.collection.objects.link(root)
    for p in parts: p.parent = root
    pitch, roll, yaw = b["view"]; root.rotation_euler = (Euler((0, math.radians(roll), 0)).to_matrix() @ Euler((math.radians(pitch), 0, 0)).to_matrix() @ Euler((0, 0, math.radians(yaw))).to_matrix()).to_euler()

def stage(mask):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "OPTIX"; pr.get_devices(); [setattr(d, "use", d.type == "OPTIX") for d in pr.devices]; s.cycles.device = "GPU"
    s.cycles.samples = 16 if mask else SAMPLES; s.cycles.use_denoising = not mask; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = SIZE; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Raw" if mask else "Standard"; s.view_settings.look = "None"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (1, .99, .97, 1); bg.inputs[1].default_value = 0 if mask else .3
    cam = bpy.data.cameras.new("c"); cam.lens = 78; co = bpy.data.objects.new("c", cam); co.location = (0, -78, 0); co.rotation_euler = (math.radians(90), 0, 0); s.collection.objects.link(co); s.camera = co
    if not mask:
        for loc, size, power, col in (((-34, -48, 44), 26, 41000, (1, .98, .95)), ((46, -20, 10), 24, 13000, (.93, .96, 1)), ((8, 40, 34), 24, 18000, (1, 1, 1)), ((4, -74, -26), 40, 15000, (1, 1, 1))):
            l = bpy.data.lights.new("l", "AREA"); l.size = size; l.energy = power; l.color = col; o = bpy.data.objects.new("l", l); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler(); s.collection.objects.link(o)

for name, b in BOOKS.items():
    if ONLY and name not in ONLY: continue
    for mask in (False, True):
        stage(mask); bind(name, b, mask); bpy.context.scene.render.filepath = f"{OUT}/{name}-{'ink' if mask else 'lit'}.png"; bpy.ops.render.render(write_still=True)
