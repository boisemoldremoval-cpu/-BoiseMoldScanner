"""Path-traced crawl space for the ad (Blender / Cycles, `pip install bpy`).

python scripts/make-mold-texture.py TEXTURES   (once)
python scripts/crawlspace_scene.py VIEW STATE LAYER OUT TEXTURES [scale] [samples]
  VIEW   wide | joist | water | post
  STATE  before | after
  LAYER  flash (light held at the camera) | ambient (daylight) | depth
OUT gets a PNG, or raw float32 metres for depth. Units are metres, z is up.
"""
import math
import random
import sys

import bpy
import numpy as np
from mathutils import Vector

view, state, layer, out, TEX = sys.argv[1:6]
scale = float(sys.argv[6]) if len(sys.argv) > 6 else 1.0
samples = int(sys.argv[7]) if len(sys.argv) > 7 else 160
BEFORE = state == "before"
random.seed(4)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------------------------------------------------------------- materials
class Nodes:
    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.t = self.mat.node_tree
        self.t.nodes.clear()
        self.out = self.t.nodes.new("ShaderNodeOutputMaterial")
        self.bsdf = self.t.nodes.new("ShaderNodeBsdfPrincipled")
        self.link(self.bsdf.outputs[0], self.out.inputs[0])

    def link(self, a, b):
        self.t.links.new(a, b)

    def put(self, value, socket):
        if hasattr(value, "links"):
            self.link(value, socket)
        else:
            socket.default_value = value

    def tex(self, file, uv, color=True):
        n = self.t.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(f"{TEX}/{file}.jpg", check_existing=True)
        if not color:
            n.image.colorspace_settings.name = "Non-Color"
        self.link(uv, n.inputs[0])
        return n.outputs[0]

    def uv(self):
        return self.t.nodes.new("ShaderNodeTexCoord").outputs["UV"]

    def pos(self):
        return self.t.nodes.new("ShaderNodeNewGeometry").outputs["Position"]

    def math(self, op, a, b=0.0, c=0.0):
        n = self.t.nodes.new("ShaderNodeMath")
        n.operation = op
        for v, s in zip((a, b, c), n.inputs):
            self.put(v, s)
        return n.outputs[0]

    def ramp(self, v, lo, hi, a=0.0, b=1.0):
        n = self.t.nodes.new("ShaderNodeMapRange")
        n.interpolation_type = "SMOOTHSTEP"
        for i, x in enumerate((v, lo, hi, a, b)):
            self.put(x, n.inputs[i])
        return n.outputs[0]

    def noise(self, vec, s, detail=6, rough=0.6):
        n = self.t.nodes.new("ShaderNodeTexNoise")
        self.link(vec, n.inputs["Vector"])
        n.inputs["Scale"].default_value = s
        n.inputs["Detail"].default_value = detail
        n.inputs["Roughness"].default_value = rough
        return n.outputs[0]

    def voronoi(self, vec, s):
        n = self.t.nodes.new("ShaderNodeTexVoronoi")
        self.link(vec, n.inputs["Vector"])
        n.inputs["Scale"].default_value = s
        return n.outputs["Distance"], n.outputs["Color"]

    def mix(self, f, a, b, mode="MIX"):
        n = self.t.nodes.new("ShaderNodeMix")
        n.data_type = "RGBA"
        n.blend_type = mode
        self.put(f, n.inputs[0])
        self.put(a, n.inputs[6])
        self.put(b, n.inputs[7])
        return n.outputs[2]

    def hsv(self, c, sat, val):
        n = self.t.nodes.new("ShaderNodeHueSaturation")
        n.inputs["Saturation"].default_value = sat
        self.put(val, n.inputs["Value"])
        self.link(c, n.inputs["Color"])
        return n.outputs[0]

    def normal(self, file, uv, strength, height=None, dist=0.001):
        n = self.t.nodes.new("ShaderNodeNormalMap")
        n.inputs["Strength"].default_value = strength
        self.link(self.tex(file, uv, False), n.inputs["Color"])
        if height is None:
            return n.outputs[0]
        b = self.t.nodes.new("ShaderNodeBump")
        b.inputs["Distance"].default_value = dist
        self.link(height, b.inputs["Height"])
        self.link(n.outputs[0], b.inputs["Normal"])
        return b.outputs[0]

    def finish(self, color, rough, normal=None, spec=0.35):
        self.put(color, self.bsdf.inputs["Base Color"])
        self.put(rough, self.bsdf.inputs["Roughness"])
        self.bsdf.inputs["Specular IOR Level"].default_value = spec
        if normal is not None:
            self.link(normal, self.bsdf.inputs["Normal"])
        return self.mat


def mold(m, color, amount, joints):
    """Colonies from make-mold-texture.py, appearing where the wood is damp.

    joints: "side" is dampest near the subfloor, "ceiling" beside each joist.
    """
    p = m.pos()
    info = m.t.nodes.new("ShaderNodeObjectInfo")

    def vec(op, a, b):
        n = m.t.nodes.new("ShaderNodeVectorMath")
        n.operation = op
        m.put(a, n.inputs[0])
        m.put(b, n.inputs[3 if op == "SCALE" else 1])
        return n.outputs[0]

    # Project straight onto each face, shifted per board so none repeat
    shift = m.t.nodes.new("ShaderNodeCombineXYZ")
    for i, k in enumerate((1.0, 7.3, 3.7)):
        m.link(m.math("MULTIPLY", info.outputs["Random"], k), shift.inputs[i])
    # Object space, because box projection picks its plane from the object normal
    local = m.t.nodes.new("ShaderNodeTexCoord").outputs["Object"]
    at = vec("ADD", vec("SCALE", local, 0.5), shift.outputs[0])

    def box(file, data):
        n = m.t.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(f"{TEX}/{file}.png", check_existing=True)
        n.image.alpha_mode = "CHANNEL_PACKED"
        if data:
            n.image.colorspace_settings.name = "Non-Color"
        n.projection, n.projection_blend = "BOX", 0.0
        m.link(at, n.inputs[0])
        return n

    growth, birth = box("mold_color", False), box("mold_birth", True)
    sep = m.t.nodes.new("ShaderNodeSeparateXYZ")
    m.link(p, sep.inputs[0])
    if joints == "ceiling":
        gap = m.math("PINGPONG", m.math("SUBTRACT", sep.outputs[0], 0.2 - 0.406 * 10), 0.203)
        corner = m.ramp(gap, 0.02, 0.14, 0.34, 0.0)
    else:
        corner = m.ramp(sep.outputs[2], SOFFIT + 0.03, TOP, 0.0, 0.40)
    big = m.ramp(m.noise(p, 2.3, 6, 0.6), 0.40, 0.62)
    damp = m.math("ADD", m.math("ADD", m.math("MULTIPLY", big, 0.95), corner), amount)
    # Tan water stain with a darker rim, under and around the growth
    rag = m.math("ADD", damp, m.math("MULTIPLY", m.math("SUBTRACT", m.noise(p, 11, 8, 0.65), 0.5), 0.5))
    color = m.mix(m.ramp(rag, 0.38, 0.62, 0.0, 0.42), color, (0.16, 0.095, 0.042, 1))
    rim = m.math("MULTIPLY", m.ramp(rag, 0.36, 0.42), m.ramp(rag, 0.42, 0.50, 0.40, 0.0))
    color = m.mix(rim, color, (0.075, 0.042, 0.02, 1))
    # Thin grey-green bloom between the colonies
    bloom = m.math("MULTIPLY", m.ramp(damp, 0.45, 1.0, 0.0, 0.50), m.ramp(m.noise(p, 60, 8, 0.8), 0.40, 0.66))
    color = m.mix(bloom, color, (0.075, 0.078, 0.055, 1))
    alive = m.ramp(m.math("SUBTRACT", damp, birth.outputs[0]), -0.02, 0.05)
    cover = m.math("MULTIPLY", growth.outputs[1], alive)
    return m.mix(m.math("MULTIPLY", cover, 0.96), color, m.mix(1.0, growth.outputs[0], (0.72, 0.72, 0.72, 1), "MULTIPLY")), cover


def lumber(name, amount=None, wet=False, joints="side", file="wood_floor_worn"):
    m = Nodes(name)
    uv = m.uv()
    info = m.t.nodes.new("ShaderNodeObjectInfo")
    # Take the varnish orange out and vary each board
    c = m.hsv(m.tex(f"{file}_diff", uv), 0.70 if file == "wood_floor_worn" else 0.9, m.ramp(info.outputs["Random"], 0, 1, 1.0, 1.5))
    c = m.mix(0.5, c, (0.93, 0.98, 0.86, 1), "MULTIPLY")
    p = m.pos()
    if BEFORE:
        # Years of dust and water marks
        c = m.mix(m.ramp(m.noise(p, 2.3, 7), 0.35, 0.75, 0.05, 0.5), c, (0.15, 0.105, 0.07, 1))
    height = None
    if amount is not None and BEFORE:
        c, height = mold(m, c, amount, joints)
    if wet and BEFORE:
        sep = m.t.nodes.new("ShaderNodeSeparateXYZ")
        m.link(p, sep.inputs[0])
        line = m.math("ADD", sep.outputs[2], m.math("MULTIPLY", m.noise(p, 9, 6), 0.22))
        c = m.mix(m.ramp(line, 0.36, 0.44, 0.82, 0.0), c, (0.022, 0.017, 0.012, 1))
        tide = m.math("MULTIPLY", m.ramp(line, 0.40, 0.435), m.ramp(line, 0.44, 0.49, 0.45, 0))
        c = m.mix(tide, c, (0.42, 0.39, 0.33, 1))
    return m.finish(c, m.math("MAXIMUM", m.tex(f"{file}_rough", uv, False), 0.62), m.normal(f"{file}_nor_gl", uv, 1.0, height, 0.0012), 0.25)


def block():
    m = Nodes("block")
    uv = m.uv()
    c = m.hsv(m.tex("concrete_block_wall_diff", uv), 0.2, 6.5)
    p = m.pos()
    sep = m.t.nodes.new("ShaderNodeSeparateXYZ")
    m.link(p, sep.inputs[0])
    if BEFORE:
        rise = m.math("ADD", sep.outputs[2], m.math("MULTIPLY", m.noise(p, 3, 6), 0.7))
        c = m.mix(m.ramp(rise, 0.45, 0.75, 0.7, 0.0), c, (0.035, 0.033, 0.027, 1))
        c = m.mix(m.math("MULTIPLY", m.ramp(rise, 0.62, 0.75), m.ramp(rise, 0.76, 0.95, 0.5, 0)), c, (0.5, 0.5, 0.47, 1))
    return m.finish(c, 0.9, m.normal("concrete_block_wall_nor_gl", uv, 1.3))


def dirt():
    m = Nodes("dirt")
    uv = m.uv()
    c = m.mix(1.0, m.hsv(m.tex("brown_mud_03_diff", uv), 0.75, 1.9), (1, 0.89, 0.76, 1), "MULTIPLY")
    geo = m.pos()
    sep = m.t.nodes.new("ShaderNodeSeparateXYZ")
    m.link(geo, sep.inputs[0])
    level = m.math("ADD", sep.outputs[2], m.math("MULTIPLY", m.noise(geo, 6), 0.03))
    wet = m.ramp(level, WATER + 0.012, WATER + 0.05, 1.0, 0.0)
    c = m.mix(wet, c, m.mix(1.0, c, (0.3, 0.27, 0.25, 1), "MULTIPLY"))
    return m.finish(c, m.ramp(wet, 0, 1, 0.95, 0.3), m.normal("brown_mud_03_nor_gl", uv, 1.0), 0.5)


def plain(name, color, rough, metal=0.0, spec=0.5):
    m = Nodes(name)
    m.bsdf.inputs["Metallic"].default_value = metal
    p = m.pos()
    c = m.mix(m.ramp(m.noise(p, 14, 6), 0.4, 0.75, 0.0, 0.45 if BEFORE else 0.0), (*color, 1), (0.14, 0.115, 0.09, 1))
    return m.finish(c, rough, None, spec)


def water():
    m = Nodes("water")
    glossy = m.t.nodes.new("ShaderNodeBsdfGlossy")
    glossy.inputs["Roughness"].default_value = 0.015
    clear = m.t.nodes.new("ShaderNodeBsdfTransparent")
    clear.inputs["Color"].default_value = (0.36, 0.29, 0.21, 1)
    fres = m.t.nodes.new("ShaderNodeFresnel")
    fres.inputs[0].default_value = 1.33
    bump = m.t.nodes.new("ShaderNodeBump")
    bump.inputs["Distance"].default_value = 0.0006
    m.link(m.noise(m.pos(), 7, 2), bump.inputs["Height"])
    m.link(bump.outputs[0], glossy.inputs["Normal"])
    mix = m.t.nodes.new("ShaderNodeMixShader")
    for a, b in ((fres.outputs[0], 0), (clear.outputs[0], 1), (glossy.outputs[0], 2)):
        m.link(a, mix.inputs[b])
    # Suspended silt, so the water reads brown instead of black
    silt = m.t.nodes.new("ShaderNodeBsdfDiffuse")
    silt.inputs["Color"].default_value = (0.13, 0.092, 0.055, 1)
    murky = m.t.nodes.new("ShaderNodeMixShader")
    murky.inputs[0].default_value = 0.45
    m.link(clear.outputs[0], murky.inputs[1])
    m.link(silt.outputs[0], murky.inputs[2])
    m.link(murky.outputs[0], mix.inputs[1])
    m.link(mix.outputs[0], m.out.inputs[0])
    return m.mat


def liner():
    m = Nodes("liner")
    m.bsdf.inputs["Subsurface Weight"].default_value = 0.0
    m.bsdf.inputs["Transmission Weight"].default_value = 0.0
    p = m.pos()
    return m.finish(m.mix(m.noise(p, 1.8, 5), (0.70, 0.71, 0.70, 1), (0.80, 0.81, 0.80, 1)), m.ramp(m.noise(p, 6, 4), 0.3, 0.7, 0.28, 0.45), None, 0.5)


# ----------------------------------------------------------------- geometry
def add_mesh(name, verts, faces, mat, uvs=None, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    if uvs is not None:
        layer_ = me.uv_layers.new()
        layer_.data.foreach_set("uv", np.asarray(uvs, dtype=np.float32).ravel())
    me.materials.append(mat)
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


ROWS, ROW0 = 13, 0.0413
def timber(size, loc, mat, axis="Y", rot=(0, 0, 0), bow=0.0):
    """Sawn board: length along `axis`; every face shows one board of the texture."""
    L, W, H = size
    k, u0 = random.randrange(12), random.random()
    seg = 14
    xs = [L * (i / seg - 0.5) for i in range(seg + 1)]
    verts, faces, uvs = [], [], []
    for x in xs:
        b = bow * (1 - (2 * x / L) ** 2)
        for y, z in ((-W / 2, -H / 2), (W / 2, -H / 2), (W / 2, H / 2), (-W / 2, H / 2)):
            verts.append((x, y + b, z))
    span = max(W, H)
    v0, vh = ROW0 + k / ROWS + 0.004, 1 / ROWS - 0.008
    um = 1 / (span * ROWS)
    for i in range(seg):
        for s in range(4):
            a, b = i * 4 + s, i * 4 + (s + 1) % 4
            faces.append((a, a + 4, b + 4, b))
            width = W if s % 2 == 0 else H
            lo = v0 + vh * (0.5 - 0.5 * width / span) + (vh * 0.3 if width < span * 0.5 else 0)
            hi = lo + vh * width / span
            ua, ub = u0 + xs[i] * um, u0 + xs[i + 1] * um
            uvs += [(ua, lo), (ub, lo), (ub, hi), (ua, hi)]
    n = seg * 4
    faces += [(0, 1, 2, 3), (n + 3, n + 2, n + 1, n)]
    uvs += [(0.02, v0), (0.03, v0), (0.03, v0 + vh), (0.02, v0 + vh)] * 2
    ob = add_mesh("timber", verts, faces, mat, uvs)
    bev = ob.modifiers.new("b", "BEVEL")
    bev.width, bev.segments, bev.limit_method = 0.003, 2, "ANGLE"
    turn = {"X": (0, 0, 0), "Y": (0, 0, math.pi / 2), "Z": (0, -math.pi / 2, 0)}[axis]
    ob.rotation_euler = [a + b for a, b in zip(turn, rot)]
    ob.location = loc
    return ob


def tube(points, r, mat):
    if layer == "depth" and r < 0.02:
        return  # thinner than the depth grid, which would tear them
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", r, 6
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(len(points) - 1)
    for bp, p in zip(sp.bezier_points, points):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    cu.materials.append(mat)
    ob = bpy.data.objects.new("tube", cu)
    scene.collection.objects.link(ob)


def quad(verts, mat, uvs):
    return add_mesh("quad", verts, [(0, 1, 2, 3)], mat, uvs)


HW, Y0, Y1 = 2.5, -1.2, 5.2           # half width, front, back
SOFFIT, JH, JW = 0.98, 0.235, 0.038    # joist underside, depth, thickness
TOP = SOFFIT + JH
GIRDER_Y = 2.35
WATER = 0.012

moldy = lumber("joist", 0.10)
moldy_low = lumber("girder", 0.17)
damp = lumber("post", 0.55, wet=True)
cement = block()

# Joists at 16 inches on centre
for i in range(-6, 7):
    timber((Y1 - Y0, JW, JH), (0.2 + i * 0.406 + random.uniform(-0.006, 0.006), (Y0 + Y1) / 2, SOFFIT + JH / 2), moldy, "Y", (random.uniform(-0.012, 0.012), 0, 0), random.uniform(-0.008, 0.008))
# X-bridging
for i in range(-6, 6):
    x = 0.2 + i * 0.406 + 0.203
    for s in (-1, 1):
        ang = s * math.atan2(JH - 0.05, 0.36)
        ob = timber((0.40, 0.06, 0.018), (x, 3.55 + 0.035 * s, SOFFIT + JH / 2), moldy, "X")
        ob.rotation_euler = (0, ang, 0)
# Plank subfloor, laid across the joists
sub = lumber("subfloor", 0.04, joints="ceiling", file="raw_plank_wall")
quad([(-HW, Y0, TOP), (-HW, Y1, TOP), (HW, Y1, TOP), (HW, Y0, TOP)], sub, [(0, 0), (0, 2.7), (2.1, 2.7), (2.1, 0)])
# Doubled girder, posts, shims and footings
for dy in (-0.021, 0.021):
    timber((2 * HW, 0.038, 0.19), (0, GIRDER_Y + dy, SOFFIT - 0.095), moldy_low, "X")
for x in (-0.95, 0.72):
    timber((SOFFIT - 0.19 - 0.17, 0.089, 0.089), (x, GIRDER_Y, (SOFFIT - 0.19 + 0.17) / 2), damp, "Z", (0, 0, 0.05 * x))
    b, t, h = 0.17, 0.10, 0.17
    v = [(x + sx * r, GIRDER_Y + sy * r, z) for z, r in ((-0.05, b), (h, t)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]
    pier = add_mesh("pier", v, f, cement, [(0.30, 0.52), (0.36, 0.52), (0.36, 0.58), (0.30, 0.58)] * 5)
    bev = pier.modifiers.new("b", "BEVEL")
    bev.width, bev.segments = 0.008, 3

# Foundation walls with a screened vent
W2 = 1 / 1.6
def wall(a, b):
    a, b = Vector(a), Vector(b)
    L = (b - a).length
    quad([a, b, b + Vector((0, 0, TOP + 0.1)), a + Vector((0, 0, TOP + 0.1))], cement, [(0, 0), (L * W2, 0), (L * W2, (TOP + 0.1) * W2), (0, (TOP + 0.1) * W2)])
wall((-HW, Y0, -0.1), (-HW, Y1, -0.1))
wall((HW, Y1, -0.1), (HW, Y0, -0.1))
wall((HW, Y0, -0.1), (-HW, Y0, -0.1))
vx, vz, vw, vh_ = -0.12, 0.70, 0.20, 0.10
wall((-HW, Y1, -0.1), (vx - vw, Y1, -0.1))
wall((vx + vw, Y1, -0.1), (HW, Y1, -0.1))
for z0, z1 in ((-0.1, vz - vh_), (vz + vh_, TOP)):
    quad([(vx - vw, Y1, z0), (vx + vw, Y1, z0), (vx + vw, Y1, z1), (vx - vw, Y1, z1)], cement, [(0.2, z0 * W2), (0.2 + 2 * vw * W2, z0 * W2), (0.2 + 2 * vw * W2, z1 * W2), (0.2, z1 * W2)])
steel = plain("steel", (0.32, 0.33, 0.33), 0.5, 0.9)
for i in range(1, 9, 2):
    z = vz - vh_ + 0.012 + i * 0.022
    quad([(vx - vw, Y1 - 0.012, z), (vx + vw, Y1 - 0.012, z), (vx + vw, Y1 + 0.012, z + 0.013), (vx - vw, Y1 + 0.012, z + 0.013)], steel, [(0, 0)] * 4)

# Drain, water lines and cable
copper = plain("copper", (0.55, 0.27, 0.15), 0.38, 1.0)
romex = plain("romex", (0.62, 0.60, 0.53), 0.5)
pvc = plain("pvc", (0.66, 0.65, 0.60), 0.4)
primer = plain("primer", (0.20, 0.07, 0.24), 0.5)
tube([(-1.42, Y0, 0.88), (-1.42, 2.0, 0.84), (-1.42, Y1, 0.80)], 0.045, pvc)
for y in (1.35, 2.9):
    z = 0.84 - (y - 2.0) * 0.0125
    tube([(-1.42, y - 0.06, z), (-1.42, y + 0.06, z)], 0.053, pvc)
    tube([(-1.42, y - 0.075, z), (-1.42, y + 0.075, z)], 0.0465, primer)
for y in (0.9, 1.9, 3.2):
    for s in (-1, 1):
        quad([(-1.42 + s * 0.047, y, 0.80), (-1.42 + s * 0.047, y + 0.02, 0.80), (-1.42 + s * 0.047, y + 0.02, SOFFIT + 0.02), (-1.42 + s * 0.047, y, SOFFIT + 0.02)], steel, [(0, 0)] * 4)
for dx in (0, 0.07):
    tube([(1.36 + dx, Y0, 0.955), (1.36 + dx, Y1, 0.955)], 0.011, copper)
tube([(-0.55 + 0.02 * math.sin(k * 2.1), Y0 + k * 0.6, SOFFIT - 0.008 - 0.022 * (k % 2)) for k in range(6)], 0.006, romex)
tube([(-HW, 1.45, SOFFIT - 0.01), (-1.0, 1.42, SOFFIT - 0.05), (-0.2, 1.47, SOFFIT - 0.008), (0.7, 1.44, SOFFIT - 0.045), (HW, 1.46, SOFFIT - 0.01)], 0.006, romex)

# Daylit garden behind the vent, seen through wire mesh
if layer != "depth":
    g = Nodes("garden")
    em = g.t.nodes.new("ShaderNodeEmission")
    em.inputs[1].default_value = 0.35 if BEFORE else 1.2
    leaf = g.ramp(g.noise(g.pos(), 16, 6), 0.4, 0.62)
    g.link(g.mix(leaf, (0.10, 0.20, 0.05, 1), (0.75, 0.88, 0.80, 1)), em.inputs[0])
    g.link(em.outputs[0], g.out.inputs[0])
    if layer == "ambient":
        quad([(vx - 0.6, Y1 + 0.5, vz - 0.4), (vx + 0.6, Y1 + 0.5, vz - 0.4), (vx + 0.6, Y1 + 0.5, vz + 0.4), (vx - 0.6, Y1 + 0.5, vz + 0.4)], g.mat, [(0, 0)] * 4)

# Dusty cobwebs, and roots and threads hanging from the framing
if BEFORE:
    web = plain("web", (0.62, 0.60, 0.55), 0.9, 0, 0.1)
    root = plain("root", (0.24, 0.17, 0.11), 0.9, 0, 0.1)
    U = random.uniform
    for _ in range(38):
        i, y = random.randrange(-4, 4), U(1.35, 4.2)
        xa, xb = 0.2 + i * 0.406, 0.2 + (i + 1) * 0.406
        hub = Vector((U(xa, xb), y, U(SOFFIT + 0.02, TOP - 0.03)))
        for _ in range(random.randrange(5, 12)):
            end = Vector((random.choice((xa + 0.02, xb - 0.02)), y + U(-0.16, 0.16), U(SOFFIT, TOP - 0.01)))
            mid = (hub + end) / 2 - Vector((0, 0, U(0.005, 0.045)))
            tube([hub, mid, end], U(0.00012, 0.00032), web)
    for _ in range(46):
        x, y = 0.2 + random.randrange(-5, 6) * 0.406 + U(-0.02, 0.02), U(1.3, 4.4)
        n = U(0.05, 0.26)
        tube([(x, y, SOFFIT), (x + U(-0.02, 0.02), y + U(-0.02, 0.02), SOFFIT - n * 0.5), (x + U(-0.05, 0.05), y + U(-0.04, 0.04), SOFFIT - n)], U(0.0005, 0.0014), random.choice((web, root)))
    for x in (-0.95, 0.72):
        for _ in range(16):
            sx, h = random.choice((-1, 1)), U(0.08, 0.3)
            a = Vector((x + sx * 0.045, GIRDER_Y - U(-0.04, 0.045), 0.79 - h))
            b = Vector((x + sx * U(0.1, 0.38), GIRDER_Y - U(0, 0.04), 0.79))
            tube([a, (a + b) / 2 - Vector((0, 0, U(0.01, 0.04))), b], U(0.0002, 0.0005), web)

# ------------------------------------------------------------------- ground
def smooth_noise(x, y, f, seed):
    r = np.random.default_rng(seed)
    out_ = np.zeros_like(x)
    for _ in range(9):
        a, p, k = r.uniform(0, 2 * np.pi), r.uniform(0, 6.3), f * r.uniform(0.6, 1.5)
        out_ += np.sin((x * np.cos(a) + y * np.sin(a)) * k + p)
    return out_ / 9

nx, ny = (900, 1150) if layer != "depth" else (500, 640)
gx, gy = np.meshgrid(np.linspace(-HW, HW, nx), np.linspace(Y0, Y1, ny))
if BEFORE:
    im = bpy.data.images.load(f"{TEX}/brown_mud_03_disp.jpg")
    im.colorspace_settings.name = "Non-Color"
    dw, dh = im.size
    d = np.array(im.pixels[:], dtype=np.float32).reshape(dh, dw, 4)[:, :, 0]
    u, v = gx / 1.9 + 0.08, gy / 1.9 + 0.3
    fx, fy = (u % 1) * dw, (v % 1) * dh
    x0, y0 = fx.astype(int) % dw, fy.astype(int) % dh
    ax, ay = fx % 1, fy % 1
    s = lambda j, i: d[j % dh, i % dw]
    disp = (s(y0, x0) * (1 - ax) + s(y0, x0 + 1) * ax) * (1 - ay) + (s(y0 + 1, x0) * (1 - ax) + s(y0 + 1, x0 + 1) * ax) * ay
    gz = 0.045 + (disp - disp.mean()) * 0.042 + 0.025 * smooth_noise(gx, gy, 2.4, 1)
    bowl = np.exp(-(((gx + 0.28) / 0.62) ** 2 + ((gy - 1.55) / 0.55) ** 2) ** 1.4)
    gz -= 0.075 * bowl
    ground = dirt()
else:
    # Heavy plastic sheet: broad lumps from the soil plus sharp tension folds
    gz = 0.035 + 0.030 * smooth_noise(gx, gy, 2.6, 1) + 0.010 * smooth_noise(gx, 0.45 * gy, 8, 5) + 0.003 * smooth_noise(gx, gy, 21, 8)
    r = np.random.default_rng(21)
    for _ in range(95):
        cx, cy, a = r.uniform(-HW, HW), r.uniform(Y0, Y1), r.normal(0.25, 0.75)
        length, thick, amp = r.uniform(0.25, 1.1), r.uniform(0.014, 0.045), r.uniform(0.003, 0.010)
        along = (gx - cx) * np.cos(a) + (gy - cy) * np.sin(a)
        across = -(gx - cx) * np.sin(a) + (gy - cy) * np.cos(a) + r.uniform(-0.12, 0.12) * along**2 + 0.012 * np.sin(along * r.uniform(5, 11))
        gz += amp * np.exp(-((along / length) ** 4) - np.abs(across) / thick)
    edge = np.minimum(np.minimum(gx + HW, HW - gx), Y1 - gy)
    gz += 0.17 * np.exp(-edge / 0.028)
    for x in (-0.95, 0.72):
        r = np.maximum(np.abs(gx - x), np.abs(gy - GIRDER_Y))
        gz += 0.10 * np.exp(-np.maximum(r - 0.17, 0) / 0.03)
    u, v = gx, gy
    ground = liner()
idx = np.arange(nx * ny).reshape(ny, nx)
F = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
UV = np.stack([u, v], -1).reshape(-1, 2)[F.ravel()]
V = np.stack([gx, gy, gz], -1).reshape(-1, 3)
add_mesh("ground", V.tolist(), F.tolist(), ground, UV, True)

if BEFORE:
    quad([(-1.6, 0.3, WATER), (1.2, 0.3, WATER), (1.2, 2.6, WATER), (-1.6, 2.6, WATER)], water(), [(0, 0)] * 4)
    # Offcuts and rubble left by the builders
    scrap = lumber("scrap", 0.02)
    ground_z = lambda x, y: gz[int((y - Y0) / (Y1 - Y0) * (ny - 1)), int((x + HW) / (2 * HW) * (nx - 1))]
    for x, y, a, L in ((0.95, 1.75, 0.5, 0.42), (-1.25, 2.0, -0.9, 0.55), (0.35, 2.9, 1.2, 0.35), (1.35, 2.75, 0.1, 0.6)):
        timber((L, 0.089, 0.038), (x, y, ground_z(x, y) + 0.018), scrap, "X", (0.05, 0.04, a))
    for _ in range(150):
        x, y, r = random.uniform(-2.2, 2.2), random.uniform(0.6, 4.9), random.uniform(0.006, 0.03) ** 1.0
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(x, y, ground_z(x, y) + r * 0.25))
        ob = bpy.context.object
        ob.scale = (1, random.uniform(0.6, 1), random.uniform(0.45, 0.8))
        ob.rotation_euler = (0.2, 0.3, random.uniform(0, 6))
        for vert in ob.data.vertices:
            vert.co *= random.uniform(0.82, 1.12)
        ob.data.materials.append(cement if random.random() < 0.3 else ground)

# ------------------------------------------------------------ camera, light
VIEWS = {
    "wide": ((0.0, -0.15, 0.50), (0.0, 2.6, 0.36)),
    "joist": ((-0.05, 0.35, 0.42), (0.42, 1.75, 0.74)),
    "water": ((0.12, 0.10, 0.62), (-0.18, 1.75, -0.22)),
    "post": ((0.28, 1.05, 0.42), (0.66, 2.35, 0.20)),
}
eye, look = (Vector(v) for v in VIEWS[view])
cam = bpy.data.cameras.new("cam")
cam.sensor_fit, cam.angle, cam.clip_start = "VERTICAL", math.radians(76), 0.02
cam_ob = bpy.data.objects.new("cam", cam)
cam_ob.location = eye
cam_ob.rotation_euler = (look - eye).to_track_quat("-Z", "Y").to_euler()
scene.collection.objects.link(cam_ob)
scene.camera = cam_ob
bpy.context.view_layer.update()


def light(kind, loc, power, color, target=None, **kw):
    l = bpy.data.lights.new("l", kind)
    l.energy, l.color = power, color
    for k, val in kw.items():
        setattr(l, k, val)
    ob = bpy.data.objects.new("l", l)
    ob.location = loc
    if target is not None:
        ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = False
    scene.collection.objects.link(ob)


world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value, bg.inputs[1].default_value = (0.62, 0.78, 1, 1), 0.0
if layer == "flash":
    hand = cam_ob.matrix_world @ Vector((0.13, -0.10, 0.0))
    light("SPOT", hand, 95, (1.0, 0.95, 0.86), look, spot_size=math.radians(150), spot_blend=0.6, shadow_soft_size=0.018)
else:
    bg.inputs[1].default_value = 2.2
    light("AREA", (vx, Y1 + 0.25, vz + 0.12), 26, (0.72, 0.86, 1), (vx, 2.0, 0.1), size=0.45)
    if not BEFORE:
        for x, y in ((-0.35, 0.2), (0.5, 1.9), (-0.4, 3.6)):
            light("AREA", (x, y, SOFFIT - 0.03), 9, (1, 0.93, 0.83), (x, y, 0), size=0.22)
            light("POINT", (x, y, 0.62), 4.5, (1, 0.93, 0.83), shadow_soft_size=0.09)

# ------------------------------------------------------------------- render
W, H = int(1240 * scale), int(2204 * scale)
scene.render.engine = "CYCLES"
scene.render.resolution_x, scene.render.resolution_y = W, H
c = scene.cycles
c.samples, c.use_adaptive_sampling, c.adaptive_threshold = samples, True, 0.02
c.max_bounces, c.diffuse_bounces, c.glossy_bounces = 6, 4, 3
c.sample_clamp_indirect, c.caustics_reflective, c.caustics_refractive = 4.0, False, False
c.use_denoising, c.denoiser = True, "OPENIMAGEDENOISE"

if layer == "depth":
    # Distance along the view axis on a coarse grid, for the parallax mesh
    dg = bpy.context.evaluated_depsgraph_get()
    N, M = 271, 481
    half = math.tan(cam.angle / 2)
    mw = cam_ob.matrix_world
    res = np.zeros((M, N), np.float32)
    for j in range(M):
        for i in range(N):
            d = Vector(((2 * i / (N - 1) - 1) * half * W / H, (1 - 2 * j / (M - 1)) * half, -1))
            dn = d.normalized()
            hit, loc_, *_ = scene.ray_cast(dg, mw.translation, (mw.to_3x3() @ dn))
            res[j, i] = (loc_ - mw.translation).length * -dn.z if hit else 6.0
    # Soften silhouettes so they stretch smoothly instead of stair-stepping
    pad = np.pad(res, 1, mode="edge")
    res = sum(pad[1 + j : M + 1 + j, 1 + i : N + 1 + i] * w * v for j, w in ((-1, 0.25), (0, 0.5), (1, 0.25)) for i, v in ((-1, 0.25), (0, 0.5), (1, 0.25)))
    res.astype(np.float32).tofile(out)
else:
    # Plain sRGB encoding; tone mapping happens when the layers are combined
    scene.view_settings.view_transform = "Standard"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.view_settings.exposure = {"flash": -0.4, "ambient": 1.5 if BEFORE else -1.0}[layer]
    scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
