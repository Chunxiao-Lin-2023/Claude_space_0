"""MeowCoo v3: the two real cats (猫猫 Maomao, 咕咕 Gugu) built procedurally in Blender.

Units: centimetres. The cat faces +X, Y is its left, Z is up, paws on Z = 0.
build_cat(kind) -> the cat's objects (body mesh with a 'coat' colour attribute, eyes, nose, ears) in its rest pose
(standing). Shapes come from a metaball (soft union of ellipsoids / capsules), converted to a mesh and remeshed.
"""
import math

import bmesh
import bpy
from mathutils import Quaternion, Vector, noise

def srgb_(h):
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


# ------------------------------------------------------------------------------------------------- the two cats
CATS = {
    "maomao": dict(       # calico: round and soft, chunky, fluffy medium coat, wide head
        length=0.95, girth=1.12, leg=0.86, head=1.06, neck=1.05, tail_len=1.0, tail_r=1.35, fluff=1.0, fur=0.85,
        eye_iris=srgb_("#c9c35a"), eye_rim=srgb_("#6f7a2c"),       # green-yellow
        nose=srgb_("#e8999b"),
    ),
    "gugu": dict(         # brown mackerel tabby: slimmer, longer, longer legs, short sleek coat
        length=1.0, girth=1.02, leg=0.96, head=1.02, neck=0.95, tail_len=1.12, tail_r=1.05, fluff=0.35, fur=0.36,
        eye_iris=srgb_("#d6a83e"), eye_rim=srgb_("#8a6420"),       # amber
        nose=srgb_("#b8676a"),
    ),
}


def joints(kind):
    """Rest-pose skeleton points (standing) for this cat. Proportions from the photos (04: Maomao side view):
    a deep, round trunk (belly at ~40% of the shoulder height), short visible legs, a big head (semi-realistic but
    cute: about 1.25x a real cat's)."""
    c = CATS[kind]
    L, G, H = c["length"], c["girth"], c["leg"]
    sh_z = 21.0 * H             # shoulder joint height
    hip_z = 21.5 * H
    j = {
        "chest": Vector((10.5 * L, 0, sh_z - 1.0)),
        "mid": Vector((-1.0 * L, 0, sh_z - 0.5)),
        "rump": Vector((-12.5 * L, 0, hip_z)),
        "neck": Vector((14.0 * L, 0, sh_z + 4.5)),
        "head": Vector((18.0 * L, 0, sh_z + 10.0)),
        "tail0": Vector((-20.5 * L, 0, hip_z + 2.5)),
    }
    for s, side in (("l", 1), ("r", -1)):
        y = side * 4.6 * G
        j["sh_" + s] = Vector((11.5 * L, y, sh_z))
        j["elb_" + s] = Vector((10.0 * L, y, sh_z * 0.52))
        j["wr_" + s] = Vector((11.0 * L, y, 2.4))
        j["fpaw_" + s] = Vector((12.2 * L, y, 1.4))
        j["hip_" + s] = Vector((-12.5 * L, side * 5.0 * G, hip_z - 1))
        j["knee_" + s] = Vector((-8.5 * L, side * 5.4 * G, hip_z * 0.50))
        j["hock_" + s] = Vector((-15.0 * L, side * 4.8 * G, 5.5 * H))
        j["hpaw_" + s] = Vector((-12.8 * L, side * 4.6 * G, 1.4))
    return j


def tail_points(kind, n=14, curve=None):
    """Rest: back and down from the rump, then a relaxed curve up at the end (the walking tail in the video).
    curve(u) -> angle in degrees (0 = straight back, + up) along the tail."""
    c = CATS[kind]
    j = joints(kind)
    L = 25.0 * c["tail_len"]
    if curve is None:
        curve = lambda u: -62 + 135 * u * u
    pts = [j["tail0"].copy()]
    for i in range(1, n + 1):
        th = math.radians(curve((i - 0.5) / n))
        pts.append(pts[-1] + Vector((-math.cos(th), 0, math.sin(th))) * (L / n))
    return pts


# --------------------------------------------------------------------------------------------------- geometry
def _mball(name, elems, res=0.5, thresh=0.6):
    mb = bpy.data.metaballs.new(name)
    mb.resolution = res
    mb.render_resolution = res
    mb.threshold = thresh
    ob = bpy.data.objects.new(name, mb)
    bpy.context.scene.collection.objects.link(ob)
    for kind, co, size, rot, stiff in elems:
        e = mb.elements.new(type=kind)
        e.co = co
        if kind == "ELLIPSOID":
            e.radius = 1.0
            e.size_x, e.size_y, e.size_z = size
        elif kind == "CAPSULE":
            e.radius = size[0]
            e.size_x = size[1]
        else:
            e.radius = size[0]
        if rot is not None:
            e.rotation = rot
        e.stiffness = stiff
    return ob


def _capsule(a, b, r, stiff=2.0):
    a, b = Vector(a), Vector(b)
    d = b - a
    q = Vector((1, 0, 0)).rotation_difference(d.normalized())
    return ("CAPSULE", (a + b) / 2, (r, d.length / 2), q, stiff)


def _ell(co, sx, sy, sz, rot=None, stiff=2.0):
    return ("ELLIPSOID", Vector(co), (sx, sy, sz), rot, stiff)


HEAD_R = (7.6, 9.5, 7.4)        # head half-extents (forward, wide, tall) before the cat's head factor


def head_radii(kind):
    Hd = CATS[kind]["head"]
    return tuple(r * Hd for r in HEAD_R)


def body_elements(kind):
    c = CATS[kind]
    G, F, L = c["girth"], c["fluff"], c["length"]
    j = joints(kind)
    E = []
    # trunk: one deep bean (chest, middle, rump overlap strongly: no waist)
    E.append(_ell(j["chest"], 9.5 * G, 8.4 * G, 10.0 * G, stiff=1.2))
    E.append(_ell(j["mid"], 13.0 * L, 8.6 * G, 9.4 * G, stiff=1.2))
    E.append(_ell(j["rump"], 9.6 * G, 8.8 * G, 9.6 * G, stiff=1.2))
    E.append(_capsule(j["rump"] + Vector((0, 0, 1.0)), j["chest"] + Vector((0, 0, 1.0)), 8.4 * G, stiff=1.0))  # spine
    E.append(_ell(j["mid"] + Vector((-2, 0, -4.5 - 1.2 * F)), 11.0 * L, 6.8 * G, 5.0 * G))     # belly / primordial pouch
    # neck and ruff (fluffier cat: a fuller ruff)
    E.append(_ell(j["neck"], 7.0, 7.4 * G, 7.6))
    E.append(_ell(j["neck"] + Vector((2.0, 0, -4.5)), 6.0, 7.4 * G, 5.4 * (1 + 0.25 * F)))
    # head: wide skull, cheeks, muzzle, chin
    h = j["head"]
    a, b, cc = head_radii(kind)
    Hd = c["head"]
    E.append(_ell(h, a, b * (1 + 0.05 * F), cc, stiff=3.0))
    for s in (1, -1):
        E.append(_ell(h + Vector((2.2 * Hd, s * 3.9 * Hd, -2.8 * Hd)), 3.8 * Hd, 3.6 * Hd, 3.3 * Hd, stiff=2.5))
    E.append(_ell(h + Vector((5.2 * Hd, 0, -2.2 * Hd)), 2.6 * Hd, 3.2 * Hd, 2.4 * Hd, stiff=3.0))     # muzzle
    E.append(_ell(h + Vector((4.4 * Hd, 0, -4.3 * Hd)), 2.2 * Hd, 2.2 * Hd, 1.5 * Hd, stiff=2.5))     # chin
    # legs: sturdy
    for s in ("l", "r"):
        E.append(_ell(j["sh_" + s] + Vector((-0.5, 0, -0.5)), 5.0, 3.6 * G, 6.0))                    # shoulder
        E.append(_capsule(j["sh_" + s], j["elb_" + s], 3.8 * G))
        E.append(_capsule(j["elb_" + s], j["wr_" + s], 3.0 * G))
        E.append(_ell(j["fpaw_" + s], 3.3 * G, 2.8 * G, 1.7, stiff=3.0))
        E.append(_ell(j["hip_" + s] + Vector((2.0, 0, -3.5)), 7.2 * G, 4.2 * G, 8.4 * G))            # thigh
        E.append(_capsule(j["knee_" + s], j["hock_" + s], 3.1 * G))
        E.append(_capsule(j["hock_" + s], j["hpaw_" + s], 2.6 * G))
        E.append(_ell(j["hpaw_" + s] + Vector((0.8, 0, 0)), 3.3 * G, 2.6 * G, 1.6, stiff=3.0))
    # tail
    tp = tail_points(kind)
    n = len(tp) - 1
    for i in range(n):
        r = c["tail_r"] * (1.9 - 0.6 * i / n)
        E.append(_capsule(tp[i], tp[i + 1], r, stiff=2.5))
    return E


def head_point(kind, yaw, pitch, inset=0.0):
    """A point on the head ellipsoid surface (yaw: + towards the cat's left, pitch: + up), moved in by inset."""
    h = joints(kind)["head"]
    a, b, c = head_radii(kind)
    y, p = math.radians(yaw), math.radians(pitch)
    d = Vector((a * math.cos(p) * math.cos(y), b * math.cos(p) * math.sin(y), c * math.sin(p)))
    n = Vector((d.x / a / a, d.y / b / b, d.z / c / c)).normalized()
    return h + d - n * inset, n


_BODY = {}
WHISKERS = True      # (off for posed renders: tiny at sprite size)
EYE_R = 1.8          # eye radius (x the head factor)


def on_skin(kind, yaw, pitch):
    """The real skin point (the metaball surface is inside the nominal head ellipsoid) in the direction of
    head_point(yaw, pitch) from the head centre, and the outward direction."""
    h = joints(kind)["head"]
    p, n = head_point(kind, yaw, pitch)
    body = _BODY.get(kind)
    if body is None:
        return p, n
    d = (p - h).normalized()
    ok, loc, nor, idx = body.ray_cast(h + d * 30.0, -d)
    if not ok:
        return p, n
    return loc, n


def eye_spot(kind, side):
    """Where the eye sits (front of the face, wide apart, a little above the muzzle) and which way it looks:
    its front just out of the skin, its edge under it (the fur around makes the lids)."""
    Hd = CATS[kind]["head"]
    er = EYE_R * Hd
    s, n = on_skin(kind, side * 23, 7)
    n = (n + Vector((0.9, 0, 0))).normalized()          # looking more forward than the surface normal
    return s - n * (0.3 * er), n


EYE_SCALE = (0.5, 0.95, 0.72)          # almond


def eye_rotation(n, side):
    return n.to_track_quat("X", "Z") @ Quaternion((1, 0, 0), math.radians(-side * 12))   # outer corner up


def nose_spot(kind):
    h = joints(kind)["head"]
    Hd = CATS[kind]["head"]
    body = _BODY.get(kind)
    guess = h + Vector((7.1 * Hd, 0, -1.2 * Hd))
    if body is None:
        return guess
    d = Vector((1.0, 0, -0.17)).normalized()
    ok, loc, nor, idx = body.ray_cast(h + d * 30.0, -d)
    return loc - d * 0.15 if ok else guess


def fur_groups(body, kind):
    """Vertex groups steering the fur: none over the eyes and the nose, short on the muzzle and the face, long
    on the ruff, belly and tail (the fluffier the cat, the bigger the difference)."""
    c = CATS[kind]
    j = joints(kind)
    h = j["head"]
    Hd = c["head"]
    eyes = [eye_spot(kind, sd)[0] for sd in (1, -1)]
    nose = nose_spot(kind)
    dens = body.vertex_groups.new(name="fur_density")
    leng = body.vertex_groups.new(name="fur_length")
    mw = body.matrix_world
    ruff = j["neck"] + Vector((2, 0, -4))
    for v in body.data.vertices:
        p = mw @ v.co
        d_eye = min((p - e).length for e in eyes)
        d_nose = (p - nose).length
        w = smooth(1.55 * Hd, 2.1 * Hd, d_eye) * smooth(0.9 * Hd, 1.8 * Hd, d_nose)
        dens.add([v.index], w, "REPLACE")
        q = p - h
        face = (1 - smooth(5.0, 8.0, q.length)) * smooth(-2.0, 2.0, q.x)
        ln = 1.0 - 0.6 * face
        ln *= 1.0 + 0.5 * c["fluff"] * (1 - smooth(3.0, 9.0, (p - ruff).length))
        if p.z > 4:
            ln *= 1.0 + 0.4 * c["fluff"] * smooth(j["mid"].z - 4, j["mid"].z - 9, p.z)
        leng.add([v.index], max(0.0, min(1.0, ln / 1.5)), "REPLACE")


def _ear(kind, side):
    """A cone flattened front-to-back: wide base, pointed tip, set on the top corners of the skull and turned
    slightly outwards (cats' ears sit wide)."""
    Hd = CATS[kind]["head"]
    base, n = on_skin(kind, side * 40, 50)
    base = base - n * 0.8
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=3.7 * Hd, radius2=0.3, depth=5.6 * Hd,
                                    location=base + Vector((0, 0, 2.2 * Hd)))
    ob = bpy.context.active_object
    ob.name = "ear_%s" % ("l" if side > 0 else "r")
    ob.scale = (0.45, 1.0, 1.0)
    ob.rotation_euler = (math.radians(side * -14), math.radians(-8), math.radians(side * 12))
    for poly in ob.data.polygons:
        poly.use_smooth = True
    sub = ob.modifiers.new("sub", "SUBSURF")
    sub.levels = sub.render_levels = 1
    return ob
# ------------------------------------------------------------------------------------------------------ colour
def lerp(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def smooth(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def srgb(h):
    """'#rrggbb' -> linear RGB (what Blender's colours are)."""
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


WHITE = srgb("#f2eee6")
BLACK = srgb("#221d1a")
ORANGE = srgb("#c97a3c")
PINK = srgb("#e2a7a4")


def coat_maomao(p, j, tail):
    """Maomao: white base; black cap over eyes and ears split by an orange blaze; black + orange saddle on the
    back and hips; orange tail with dark rings and a dark tip; orange freckles on the whisker pad."""
    col = WHITE
    h = j["head"]
    q = p - h
    nz = noise.noise(p * 0.18) * 1.2
    # head cap: above the eye line, back of the head and ears; white muzzle and lower face
    if q.length < 13 and p.x > j["neck"].x - 3:
        cap = smooth(-4.0, -2.6, q.z - 0.40 * max(0.0, q.x - 3.0) + 0.12 * abs(q.y) + nz * 0.4)
        # muzzle, cheeks below the eyes and chin stay white
        cap *= 1.0 - smooth(2.5, 4.5, q.x - 0.25 * abs(q.y)) * smooth(-1.6, -0.6, -q.z - 0.9 - 0.05 * abs(q.y))
        # the split: a white wedge up between the eyes, narrowing into an orange blaze on the forehead
        wedge = 1.0 - smooth(0.6, 1.4, abs(q.y) - 1.2 * max(0.0, 2.2 - q.z) * smooth(2.0, 5.0, q.x))
        blaze = (1.0 - smooth(0.5, 1.1, abs(q.y + 0.1))) * smooth(1.5, 3.0, q.z)
        darkc = lerp(BLACK, ORANGE, 0.45 * smooth(0.2, 1.0, q.y / 6.0 + nz * 0.4))      # her left: some orange
        c = lerp(darkc, ORANGE, blaze)
        c = lerp(c, WHITE, wedge * (1.0 - smooth(1.8, 3.2, q.z)) * smooth(3.0, 5.0, q.x))
        col = lerp(col, c, cap)
        # freckles on the whisker pad
        for fy in (-1.6, 1.8):
            d = (q - Vector((5.6 * 1.0, fy, -2.4))).length
            col = lerp(col, ORANGE, 0.8 * (1 - smooth(0.35, 0.8, d)))
    # saddle: patches on the back and hips (above the flank line), black and orange
    if p.x < j["chest"].x + 1 and p.z > 0:
        top = p.z - (j["mid"].z - 1.0) + nz * 2.4 + 1.5 * math.sin(p.x * 0.35)
        sad = smooth(-2.5, 0.0, top)
        if sad > 0:
            n2 = noise.noise(Vector((p.x * 0.11, p.y * 0.05, 3.1)))
            black = smooth(-0.35, -0.05, n2 + 0.18 * math.sin(p.x * 0.25 + 1.0))
            c = lerp(ORANGE, BLACK, black)
            col = lerp(col, c, sad)
    # tail: orange with dark rings and a dark tip
    best, bu = 1e9, 0
    for i, tp in enumerate(tail):
        d = (p - tp).length
        if d < best:
            best, bu = d, i / (len(tail) - 1)
    if best < 4.0 and p.x < j["tail0"].x + 3:
        ring = smooth(0.45, 0.75, 0.5 + 0.5 * math.sin(bu * 34.0))
        c = lerp(ORANGE, lerp(BLACK, ORANGE, 0.25), ring * smooth(0.15, 0.3, bu))
        c = lerp(c, BLACK, smooth(0.86, 0.95, bu))
        col = lerp(col, c, smooth(0.05, 0.15, bu))
    return col


TAB_BASE = srgb("#5c4c38")
TAB_LIGHT = srgb("#867459")
TAB_STRIPE = srgb("#18120d")
TAB_RUST = srgb("#a8693c")
TAB_CHIN = srgb("#e6ddcc")


def coat_gugu(p, j, tail):
    """Gugu: brown mackerel tabby. Grey-brown olive base with fine ticking, black vertical stripes on the
    flanks, dark spine line, rust-tinted belly / inner legs, an M on the forehead, lines from the eyes back over
    the cheeks, pale chin and throat, ringed legs and tail, solid black tail tip."""
    h = j["head"]
    q = p - h
    tick = noise.noise(p * 1.7) * 0.06
    col = lerp(TAB_BASE, TAB_LIGHT, 0.35 + tick)
    # belly / inner legs rust, flanks lighter below
    # rust on the belly and the inside of the legs (not the outside of the legs)
    a, b = j["rump"], j["chest"]
    ab = b - a
    tt = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
    d_axis = (p - (a + ab * tt)).length
    trunk = 1.0 - smooth(9.5, 11.0, d_axis)                       # on the trunk (not the legs)
    under = smooth(1.0, -3.0, p.z - (j["mid"].z - 6)) * trunk * (1.0 - smooth(2.5, 4.0, abs(p.y)))
    inner = (1.0 - smooth(1.5, 3.5, abs(p.y))) * smooth(16.0, 10.0, p.z)
    col = lerp(col, TAB_RUST, 0.7 * under)
    # mackerel stripes: vertical bands across the body, wavy
    if j["rump"].x - 9 < p.x < j["chest"].x + 4 and p.z > 6:
        ph = p.x * 1.7 + 2.6 * noise.noise(Vector((p.x * 0.12, p.y * 0.12, p.z * 0.15))) + 0.18 * p.z
        band = smooth(0.58, 0.85, 0.5 + 0.5 * math.sin(ph))
        band *= 0.55 + 0.45 * smooth(-0.3, 0.3, noise.noise(p * 0.35))          # broken, mackerel-like
        band *= smooth(j["mid"].z - 9.0, j["mid"].z - 4.0, p.z)          # fades out low on the flanks
        col = lerp(col, TAB_STRIPE, 0.85 * band)
        spine = 1 - smooth(1.2, 2.6, abs(p.y))
        col = lerp(col, TAB_STRIPE, 0.8 * spine * smooth(j["mid"].z + 4, j["mid"].z + 7, p.z))
    # legs: rings; back of the hind legs dark
    if p.z < j["mid"].z - 6 and abs(p.x - j["mid"].x) > 6:
        ring = smooth(0.6, 0.85, 0.5 + 0.5 * math.sin(p.z * 0.95))
        col = lerp(col, TAB_STRIPE, 0.7 * ring * smooth(2.5, 5.0, p.z))
        if p.x < j["rump"].x - 2 and p.z < 8:
            col = lerp(col, TAB_STRIPE, 0.85 * smooth(-0.5, 0.8, -(p.x - j["hock_l"].x)))
    # head
    if q.length < 13 and p.x > j["neck"].x - 2:
        # forehead stripes: an M (three lines up from the brow) + lines back over the crown
        if q.z > 1.0:
            for fy in (-2.2, 0.0, 2.2):
                d = abs(q.y - fy + 0.25 * fy * (q.z - 1.0) * 0.3)
                col = lerp(col, TAB_STRIPE, 0.85 * (1 - smooth(0.35, 0.8, d)) * smooth(0.8, 2.0, q.z))
        # eye lines back over the cheeks
        for s in (1, -1):
            d = abs((q.z + 0.2) - 0.18 * (q.x - 4.0)) if 0 < s * q.y < 9 else 9
            col = lerp(col, TAB_STRIPE, 0.8 * (1 - smooth(0.3, 0.75, d)) * smooth(2.0, 4.5, abs(q.y))
                       * (1 - smooth(3.5, 5.0, q.x)))
        # pale muzzle, chin and throat
        pale = smooth(-1.0, 0.5, -(q.z + 2.6)) * smooth(2.0, 4.0, q.x)
        col = lerp(col, TAB_CHIN, 0.8 * pale)
    # tail rings and black tip
    best, bu = 1e9, 0
    for i, tp in enumerate(tail):
        d = (p - tp).length
        if d < best:
            best, bu = d, i / (len(tail) - 1)
    if best < 4.0 and p.x < j["tail0"].x + 3:
        ring = smooth(0.4, 0.7, 0.5 + 0.5 * math.sin(bu * 30.0))
        c = lerp(lerp(TAB_BASE, TAB_LIGHT, 0.3), TAB_STRIPE, 0.9 * ring)
        c = lerp(c, TAB_STRIPE, smooth(0.82, 0.9, bu))
        col = lerp(col, c, smooth(0.05, 0.12, bu))
    return col


def paint(ob, kind):
    j = joints(kind)
    tail = tail_points(kind)
    me = ob.data
    # a corner-domain byte colour: what particle hair can read from the skin under it
    attr = me.color_attributes.new("coat", "BYTE_COLOR", "CORNER")
    f = coat_maomao if kind == "maomao" else coat_gugu
    mw = ob.matrix_world
    vc = [f(mw @ v.co, j, tail) for v in me.vertices]
    # dark lids around the eyes (both cats have them)
    Hd = CATS[kind]["head"]
    eyes = [eye_spot(kind, sd)[0] for sd in (1, -1)]
    for i, v in enumerate(me.vertices):
        p = mw @ v.co
        d = min((p - e).length for e in eyes)
        er = EYE_R * Hd
        k = smooth(0.8 * er, 0.92 * er, d) * (1 - smooth(1.0 * er, 1.12 * er, d))
        if k > 0:
            vc[i] = lerp(vc[i], BLACK, 0.85 * k)
    for loop in me.loops:
        c = vc[loop.vertex_index]
        attr.data[loop.index].color = (c[0], c[1], c[2], 1.0)
    me.color_attributes.active_color = attr
    me.color_attributes.render_color_index = me.color_attributes.find("coat")


# ---------------------------------------------------------------------------------------------------- materials
def coat_material(kind):
    c = CATS[kind]
    m = bpy.data.materials.new("coat_" + kind)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    a = nt.nodes.new("ShaderNodeVertexColor")
    a.layer_name = "coat"
    nt.links.new(a.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.78
    try:
        bsdf.inputs["Sheen Weight"].default_value = 0.6 + 0.3 * c["fluff"]
        bsdf.inputs["Sheen Roughness"].default_value = 0.45
        bsdf.inputs["Subsurface Weight"].default_value = 0.08
        bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.5, 0.35)
        bsdf.inputs["Subsurface Scale"].default_value = 0.6
    except KeyError:
        pass
    # fur-like micro bumps
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = 9.0
    tex.inputs["Detail"].default_value = 6.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.25
    nt.links.new(tex.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def simple_material(name, rgb, rough=0.5, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    return m


def ear_material(kind, outer):
    """Local +X (the front of the flattened cone) is the inside of the ear: pink, with a pale furry rim."""
    m = bpy.data.materials.new("ear_" + kind)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.7
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position = 0.53
    cr.elements[0].color = (*outer, 1)
    cr.elements[1].position = 0.9
    cr.elements[1].color = (*lerp(PINK, (0.45, 0.25, 0.25), 0.4), 1)
    e = cr.elements.new(0.58); e.color = (*lerp(outer, WHITE, 0.6), 1)
    e = cr.elements.new(0.68); e.color = (*lerp(PINK, WHITE, 0.25), 1)
    mp = nt.nodes.new("ShaderNodeMapRange")
    mp.inputs["From Min"].default_value = -3.0
    mp.inputs["From Max"].default_value = 3.0
    nt.links.new(sep.outputs["X"], mp.inputs["Value"])
    nt.links.new(mp.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


LID_MATS = {}


def lid_material(kind, radius, col, key):
    """Shell over the eye: fur colour above the upper lid line and below the lower one, transparent between
    (the open eye), dark lash bands along both lines. Lines are in the lid's own Z (up); set_eyes() moves them."""
    m = bpy.data.materials.new("lid_%s_%s" % (kind, key))
    m.use_nodes = True
    nt = m.node_tree
    out = nt.nodes["Material Output"]
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.85
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])
    z = sep.outputs["Z"]

    def node(op, a, b_):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        for i, v in enumerate((a, b_)):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                nt.links.new(v, n.inputs[i])
        return n.outputs[0]

    up = nt.nodes.new("ShaderNodeValue")
    up.name = "up"
    up.outputs[0].default_value = radius * 1.4
    lo = nt.nodes.new("ShaderNodeValue")
    lo.name = "lo"
    lo.outputs[0].default_value = -radius * 1.4
    vis = node("MAXIMUM", node("GREATER_THAN", z, up.outputs[0]), node("LESS_THAN", z, lo.outputs[0]))
    bu = node("LESS_THAN", node("ABSOLUTE", node("SUBTRACT", z, up.outputs[0]), 0), radius * 0.13)
    bl = node("LESS_THAN", node("ABSOLUTE", node("SUBTRACT", z, lo.outputs[0]), 0), radius * 0.07)
    dark = node("MAXIMUM", bu, bl)
    cm = nt.nodes.new("ShaderNodeMix")
    cm.data_type = "RGBA"
    cm.inputs["A"].default_value = (*col, 1)
    cm.inputs["B"].default_value = (0.02, 0.018, 0.016, 1)
    nt.links.new(dark, cm.inputs["Factor"])
    nt.links.new(cm.outputs["Result"], b.inputs["Base Color"])
    nt.links.new(vis, mix.inputs["Fac"])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(b.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    m["radius"] = radius
    LID_MATS.setdefault(kind, []).append(m)
    return m


def set_eyes(kind, openness):
    """1 = open, 0 = shut: the upper lid comes down over the eye and the lower one up a little to meet it."""
    o = max(0.0, min(1.0, openness))
    for m in LID_MATS.get(kind, []):
        r = m["radius"]
        m.node_tree.nodes["up"].outputs[0].default_value = -0.3 * r + o * 1.7 * r
        m.node_tree.nodes["lo"].outputs[0].default_value = -0.3 * r - (min(1.0, o * 2.5)) * 1.1 * r


def eye_material(kind, radius):
    """Iris (colour, darker rim), a big round pupil (desktop-pet cute), glossy cornea."""
    c = CATS[kind]
    m = bpy.data.materials.new("eye_" + kind)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.05
    try:
        b.inputs["Coat Weight"].default_value = 0.6
        b.inputs["Coat Roughness"].default_value = 0.02
    except KeyError:
        pass
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])
    # radial distance from the eye's forward axis (object +X): sqrt(y^2 + z^2)
    my = nt.nodes.new("ShaderNodeMath"); my.operation = "MULTIPLY"
    nt.links.new(sep.outputs["Y"], my.inputs[0]); nt.links.new(sep.outputs["Y"], my.inputs[1])
    mz = nt.nodes.new("ShaderNodeMath"); mz.operation = "MULTIPLY"
    nt.links.new(sep.outputs["Z"], mz.inputs[0]); nt.links.new(sep.outputs["Z"], mz.inputs[1])
    ad = nt.nodes.new("ShaderNodeMath"); ad.operation = "ADD"
    nt.links.new(my.outputs[0], ad.inputs[0]); nt.links.new(mz.outputs[0], ad.inputs[1])
    sq = nt.nodes.new("ShaderNodeMath"); sq.operation = "SQRT"
    nt.links.new(ad.outputs[0], sq.inputs[0])
    dv = nt.nodes.new("ShaderNodeMath"); dv.operation = "DIVIDE"        # 0 at the centre .. 1 at the rim
    nt.links.new(sq.outputs[0], dv.inputs[0])
    dv.inputs[1].default_value = radius
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0
    cr.elements[0].color = (0.01, 0.01, 0.01, 1)          # pupil
    cr.elements[1].position = 0.97
    cr.elements[1].color = (0.02, 0.02, 0.02, 1)
    e = cr.elements.new(0.27); e.color = (0.01, 0.01, 0.01, 1)
    e = cr.elements.new(0.33); e.color = (*c["eye_rim"], 1)
    e = cr.elements.new(0.48); e.color = (*c["eye_iris"], 1)
    e = cr.elements.new(0.80); e.color = (*c["eye_iris"], 1)
    e = cr.elements.new(0.90); e.color = (*c["eye_rim"], 1)
    nt.links.new(dv.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


# ------------------------------------------------------------------------------------------------------- build
def build_cat(kind, voxel=0.42, fur=False):
    mb = _mball("mb_" + kind, body_elements(kind))
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(mb.evaluated_get(dg))
    body = bpy.data.objects.new("body_" + kind, me)
    bpy.context.scene.collection.objects.link(body)
    bpy.data.objects.remove(mb)
    rm = body.modifiers.new("remesh", "REMESH")
    rm.mode = "VOXEL"
    rm.voxel_size = voxel
    rm.use_smooth_shade = True
    sm = body.modifiers.new("smooth", "LAPLACIANSMOOTH")
    sm.lambda_factor = 0.6
    sm.iterations = 6
    bpy.context.view_layer.objects.active = body
    for mname in ("remesh", "smooth"):
        bpy.ops.object.modifier_apply(modifier=mname)
    for p in body.data.polygons:
        p.use_smooth = True
    _BODY[kind] = body
    # eye sockets: cut an almond hollow for each eye, so the whole iris shows while it sits in the face
    for sd in (1, -1):
        p, n = eye_spot(kind, sd)
        er = EYE_R * CATS[kind]["head"]
        bpy.ops.mesh.primitive_uv_sphere_add(radius=er * 1.01, location=p, segments=32, ring_count=16)
        sock = bpy.context.active_object
        sock.rotation_mode = "QUATERNION"
        sock.rotation_quaternion = eye_rotation(n, sd)
        sock.scale = EYE_SCALE
        bo = body.modifiers.new("sock", "BOOLEAN")
        bo.operation = "DIFFERENCE"
        bo.object = sock
        bpy.context.view_layer.objects.active = body
        bpy.ops.object.modifier_apply(modifier="sock")
        bpy.data.objects.remove(sock)
    while body.data.uv_layers:                       # (the cutter's UVs and material slot: not wanted)
        body.data.uv_layers.remove(body.data.uv_layers[0])
    body.data.materials.clear()
    for poly in body.data.polygons:
        poly.material_index = 0
    paint(body, kind)
    fur_groups(body, kind)
    body.data.materials.append(coat_material(kind))
    parts = [body]
    c = CATS[kind]
    Hd = c["head"]
    # ears: outer side the coat there, inner side pink with a pale furry edge
    outer = BLACK if kind == "maomao" else lerp(TAB_BASE, TAB_STRIPE, 0.35)
    for sd in (1, -1):
        e = _ear(kind, sd)
        e.data.materials.append(ear_material(kind, outer))
        parts.append(e)
    # eyes, set into the head (only the front shows)
    er = EYE_R * Hd
    em = eye_material(kind, er)
    for sd in (1, -1):
        p, n = eye_spot(kind, sd)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=er, location=p, segments=32, ring_count=16)
        eye = bpy.context.active_object
        eye.name = "eye_%s" % ("l" if sd > 0 else "r")
        eye.rotation_mode = "QUATERNION"
        eye.rotation_quaternion = eye_rotation(n, sd)
        eye.scale = EYE_SCALE
        eye.data.materials.append(em)
        for poly in eye.data.polygons:
            poly.use_smooth = True
        parts.append(eye)
        # the lid: a shell just over the eye, coat-coloured, shown above a line that moves down to close it
        bpy.ops.mesh.primitive_uv_sphere_add(radius=er * 1.08, location=p + n * 0.14 * er, segments=32, ring_count=16)
        lid = bpy.context.active_object
        lid.name = "lid_%s" % ("l" if sd > 0 else "r")
        lid.rotation_mode = "QUATERNION"
        lid.rotation_quaternion = eye_rotation(n, sd)
        lid.scale = (EYE_SCALE[0] * 1.0, EYE_SCALE[1] * 1.2, EYE_SCALE[2] * 1.2)
        f = coat_maomao if kind == "maomao" else coat_gugu
        up = (eye_rotation(n, sd) @ Vector((0, 0, 1))).normalized()
        rq = eye_rotation(n, sd)
        jj, tt = joints(kind), tail_points(kind)
        cs = [f(p + rq @ Vector((0.4 * er, 0, 0)) + rq @ Vector((0, math.cos(a), math.sin(a))) * 1.5 * er, jj, tt)
              for a in [math.radians(d) for d in (70, 90, 110)]]
        col = sorted(cs, key=lambda c: 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2])[len(cs) // 2]   # the median shade
        lid.data.materials.append(lid_material(kind, er, col, "l" if sd > 0 else "r"))
        for poly in lid.data.polygons:
            poly.use_smooth = True
        parts.append(lid)
    # nose on the front of the muzzle
    h = joints(kind)["head"]
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.75 * Hd, location=nose_spot(kind))
    nose = bpy.context.active_object
    nose.name = "nose"
    nose.scale = (0.45, 1.05, 0.62)
    nose.data.materials.append(simple_material("nose_" + kind, c["nose"], 0.35))
    for poly in nose.data.polygons:
        poly.use_smooth = True
    parts.append(nose)
    parts += mouth_parts(kind)
    if WHISKERS:
        parts += whiskers(kind)
    if fur:
        add_fur(body, kind)
    return parts


def mouth_spot(kind):
    """The front of the muzzle a little below the nose (raycast onto the skin) and the outward direction."""
    h = joints(kind)["head"]
    Hd = CATS[kind]["head"]
    ns = nose_spot(kind)
    body = _BODY.get(kind)
    d = Vector((1.0, 0, 0))
    start = Vector((ns.x + 20, 0, ns.z - 2.3 * Hd))
    if body is not None:
        ok, loc, nor, idx = body.ray_cast(start, -d)
        if ok:
            return loc
    return Vector((ns.x - 0.6 * Hd, 0, ns.z - 2.3 * Hd))


MOUTH = {}


def mouth_parts(kind):
    """An open mouth: a dark oval (with a pink tongue on its floor and two little fangs) set into the muzzle front
    under the nose. Shut, it is scaled flat and sits inside the skin; set_mouth() opens it."""
    Hd = CATS[kind]["head"]
    p = mouth_spot(kind)
    out = []
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=p + Vector((-0.55 * Hd, 0, 0)), segments=24,
                                         ring_count=12)
    m = bpy.context.active_object
    m.name = "mouth"
    m.data.materials.append(simple_material("mouth_" + kind, (0.07, 0.012, 0.016), 0.6))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=p + Vector((-0.35 * Hd, 0, -0.55 * Hd)), segments=20,
                                         ring_count=10)
    tg = bpy.context.active_object
    tg.name = "tongue"
    tg.data.materials.append(simple_material("tongue_" + kind, (0.85, 0.36, 0.42), 0.35))
    for ob in (m, tg):
        for poly in ob.data.polygons:
            poly.use_smooth = True
        out.append(ob)
    MOUTH[kind] = dict(mouth=m, tongue=tg, p=p.copy(), Hd=Hd)
    set_mouth(kind, 0.0, 0.0)
    return out


def set_mouth(kind, open_, tongue=0.0):
    """open_ 0..1 (shut .. a big yawn), tongue 0..1 (out of sight .. hanging out over the lip)."""
    M = MOUTH.get(kind)
    if not M:
        return
    Hd = M["Hd"]
    o = max(0.0, min(1.0, open_))
    tgo = max(0.0, min(1.0, tongue))
    m, tg = M["mouth"], M["tongue"]
    show = o > 0.03
    m.hide_render = not show
    m.scale = (0.9 * Hd, (0.9 + 0.5 * o) * Hd, (0.25 + 1.5 * o) * Hd)
    tg.hide_render = not (show or tgo > 0.03)
    tg.scale = ((0.6 + 0.7 * tgo) * Hd, 0.7 * Hd, 0.38 * Hd)
    # (the parts ride on the head bone; their rest offsets are set once, here only scales change)
    tg["out"] = tgo


def whiskers(kind):
    """Thin pale curves fanning out from the whisker pads (and two above each eye)."""
    Hd = CATS[kind]["head"]
    h = joints(kind)["head"]
    col = (0.95, 0.94, 0.9) if kind == "maomao" else (0.92, 0.9, 0.85)
    m = simple_material("whisker_" + kind, col, 0.4)
    out = []
    for side in (1, -1):
        for i in range(5):
            a = math.radians(-12 + 9 * i)
            root = h + Vector((6.4 * Hd, side * (2.0 + 0.25 * i) * Hd, (-2.0 - 0.22 * i) * Hd))
            L = (7.5 - 0.5 * abs(i - 2)) * Hd
            d = Vector((0.35, side * 0.94, math.sin(-a) * 0.6)).normalized()
            cu = bpy.data.curves.new("wh", "CURVE")
            cu.dimensions = "3D"
            cu.bevel_depth = 0.035
            sp = cu.splines.new("BEZIER")
            sp.bezier_points.add(1)
            p0, p1 = sp.bezier_points
            p0.co = root
            p1.co = root + d * L + Vector((-0.8, 0, -0.9))       # droops and sweeps back
            p0.handle_left_type = p0.handle_right_type = "AUTO"
            p1.handle_left_type = p1.handle_right_type = "AUTO"
            ob = bpy.data.objects.new("whisker", cu)
            bpy.context.scene.collection.objects.link(ob)
            ob.data.materials.append(m)
            out.append(ob)
    return out


def add_fur(body, kind):
    """Short hair particles coloured by the coat attribute of the skin under them."""
    c = CATS[kind]
    ps = body.modifiers.new("fur", "PARTICLE_SYSTEM").particle_system
    st = ps.settings
    st.type = "HAIR"
    st.count = 30000
    target = c["fur"]                             # cm of fur (Maomao fluffy, Gugu short and sleek)
    st.hair_length = target
    st.use_advanced_hair = False
    st.factor_random = 0.25
    st.child_type = "INTERPOLATED"
    st.child_percent = st.rendered_child_count = 5
    st.child_length = 1.0
    st.hair_length = target                       # (after the other settings: hair_length is derived)
    st.roughness_1 = 0.05 + 0.12 * c["fluff"]
    # combed: the hairs lie back along the body and a little down (sleeker the shorter the coat)
    st.object_align_factor = (-0.10 * (1.4 - c["fluff"]), 0.0, -0.05 * (1.4 - c["fluff"]))
    st.roughness_endpoint = 0.1
    st.root_radius = 1.0
    st.tip_radius = 0.0
    st.radius_scale = 0.025
    st.use_hair_bspline = False
    st.display_step = st.render_step = 3
    m = bpy.data.materials.new("fur_" + kind)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    a = nt.nodes.new("ShaderNodeAttribute")
    a.attribute_name = "coat"
    nt.links.new(a.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.6
    body.data.materials.append(m)
    st.material_slot = m.name
    ps.vertex_group_density = "fur_density"
    ps.vertex_group_length = "fur_length"
    st.hair_length = st.hair_length * 1.5          # (the length group is scaled to 0..1 with 1.5 = longest)


def make_fish():
    """Gugu's toy: a plush blue fish (an oval body, a fanned tail, a white eye) ~14 cm long, built along +X."""
    parts = []
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(0, 0, 0), segments=24, ring_count=12)
    b = bpy.context.active_object
    b.scale = (5.0, 1.6, 2.6)
    bpy.ops.object.transform_apply(scale=True)
    parts.append(b)
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=2.6, radius2=0.2, depth=4.0, location=(-6.0, 0, 0),
                                    rotation=(0, math.radians(90), 0))
    tl = bpy.context.active_object
    tl.scale = (1.0, 0.35, 1.0)
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    parts.append(tl)
    blue = simple_material("fish_blue", (0.12, 0.35, 0.85), 0.75)
    for ob in parts:
        ob.data.materials.append(blue)
        for poly in ob.data.polygons:
            poly.use_smooth = True
    for sd in (1, -1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.55, location=(3.2, sd * 1.25, 0.6), segments=12, ring_count=8)
        e = bpy.context.active_object
        e.data.materials.append(simple_material("fish_eye", (0.95, 0.95, 0.95), 0.4))
        parts.append(e)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in parts:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    fish = bpy.context.active_object
    fish.name = "fish"
    return fish
