# -*- coding: utf-8 -*-
"""The second cat model ("写实版"): grown-up proportions, a small head on a tall body, long legs and a long tail,
drawn with a light rig (two-bone legs solved by IK, a tapered spline tail, a head that turns to 3/4) so the same
drawing code serves every pose. Colours come from art.COLORS, so the coat presets keep working.

Coordinates: cat units, origin on the ground under the middle of the cat, y grows downwards (ground y = 0,
the head of a sitting cat at about y = -150). Views: "front" (sitting facing you), "side" (standing / walking,
facing +x; mirror with facing = -1).

A pose is a dict; missing keys take the defaults of its view (FRONT / SIDE below)."""

import math

from PySide6.QtCore import QPointF, QRectF, Qt
from PySide6.QtGui import QBrush, QColor, QLinearGradient, QPainter, QPainterPath, QPen, QRadialGradient

from . import art

LW = 1.5                       # outline width
PI = math.pi


# ---------------------------------------------------------------------------------------------- helpers
def qc(h, a=255):
    c = QColor(h)
    c.setAlpha(a)
    return c


def mix(h1, h2, t):
    a, b = QColor(h1), QColor(h2)
    return QColor(round(a.red() + (b.red() - a.red()) * t), round(a.green() + (b.green() - a.green()) * t),
                  round(a.blue() + (b.blue() - a.blue()) * t))


def dk(h, f):
    """darker by factor f (0..1)"""
    return mix(h, "#2a1f1a", f)


def lt(h, f):
    return mix(h, "#ffffff", f)


def pt(x, y):
    return QPointF(x, y)


def ik2(a, target, l1, l2, bend):
    """Two-bone IK: joint between a and the target; bend = +1 / -1 picks the side the joint goes to."""
    ax, ay = a
    tx, ty = target
    dx, dy = tx - ax, ty - ay
    d = max(1e-6, math.hypot(dx, dy))
    d2 = min(d, l1 + l2 - 1e-3)
    cos_a = (l1 * l1 + d2 * d2 - l2 * l2) / (2 * l1 * d2)
    ang = math.atan2(dy, dx) + bend * math.acos(max(-1.0, min(1.0, cos_a)))
    return ax + l1 * math.cos(ang), ay + l1 * math.sin(ang)


def union(paths):
    out = QPainterPath()
    for q in paths:
        out = out.united(q)
    return out


def capsule_chain(pts, widths):
    """Outline path of a limb through pts with a half-width at each point (round joints, round end)."""
    pieces = []
    for (x0, y0), (x1, y1), w0, w1 in zip(pts, pts[1:], widths, widths[1:]):
        dx, dy = x1 - x0, y1 - y0
        L = max(1e-6, math.hypot(dx, dy))
        nx, ny = -dy / L, dx / L
        seg = QPainterPath()
        seg.moveTo(x0 + nx * w0, y0 + ny * w0)
        seg.lineTo(x1 + nx * w1, y1 + ny * w1)
        seg.lineTo(x1 - nx * w1, y1 - ny * w1)
        seg.lineTo(x0 - nx * w0, y0 - ny * w0)
        seg.closeSubpath()
        pieces.append(seg)
    for (x, y), w in zip(pts, widths):
        e = QPainterPath()
        e.addEllipse(QPointF(x, y), w, w)
        pieces.append(e)
    return union(pieces)


def cubic(p0, p1, p2, p3, t):
    u = 1 - t
    return (u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
            u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1])


def spline_pts(ctrl, n=28):
    """Points along a chain of cubic segments given as [p0, c1, c2, p1, c3, c4, p2, ...]."""
    out = []
    segs = (len(ctrl) - 1) // 3
    for s in range(segs):
        p0, c1, c2, p1 = ctrl[3 * s: 3 * s + 4]
        for i in range(n if s < segs - 1 else n + 1):
            out.append(cubic(p0, c1, c2, p1, i / float(n)))
    return out


def tapered(points, w0, w1, tip_round=True):
    """Filled outline along a polyline, half-width going from w0 to w1."""
    n = len(points)
    left, right = [], []
    for i, (x, y) in enumerate(points):
        if i == 0:
            dx, dy = points[1][0] - x, points[1][1] - y
        elif i == n - 1:
            dx, dy = x - points[i - 1][0], y - points[i - 1][1]
        else:
            dx, dy = points[i + 1][0] - points[i - 1][0], points[i + 1][1] - points[i - 1][1]
        L = max(1e-6, math.hypot(dx, dy))
        nx, ny = -dy / L, dx / L
        t = i / float(n - 1)
        w = w0 + (w1 - w0) * (t ** 0.9)
        left.append((x + nx * w, y + ny * w))
        right.append((x - nx * w, y - ny * w))
    path = QPainterPath()
    path.moveTo(*left[0])
    for q in left[1:]:
        path.lineTo(*q)
    for q in reversed(right):
        path.lineTo(*q)
    path.closeSubpath()
    pieces = [path]
    if tip_round:
        e = QPainterPath()
        ex, ey = points[-1]
        e.addEllipse(QPointF(ex, ey), w1, w1)
        pieces.append(e)
    e = QPainterPath()
    e.addEllipse(QPointF(*points[0]), w0, w0)
    pieces.append(e)
    return union(pieces)


def catmull(pts, n=12):
    """Smooth curve through the joints (Catmull-Rom), so bends are round, not hinged."""
    if len(pts) < 3:
        (x0, y0), (x1, y1) = pts
        return [(x0 + (x1 - x0) * i / float(n), y0 + (y1 - y0) * i / float(n)) for i in range(n + 1)]
    P = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / float(n)
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                                    + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    out.append(tuple(P[-2]))
    return out


def _prof(profile, u):
    """Width at u from knots [(u, a, b), ...] with smooth (cosine) easing between them."""
    for (u0, a0, b0), (u1, a1, b1) in zip(profile, profile[1:]):
        if u <= u1:
            t = 0.0 if u1 == u0 else (u - u0) / (u1 - u0)
            t = 0.5 - 0.5 * math.cos(PI * max(0.0, min(1.0, t)))
            return a0 + (a1 - a0) * t, b0 + (b1 - b0) * t
    return profile[-1][1], profile[-1][2]


def limb_shape(joints, profile, n=12):
    """(fill path, side A polyline, side B polyline, centre line) of a limb through joints whose half-widths
    follow profile [(u, widthA, widthB)] along its length (u = 0 at the first joint, 1 at the last)."""
    c = catmull(joints, n)
    L = [0.0]
    for (x0, y0), (x1, y1) in zip(c, c[1:]):
        L.append(L[-1] + math.hypot(x1 - x0, y1 - y0))
    tot = max(1e-6, L[-1])
    A, B = [], []
    for i, (x, y) in enumerate(c):
        j0, j1 = max(0, i - 1), min(len(c) - 1, i + 1)
        dx, dy = c[j1][0] - c[j0][0], c[j1][1] - c[j0][1]
        d = max(1e-6, math.hypot(dx, dy))
        nx, ny = -dy / d, dx / d
        wa, wb = _prof(profile, L[i] / tot)
        A.append((x + nx * wa, y + ny * wa))
        B.append((x - nx * wb, y - ny * wb))
    path = QPainterPath()
    path.moveTo(*A[0])
    for q in A[1:]:
        path.lineTo(*q)
    # round end cap
    ex, ey = c[-1]
    dx, dy = c[-1][0] - c[-2][0], c[-1][1] - c[-2][1]
    d = max(1e-6, math.hypot(dx, dy))
    r = (math.hypot(A[-1][0] - B[-1][0], A[-1][1] - B[-1][1])) / 2
    path.quadTo(ex + dx / d * r * 1.3, ey + dy / d * r * 1.3, *B[-1])
    for q in reversed(B):
        path.lineTo(*q)
    path.closeSubpath()
    return path, A, B, c


def draw_limb(p, C, joints, profile, brush, from_a=0.0, from_b=0.0, alpha=235, width=LW):
    """Fill the limb; outline only its sides from from_a / from_b (0..1 along it) to the end, so where it grows
    out of the body there is no seam."""
    path, A, B, c = limb_shape(joints, profile)
    p.setPen(Qt.NoPen)
    p.setBrush(brush)
    p.drawPath(path)
    pen = QPen(qc(C["outline"], alpha), width)
    pen.setCapStyle(Qt.RoundCap)
    pen.setJoinStyle(Qt.RoundJoin)
    p.setPen(pen)
    p.setBrush(Qt.NoBrush)
    n = len(A)
    ia, ib = int(from_a * (n - 1)), int(from_b * (n - 1))
    edge = QPainterPath()
    edge.moveTo(*A[ia])
    for q in A[ia + 1:]:
        edge.lineTo(*q)
    ex, ey = c[-1]
    dx, dy = c[-1][0] - c[-2][0], c[-1][1] - c[-2][1]
    d = max(1e-6, math.hypot(dx, dy))
    r = (math.hypot(A[-1][0] - B[-1][0], A[-1][1] - B[-1][1])) / 2
    edge.quadTo(ex + dx / d * r * 1.3, ey + dy / d * r * 1.3, *B[-1])
    for q in reversed(B[ib:-1]):
        edge.lineTo(*q)
    p.drawPath(edge)
    return path


def draw_paw(p, C, x, y, w, h, angle=0.0, col=None, toes=True):
    p.save()
    p.translate(x, y)
    p.rotate(angle)
    paw = QPainterPath()
    paw.moveTo(-w / 2, 0)
    paw.cubicTo(-w / 2, -h * 1.05, w / 2, -h * 1.05, w / 2, 0)
    paw.cubicTo(w / 2, h * 0.32, -w / 2, h * 0.32, -w / 2, 0)
    fill(p, paw, body_brush(C, 0, -h, 0, h * 0.3, col or lt(C["base"], 0.04).name()), C)
    if toes:
        pen = QPen(qc(C["outline"], 140), 0.9)
        pen.setCapStyle(Qt.RoundCap)
        p.setPen(pen)
        for f in (-0.18, 0.04, 0.26):
            p.drawLine(pt(f * w, -h * 0.42), pt(f * w * 1.06, h * 0.12))
    p.restore()


def outline_pen(C, w=LW):
    pen = QPen(qc(C["outline"], 235), w)
    pen.setJoinStyle(Qt.RoundJoin)
    pen.setCapStyle(Qt.RoundCap)
    return pen


def fill(p, path, brush, C, w=LW):
    p.setPen(outline_pen(C, w) if w else Qt.NoPen)
    p.setBrush(brush)
    p.drawPath(path)


def body_brush(C, x0, y0, x1, y1, base=None, shadow=0.18):
    """Soft top-to-bottom shading of a part."""
    base = base or C["base"]
    g = QLinearGradient(x0, y0, x1, y1)
    g.setColorAt(0.0, lt(base, 0.10))
    g.setColorAt(0.55, QColor(base))
    g.setColorAt(1.0, dk(base, shadow))
    return QBrush(g)


# ---------------------------------------------------------------------------------------------- coats
def coat(kind):
    """The pattern drawn on top of a part, clipped to it: list of (shape, colour key, alpha)."""
    return kind


def patches(p, clip, kind, C, where, box):
    """Coat markings inside clip (a QPainterPath). where: 'body', 'head', 'leg_l', 'leg_r', 'tail', 'haunch_l'...
    box = (x0, y0, x1, y1) of the part, so markings follow it when it moves."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    p.save()
    p.setClipPath(clip, Qt.IntersectClip)
    p.setPen(Qt.NoPen)
    if kind == "calico":
        o, b = QColor(C["orange"]), QColor(C["black"])

        def blob(cx, cy, rx, ry, col, rot=0.0):
            p.save()
            p.translate(x0 + cx * w, y0 + cy * h)
            p.rotate(rot)
            path = QPainterPath()
            k = 0.62
            pts = [(rx, 0), (rx * 0.7, ry * 0.95), (-rx * 0.35, ry), (-rx, ry * 0.25), (-rx * 0.8, -ry * 0.8),
                   (rx * 0.25, -ry)]
            path.moveTo(*pts[0])
            for i in range(len(pts)):
                a_, b_ = pts[i], pts[(i + 1) % len(pts)]
                path.quadTo(a_[0] + (b_[0] - a_[0]) * (1 - k) + (b_[1] - a_[1]) * 0.18,
                            a_[1] + (b_[1] - a_[1]) * (1 - k) - (b_[0] - a_[0]) * 0.18,
                            (a_[0] + b_[0]) / 2, (a_[1] + b_[1]) / 2)
            path.closeSubpath()
            p.setBrush(col)
            p.drawPath(path)
            p.restore()

        if where == "head":
            blob(0.18, 0.12, 0.42 * w, 0.42 * h, o, -18)          # orange over the left ear and eye
            blob(0.86, 0.0, 0.22 * w, 0.32 * h, b, 20)            # black right ear
        elif where == "body":
            blob(0.80, 0.18, 0.30 * w, 0.20 * h, b, 25)           # black on the right shoulder
            blob(0.14, 0.62, 0.30 * w, 0.30 * h, o, -10)          # orange on the left side / haunch
            blob(0.92, 0.80, 0.18 * w, 0.18 * h, o, 30)
        elif where == "back":                                     # side view: the back
            blob(0.30, 0.10, 0.32 * w, 0.40 * h, o, 0)
            blob(0.72, 0.18, 0.25 * w, 0.42 * h, b, 10)
        elif where == "haunch_l":
            blob(0.45, 0.35, 0.65 * w, 0.55 * h, o)
        elif where == "tail":
            for i, f in enumerate((0.25, 0.48, 0.70)):
                pass
            p.setBrush(o)
            p.drawRect(QRectF(x0 - 50, y0 - 50, w + 100, h + 100))
            p.setBrush(b)
            p.drawEllipse(QPointF(x1, y0 + 0.35 * h), 0.35 * w, 0.35 * h)
    elif kind == "tabby":
        s = qc(C["stripe"], 200)
        pen = QPen(s, max(2.2, w * 0.07))
        pen.setCapStyle(Qt.RoundCap)
        p.setPen(pen)
        p.setBrush(Qt.NoBrush)
        if where == "head":
            cx = x0 + w / 2
            for dx, l in ((-0.10, 0.16), (0.0, 0.20), (0.10, 0.16)):          # the "M" on the forehead
                p.drawLine(pt(cx + dx * w, y0 + 0.16 * h), pt(cx + dx * w * 1.15, y0 + (0.16 + l) * h))
            pen.setWidthF(max(1.6, w * 0.035))
            p.setPen(pen)
            for sgn in (-1, 1):                                                # cheek stripes
                for k, yy in enumerate((0.60, 0.70)):
                    path = QPainterPath()
                    path.moveTo(cx + sgn * 0.47 * w, y0 + yy * h)
                    path.quadTo(cx + sgn * 0.38 * w, y0 + (yy - 0.02) * h, cx + sgn * 0.30 * w, y0 + (yy + 0.03) * h)
                    p.drawPath(path)
        elif where in ("leg_l", "leg_r", "leg"):
            pen.setWidthF(max(1.8, w * 0.20))
            p.setPen(pen)
            for f in (0.38, 0.55, 0.72):
                p.drawLine(pt(x0 - 4, y0 + f * h), pt(x1 + 4, y0 + f * h + 2))
        elif where == "body":
            pen.setWidthF(max(2.0, w * 0.045))
            p.setPen(pen)
            for sgn in (-1, 1):
                for f in (0.22, 0.36, 0.50):
                    path = QPainterPath()
                    xa = x0 + w / 2 + sgn * w * 0.50
                    path.moveTo(xa, y0 + f * h)
                    path.quadTo(xa - sgn * w * 0.12, y0 + (f + 0.05) * h, xa - sgn * w * 0.20, y0 + (f + 0.13) * h)
                    p.drawPath(path)
        elif where == "back":
            pen.setWidthF(max(2.4, h * 0.10))
            p.setPen(pen)
            for f in (0.16, 0.32, 0.48, 0.64, 0.80):
                path = QPainterPath()
                path.moveTo(x0 + f * w, y0 - 2)
                path.quadTo(x0 + (f - 0.03) * w, y0 + 0.35 * h, x0 + (f + 0.02) * w, y0 + 0.62 * h)
                p.drawPath(path)
        elif where in ("haunch_l", "haunch_r", "haunch"):
            pen.setWidthF(max(2.0, w * 0.10))
            p.setPen(pen)
            p.drawArc(QRectF(x0 + 0.15 * w, y0 + 0.15 * h, 0.7 * w, 0.6 * h), 30 * 16, 120 * 16)
            p.drawArc(QRectF(x0 + 0.28 * w, y0 + 0.30 * h, 0.44 * w, 0.36 * h), 20 * 16, 140 * 16)
        elif where == "tail":
            pass
    p.restore()


def tail_bands(p, clip, kind, C, pts):
    """Rings across the tail (tabby stripes; a calico's tail is orange with a black tip)."""
    p.save()
    p.setClipPath(clip, Qt.IntersectClip)
    p.setPen(Qt.NoPen)
    n = len(pts)
    if kind == "calico":
        p.setBrush(QColor(C["orange"]))
        p.drawPath(clip)
        for f in (0.62, 0.90):
            i = int(f * (n - 1))
            x, y = pts[i]
            p.setBrush(QColor(C["black"]))
            p.drawEllipse(QPointF(x, y), 9, 9)
    elif kind == "tabby":
        for f in (0.22, 0.38, 0.54, 0.70, 0.86, 0.98):
            i = min(n - 1, int(f * (n - 1)))
            x, y = pts[i]
            j = max(0, i - 1)
            dx, dy = x - pts[j][0], y - pts[j][1]
            L = max(1e-6, math.hypot(dx, dy))
            nx, ny = -dy / L, dx / L
            pen = QPen(qc(C["stripe"], 215), 4.2)
            pen.setCapStyle(Qt.FlatCap)
            p.setPen(pen)
            p.drawLine(pt(x + nx * 12, y + ny * 12), pt(x - nx * 12, y - ny * 12))
    p.restore()


# ---------------------------------------------------------------------------------------------- the head
def draw_head(p, C, kind, cx, cy, s=1.0, turn=0.0, tilt=0.0, pose=None):
    """Head centred at (cx, cy). turn: -1 (looking to the left of the screen) .. 0 (at you) .. 1 (to the right).
    pose: eyes (open 0..1), look (dx, dy) -1..1, ears (0 up .. 1 flat back), mood ('', 'angry', 'happy')."""
    pose = pose or {}
    p.save()
    p.translate(cx, cy)
    p.rotate(tilt)
    p.scale(s, s)
    t = max(-1.0, min(1.0, turn))
    sq = 1.0 - 0.18 * abs(t)              # the face narrows a little as it turns
    off = 9.0 * t                         # features slide towards the side it looks at
    ears = pose.get("ears", 0.0)
    mood = pose.get("mood", "")

    # ears (behind the head)
    for side in (-1, 1):
        far = (side * t) < 0
        k = 1.0 - (0.22 * abs(t) if far else 0.0)
        bx = side * 20 * sq + off * 0.5
        flat = ears * side
        tip = (bx + side * (6 + 10 * ears) + flat * 4, -40 * k + 18 * ears)
        b0 = (bx - side * 13 * k, -18)
        b1 = (bx + side * 9, -8 + 4 * ears)
        ear = QPainterPath()
        ear.moveTo(*b0)
        ear.quadTo(b0[0] + (tip[0] - b0[0]) * 0.45 - side * 2, tip[1] + 6, tip[0], tip[1])
        ear.quadTo(tip[0] + side * 3, (tip[1] + b1[1]) / 2, b1[0], b1[1])
        ear.closeSubpath()
        col = C["base"]
        if kind == "calico":
            col = C["orange"] if side < 0 else C["black"]
        elif kind == "tabby":
            col = dk(C["base"], 0.10).name()
        fill(p, ear, QBrush(QColor(col)), C)
        inner = QPainterPath()
        i0 = (b0[0] + (tip[0] - b0[0]) * 0.22, b0[1] - 1)
        i1 = (b1[0] + (tip[0] - b1[0]) * 0.22 - side * 2, b1[1] - 4)
        it = (tip[0] - side * 2, tip[1] + 9)
        inner.moveTo(*i0)
        inner.quadTo((i0[0] + it[0]) / 2 - side * 1.5, (i0[1] + it[1]) / 2, *it)
        inner.quadTo((i1[0] + it[0]) / 2 + side * 1, (i1[1] + it[1]) / 2, *i1)
        inner.closeSubpath()
        p.setPen(Qt.NoPen)
        g = QLinearGradient(0, it[1], 0, i0[1])
        g.setColorAt(0, qc(C["earin"], 200))
        g.setColorAt(1, qc(lt(C["earin"], 0.3).name(), 230))
        p.setBrush(QBrush(g))
        p.drawPath(inner)

    # the face: wide cheeks, a rounder forehead
    face = QPainterPath()
    W = 31 * sq
    face.moveTo(off * 0.3, -30)
    face.cubicTo(W * 0.65 + off * 0.3, -31, W + off * 0.1, -18, W * 1.02 + off * 0.1, -2)          # right temple
    face.cubicTo(W * 1.04, 8, W * 0.86 + off * 0.2, 16, W * 0.55 + off * 0.5, 22)                  # right cheek
    face.cubicTo(W * 0.30 + off * 0.6, 26, -W * 0.30 + off * 0.6, 26, -W * 0.55 + off * 0.5, 22)   # chin
    face.cubicTo(-W * 0.86 + off * 0.2, 16, -W * 1.04, 8, -W * 1.02 + off * 0.1, -2)               # left cheek
    face.cubicTo(-W - off * 0.1, -18, -W * 0.65 + off * 0.3, -31, off * 0.3, -30)
    g = QRadialGradient(off * 0.6 - 4, -12, 40)
    g.setColorAt(0, lt(C["base"], 0.12))
    g.setColorAt(0.7, QColor(C["base"]))
    g.setColorAt(1, dk(C["base"], 0.10))
    fill(p, face, QBrush(g), C)
    patches(p, face, kind, C, "head", (-W, -31, W, 25))
    # muzzle / chin lighter
    p.save()
    p.setClipPath(face)
    p.setPen(Qt.NoPen)
    mz = QRadialGradient(off * 1.05, 11, 17)
    mz.setColorAt(0, qc(C["muzzle"], 245))
    mz.setColorAt(0.7, qc(C["muzzle"], 200))
    mz.setColorAt(1, qc(C["muzzle"], 0))
    p.setBrush(QBrush(mz))
    p.drawEllipse(QPointF(off * 1.05, 12), 19, 14)
    p.restore()

    # eyes
    open_ = pose.get("eyes", 1.0)
    lx, ly = pose.get("look", (t * 0.6, 0.0))
    for side in (-1, 1):
        far = (side * t) < 0
        ew = 9.2 * (1.0 - (0.35 * abs(t) if far else 0.0))
        ex = side * 12.5 * sq + off
        ey = -5.0
        slant = side * (-4 if mood == "angry" else 3)
        p.save()
        p.translate(ex, ey)
        p.rotate(slant)
        eye = QPainterPath()
        top = -7.5 * open_
        if mood == "angry":
            top = -4.2 * open_
        eye.moveTo(-ew, 0)
        eye.cubicTo(-ew * 0.6, top * 1.25, ew * 0.6, top * 1.25, ew, -1)
        eye.cubicTo(ew * 0.6, 7.2 * max(0.15, open_), -ew * 0.6, 7.2 * max(0.15, open_), -ew, 0)
        if open_ < 0.12 or mood == "happy":
            pen = QPen(qc(C["outline"]), 2.0)
            pen.setCapStyle(Qt.RoundCap)
            p.setPen(pen)
            p.setBrush(Qt.NoBrush)
            arc = QPainterPath()
            if mood == "happy":
                arc.moveTo(-ew, 1.5)
                arc.quadTo(0, -6, ew, 1.5)
            else:
                arc.moveTo(-ew, 0.5)
                arc.quadTo(0, 4.5, ew, 0.5)
            p.drawPath(arc)
            p.restore()
            continue
        p.setPen(Qt.NoPen)
        p.setBrush(QColor("#fbf6ea"))
        p.drawPath(eye)
        p.save()
        p.setClipPath(eye)
        ix, iy = lx * 2.6, ly * 2.0 + 0.5
        ig = QRadialGradient(ix, iy + 1.5, 8.5)
        ig.setColorAt(0, QColor(C["eye_hi"]))
        ig.setColorAt(0.75, QColor(C["eye_lo"]))
        ig.setColorAt(1, dk(C["eye_lo"], 0.35))
        p.setBrush(QBrush(ig))
        p.drawEllipse(QPointF(ix, iy), 7.4, 7.6)
        p.setBrush(QColor("#1f1714"))
        pw = pose.get("pupil", 2.4)
        p.drawEllipse(QPointF(ix + lx * 0.6, iy), pw, 6.0)
        p.setBrush(qc("#ffffff", 235))
        p.drawEllipse(QPointF(ix - 2.6, iy - 3.0), 2.0, 2.0)
        p.drawEllipse(QPointF(ix + 2.2, iy + 2.6), 0.9, 0.9)
        p.restore()
        pen = QPen(qc(C["outline"]), 1.9)
        pen.setCapStyle(Qt.RoundCap)
        p.setPen(pen)
        p.setBrush(Qt.NoBrush)
        lid = QPainterPath()
        lid.moveTo(-ew - 0.6, 0.4)
        lid.cubicTo(-ew * 0.6, top * 1.25, ew * 0.6, top * 1.25, ew + 0.8, -1.4)
        p.drawPath(lid)
        p.setPen(QPen(qc(C["outline"], 120), 0.9))
        low = QPainterPath()
        low.moveTo(-ew * 0.8, 1.5)
        low.cubicTo(-ew * 0.5, 7.0 * open_, ew * 0.5, 7.0 * open_, ew * 0.85, 0.5)
        p.drawPath(low)
        p.restore()
    if mood == "angry":
        pen = QPen(qc(C["outline"], 220), 1.6)
        p.setPen(pen)
        for side in (-1, 1):
            ex = side * 12.5 * sq + off
            p.drawLine(pt(ex - side * 9, -14), pt(ex + side * 2, -11))

    # nose and mouth
    nx = off * 1.15
    nose = QPainterPath()
    nose.moveTo(nx - 3.4, 5.0)
    nose.quadTo(nx, 3.6, nx + 3.4, 5.0)
    nose.quadTo(nx + 1.0, 9.0, nx, 9.2)
    nose.quadTo(nx - 1.0, 9.0, nx - 3.4, 5.0)
    p.setPen(QPen(qc(dk(C["nose"], 0.35).name()), 0.9))
    p.setBrush(QColor(C["nose"]))
    p.drawPath(nose)
    pen = QPen(qc(C["outline"], 210), 1.3)
    pen.setCapStyle(Qt.RoundCap)
    p.setPen(pen)
    p.setBrush(Qt.NoBrush)
    m = QPainterPath()
    m.moveTo(nx, 9.2)
    m.lineTo(nx, 11.2)
    if pose.get("mouth") == "open":
        p.drawPath(m)
        mo = QPainterPath()
        mo.moveTo(nx - 4.5, 12.5)
        mo.quadTo(nx, 19, nx + 4.5, 12.5)
        mo.quadTo(nx, 14, nx - 4.5, 12.5)
        p.setBrush(QColor("#8a3f45"))
        p.drawPath(mo)
    else:
        m.moveTo(nx, 11.2)
        m.quadTo(nx - 2.3, 13.6, nx - 4.6, 11.8)
        m.moveTo(nx, 11.2)
        m.quadTo(nx + 2.3, 13.6, nx + 4.6, 11.8)
        p.drawPath(m)
    # whiskers
    pen = QPen(qc("#ffffff" if kind == "tabby" else C["outline"], 150 if kind == "tabby" else 110), 0.8)
    p.setPen(pen)
    for side in (-1, 1):
        far = (side * t) < 0
        L = 22 * (0.55 if far else 1.0)
        for k, dy in enumerate((-1.5, 1.5, 4.5)):
            w0 = pt(nx + side * 7, 9 + dy * 0.6)
            path = QPainterPath()
            path.moveTo(w0)
            path.quadTo(nx + side * (7 + L * 0.5), 8 + dy, nx + side * (7 + L), 7 + dy * 1.8 + k)
            p.drawPath(path)
    p.restore()


# ---------------------------------------------------------------------------------------------- front: sitting
FRONT = dict(head=(0.0, -146.0), turn=0.0, tilt=0.0, lean=0.0, breathe=0.0,
             paw_l=(-12.0, -4.0), paw_r=(12.0, -4.0), tail=0.0, tail_up=0.0, eyes=1.0, look=None, ears=0.0,
             mood="", mouth="", haunch=1.0)


def draw_front(p, C, kind, pose=None, layer="all"):
    """A cat sitting up, facing you (the keyboard pose). paw_l / paw_r: where the front paws are (ground y = 0
    when they rest; lift them to tap keys); lean: degrees, + leans to the screen's right."""
    q = dict(FRONT, **(pose or {}))
    br = q["breathe"]
    p.save()
    lean = q["lean"]
    if layer in ("all", "back"):
        _front_back(p, C, kind, q, br, lean)
    if layer in ("all", "legs"):
        _front_legs(p, C, kind, q, lean)
    p.restore()


def _front_back(p, C, kind, q, br, lean):

    # tail (behind everything): from behind the right haunch, out to the right and up into a soft hook
    sw, up = q["tail"], q["tail_up"]
    ctrl = [(26, -8), (54, -6), (70 + 6 * sw, -26), (64 + 8 * sw, -54 - 10 * up),
            (60 + 9 * sw, -76 - 14 * up), (46 + 14 * sw, -82 - 16 * up), (42 + 18 * sw, -70 - 14 * up)]
    tp = spline_pts(ctrl, 16)
    tail = tapered(tp, 7.2, 5.4)
    fill(p, tail, body_brush(C, 0, -90, 0, 0), C)
    tail_bands(p, tail, kind, C, tp)
    p.setPen(outline_pen(C))
    p.setBrush(Qt.NoBrush)
    p.drawPath(tail)

    p.save()
    p.translate(0, -2)
    p.rotate(lean * 0.35)
    p.translate(0, 2)
    # hind feet sticking out at the sides
    for side in (-1, 1):
        foot = QPainterPath()
        foot.addEllipse(QRectF(side * 41 - 12, -9, 24, 11))
        fill(p, foot, body_brush(C, 0, -10, 0, 2, C["base"]), C)
        if kind == "tabby":
            patches(p, foot, kind, C, "leg", (side * 41 - 12, -9, side * 41 + 12, 2))
        elif kind == "calico" and side < 0:
            pass
    # body: narrow shoulders, wide hips
    sc = 1.0 + 0.012 * br
    body = QPainterPath()
    body.moveTo(-19, -134)
    body.cubicTo(-29, -126, -32, -104, -33, -86)         # neck and shoulder
    body.cubicTo(-35, -62, -47, -44, -46, -22)           # side to the haunch
    body.cubicTo(-46, -8, -38, -1, -24, -1)              # bottom left
    body.lineTo(24, -1)
    body.cubicTo(38, -1, 46, -8, 46, -22)
    body.cubicTo(47, -44, 36, -64, 33, -86)
    body.cubicTo(32, -104, 29, -126, 19, -134)
    body.closeSubpath()
    p.save()
    p.translate(0, -60)
    p.scale(sc, sc)
    p.translate(0, 60)
    g = QRadialGradient(-6, -80, 70)
    g.setColorAt(0, lt(C["base"], 0.10))
    g.setColorAt(0.65, QColor(C["base"]))
    g.setColorAt(1, dk(C["base"], 0.14))
    fill(p, body, QBrush(g), C)
    patches(p, body, kind, C, "body", (-46, -128, 46, 0))
    # haunches: the hind thighs bulge at the sides
    for side in (-1, 1):
        hp = QPainterPath()
        hp.moveTo(side * 22, -52)
        hp.cubicTo(side * 40, -54, side * 48, -34, side * 45, -16)
        hp.cubicTo(side * 43, -4, side * 30, -2, side * 24, -6)
        p.save()
        p.setClipPath(body)
        hg = QLinearGradient(side * 20, 0, side * 46, 0)
        hg.setColorAt(0, qc(dk(C["base"], 0.0).name(), 0))
        hg.setColorAt(1, qc(dk(C["base"], 0.22).name(), 120))
        p.setPen(QPen(qc(C["outline"], 90), 1.1))
        p.setBrush(QBrush(hg))
        p.drawPath(hp)
        p.restore()
    # chest bib
    p.save()
    p.setClipPath(body)
    bib = QRadialGradient(0, -96, 26)
    bib.setColorAt(0, qc(C["belly"], 240))
    bib.setColorAt(0.7, qc(C["belly"], 170))
    bib.setColorAt(1, qc(C["belly"], 0))
    p.setPen(Qt.NoPen)
    p.setBrush(QBrush(bib))
    p.drawEllipse(QPointF(0, -92), 22, 30)
    # shadow between the front legs
    sh = QLinearGradient(0, -60, 0, 0)
    sh.setColorAt(0, qc("#000000", 0))
    sh.setColorAt(1, qc("#000000", 38))
    p.setBrush(QBrush(sh))
    p.drawEllipse(QPointF(0, -14), 14, 30)
    p.restore()
    p.restore()

    p.restore()
    hx, hy = q["head"]
    look = q["look"]
    draw_head(p, C, kind, hx + lean * 0.9, hy + br * 0.6, 1.0, q["turn"], q["tilt"] + lean * 0.4,
              {"eyes": q["eyes"], "look": look if look is not None else (q["turn"] * 0.6, 0.0), "ears": q["ears"],
               "mood": q["mood"], "mouth": q["mouth"]})


FRONT_LEG = [(0.0, 10.5, 10.5), (0.42, 8.6, 8.2), (0.80, 6.2, 6.0), (1.0, 5.8, 5.8)]


def _front_legs(p, C, kind, q, lean):
    """Front legs: shoulder (inside the chest) -> elbow -> wrist, then the paw. Resting they stand straight
    under the chest; a raised paw bends the wrist so the pads face down, the elbow swings out."""
    for side, key in ((-1, "paw_l"), (1, "paw_r")):
        sx, sy = side * 13 + lean * 0.4, -100
        tx, ty = q[key]
        resting = ty > -16 and abs(tx - side * 12) < 12
        wx, wy = tx - side * 0.5, ty - 7.0                    # wrist just above the paw
        if resting:
            ex, ey = sx + side * 1.5, -60
        else:
            # a raised paw comes towards you: the arm is foreshortened, the elbow stays by the body and only
            # bows out a little (no long noodle across the chest)
            mx, my = sx + (wx - sx) * 0.42, sy + (wy - sy) * 0.42
            dx, dy = wx - sx, wy - sy
            d = max(1e-6, math.hypot(dx, dy))
            nx, ny = -dy / d, dx / d
            if nx * side < 0:
                nx, ny = -nx, -ny
            bow = 5.0 + 4.0 * min(1.0, d / 90.0)
            ex, ey = mx + nx * bow, my + ny * bow
        joints = [(sx, sy), (ex, ey), (wx, wy)]
        x0 = min(a for a, b in joints) - 10
        x1 = max(a for a, b in joints) + 10
        g = QRadialGradient(-6, -80, 70)                     # the same light as the body: no seam at the chest
        g.setColorAt(0, lt(C["base"], 0.10))
        g.setColorAt(0.65, QColor(C["base"]))
        g.setColorAt(1, dk(C["base"], 0.14))
        brush = QBrush(g)
        leg = draw_limb(p, C, joints, FRONT_LEG, brush, 0.30 if resting else 0.08, 0.30 if resting else 0.08,
                        120 if resting else 235, 1.1 if resting else LW)
        patches(p, leg, kind, C, "leg_l" if side < 0 else "leg_r", (x0, sy + 0.45 * (ty - sy), x1, ty))
        if kind == "calico" and side > 0:
            p.save()
            p.setClipPath(leg)
            p.setPen(Qt.NoPen)
            p.setBrush(QColor(C["black"]))
            p.drawEllipse(QPointF(sx + 2, sy + 10), 11, 16)
            p.restore()
        ang = 0.0 if resting else max(-25.0, min(25.0, (tx - ex) * 0.6))
        draw_paw(p, C, tx, ty - 1.5, 17.5, 9.0, ang)


# ---------------------------------------------------------------------------------------------- side: standing / walking
SIDE = dict(bodyx=0.0, bodyy=-58.0, pitch=0.0, arch=0.0, head=(52.0, -92.0), turn=0.55, tilt=0.0,
            legs=None, tail=0.0, tail_up=0.0, eyes=1.0, look=None, ears=0.0, mood="", mouth="", puff=0.0)


def walk_legs(ph, stride=26.0, lift=9.0):
    """Paw positions (relative to each hip / shoulder x) of a walk cycle at phase ph (0..1)."""
    out = {}
    for name, off in (("fn", 0.0), ("hn", 0.5), ("ff", 0.5), ("hf", 0.0)):
        t = (ph + off) % 1.0
        if t < 0.62:                                  # on the ground, moving back
            u = t / 0.62
            out[name] = (stride * (0.5 - u), 0.0)
        else:                                         # lifted, swinging forward
            u = (t - 0.62) / 0.38
            out[name] = (stride * (-0.5 + u), -lift * math.sin(u * PI))
    return out


def draw_side(p, C, kind, pose=None, facing=1):
    """A cat standing / walking, seen from the side (head turned 3/4 to you), facing +x (facing=-1 mirrors)."""
    q = dict(SIDE, **(pose or {}))
    p.save()
    if facing < 0:
        p.scale(-1, 1)
    bx, by = q["bodyx"], q["bodyy"]
    arch, puff = q["arch"], q["puff"]
    sh = (bx + 30, by + 4)                   # shoulder joint
    hip = (bx - 32, by + 2 - 6 * arch)       # hip joint
    legs = q["legs"] or {}

    def leg(joint, paw_rel, front, near, ground=0.0):
        jx, jy = joint
        tx, ty = jx + paw_rel[0], ground + paw_rel[1]
        col = C["base"] if near else dk(C["base"], 0.18).name()
        brush = body_brush(C, 0, jy, 0, ty, col)
        if front:
            # shoulder -> elbow (tucked back against the chest) -> wrist -> paw
            wx, wy = tx - 1.5, ty - 8
            ex, ey = ik2((jx, jy), (wx, wy), 25 - 2 * arch, 26, -1)
            joints = [(jx, jy), (ex, ey), (wx, wy)]
            prof = [(0.0, 14 + puff, 13 + puff), (0.40, 8.4, 9.2), (0.62, 6.4, 6.8), (0.92, 5.4, 5.6), (1.0, 5.6, 5.6)]
            path = draw_limb(p, C, joints, prof, brush, 0.30, 0.42 if near else 0.30)
            draw_paw(p, C, tx + 2.5, ty - 1.2, 14.5, 7.6, 0, col if not near else None, toes=near)
        else:
            # hip -> knee (forward) -> hock (the heel, back and up) -> paw: thick thigh, thin long foot
            hx_, hy_ = tx - 9, ty - 19
            kx, ky = ik2((jx, jy), (hx_, hy_), 24, 23, 1)
            joints = [(jx, jy), (kx, ky), (hx_, hy_), (tx - 1, ty - 6)]
            prof = [(0.0, 20 + puff, 20 + puff), (0.24, 15, 13), (0.42, 8.4, 7.8), (0.60, 6.0, 7.4), (0.70, 5.4, 6.2),
                    (0.92, 5.0, 5.0), (1.0, 5.3, 5.3)]
            path = draw_limb(p, C, joints, prof, brush, 0.36, 0.22 if near else 0.30)
            draw_paw(p, C, tx + 1.5, ty - 1.2, 14.5, 7.6, 0, col if not near else None, toes=near)
        xs = [a for a, b in joints]
        patches(p, path, kind, C, "leg", (min(xs) - 10, jy + 12, max(xs) + 10, ty))

    # far legs first
    leg(sh, legs.get("ff", (2.0, 0.0)), True, False)
    leg(hip, legs.get("hf", (-2.0, 0.0)), False, False)

    # tail: from the rump, up and over in an S
    sw, up = q["tail"], q["tail_up"]
    t0 = (hip[0] - 14, hip[1] - 8)
    ctrl = [t0, (t0[0] - 22, t0[1] - 2), (t0[0] - 34 + 4 * sw, t0[1] - 24 - 18 * up),
            (t0[0] - 30 + 8 * sw, t0[1] - 50 - 26 * up),
            (t0[0] - 26 + 12 * sw, t0[1] - 72 - 30 * up), (t0[0] - 10 + 16 * sw, t0[1] - 78 - 30 * up),
            (t0[0] - 6 + 18 * sw, t0[1] - 66 - 26 * up)]
    tp = spline_pts(ctrl, 16)
    tail = tapered(tp, 7.0 + puff * 0.8, 5.6 + puff * 0.8)
    fill(p, tail, body_brush(C, 0, t0[1] - 80, 0, t0[1]), C)
    tail_bands(p, tail, kind, C, tp)
    p.setPen(outline_pen(C))
    p.setBrush(Qt.NoBrush)
    p.drawPath(tail)

    # body: chest, back (arched when angry), belly, rump
    top = by - 20 - 14 * arch - puff
    body = QPainterPath()
    body.moveTo(sh[0] + 14, by - 14)                                       # chest top / neck
    body.cubicTo(sh[0] + 2, top - 4, bx + 4, top - 2, bx - 10, top)        # back
    body.cubicTo(hip[0] - 4, top + 1 + 6 * arch, hip[0] - 18, by - 12, hip[0] - 20, by + 2)    # rump
    body.cubicTo(hip[0] - 20, by + 14, hip[0] - 6, by + 20, hip[0] + 8, by + 18)              # thigh
    body.cubicTo(bx - 2, by + 18 - 4 * arch, bx + 10, by + 23 - 4 * arch, sh[0] - 2, by + 23)  # belly
    body.cubicTo(sh[0] + 13, by + 23, sh[0] + 22, by + 4, sh[0] + 14, by - 14)                # chest
    body.closeSubpath()
    g = QLinearGradient(0, top, 0, by + 22)
    g.setColorAt(0, lt(C["base"], 0.08))
    g.setColorAt(0.55, QColor(C["base"]))
    g.setColorAt(1, dk(C["base"], 0.12))
    fill(p, body, QBrush(g), C)
    patches(p, body, kind, C, "back", (hip[0] - 18, top, sh[0] + 14, by + 20))
    p.save()
    p.setClipPath(body)
    p.setPen(Qt.NoPen)
    belly = QLinearGradient(0, by + 4, 0, by + 22)
    belly.setColorAt(0, qc(C["belly"], 0))
    belly.setColorAt(1, qc(C["belly"], 210))
    p.setBrush(QBrush(belly))
    p.drawRect(QRectF(hip[0] - 30, by + 2, 90, 24))
    p.restore()
    # thigh line
    p.setPen(QPen(qc(C["outline"], 100), 1.1))
    p.setBrush(Qt.NoBrush)
    th = QPainterPath()
    th.moveTo(hip[0] + 10, by - 6)
    th.cubicTo(hip[0] + 14, by + 6, hip[0] + 8, by + 16, hip[0] + 2, by + 18)
    p.drawPath(th)

    # near legs
    leg(hip, legs.get("hn", (2.0, 0.0)), False, True)
    leg(sh, legs.get("fn", (-2.0, 0.0)), True, True)

    # neck + head
    hx, hy = q["head"]
    hx += bx
    hy += by + 56
    neck = capsule_chain([(sh[0] + 6, by - 8), (hx - 4, hy + 10)], [13 + puff, 12])
    fill(p, neck, body_brush(C, 0, hy, 0, by), C, 0)
    p.save()
    p.scale(1, 1)
    draw_head(p, C, kind, hx, hy, 0.84, q["turn"], q["tilt"],
              {"eyes": q["eyes"], "look": q["look"] if q["look"] is not None else (0.7, 0.1), "ears": q["ears"],
               "mood": q["mood"], "mouth": q["mouth"]})
    p.restore()
    p.restore()


# ---------------------------------------------------------------------------------------------- props
def draw_keyboard(p, x, y, w=168, keys_down=(), lit=None, theme="cream"):
    """A small mechanical keyboard, top edge at y. keys_down: (row, col) pressed (drawn lower)."""
    h = w * 0.30
    p.save()
    p.translate(x, y)
    case = QPainterPath()
    case.addRoundedRect(QRectF(-w / 2, 0, w, h), 7, 7)
    p.setPen(QPen(QColor("#2b2826"), 1.4))
    cg = QLinearGradient(0, 0, 0, h)
    cg.setColorAt(0, QColor("#4a4643"))
    cg.setColorAt(1, QColor("#2e2b29"))
    p.setBrush(QBrush(cg))
    p.drawPath(case)
    rows = [14, 14, 13, 12, 8]
    kw = (w - 12) / 14.5
    kh = (h - 9) / 5.2
    for r, n in enumerate(rows):
        x0 = -w / 2 + 6 + (r * 0.25 if r < 4 else 0) * kw
        cx = x0
        for c in range(n):
            ww = kw
            if r == 4 and c == 3:
                ww = kw * 6.0                         # space bar
            elif r == 4:
                ww = kw * 1.1
            elif c == n - 1 and r in (2, 3):
                ww = kw * (1.0 + (14.5 - 0.25 * r - n) * 0.9)
            down = (r, c) in keys_down
            accent = (r == 0 and c == 0) or (r == 2 and c == n - 1) or (r == 4 and c in (0, n - 1))
            kr = QRectF(cx + 0.6, 4 + r * kh * 1.02 + (1.2 if down else 0), ww - 1.2, kh - 1.0)
            p.setPen(QPen(QColor("#9a8f84"), 0.6))
            p.setBrush(QColor("#e9a64f" if accent else ("#d9d0c4" if down else "#f4efe7")))
            p.drawRoundedRect(kr, 1.6, 1.6)
            cx += ww
    p.restore()


def draw_mouse(p, x, y, s=1.0, dx=0.0):
    p.save()
    p.translate(x + dx, y)
    p.scale(s, s)
    body = QPainterPath()
    body.addRoundedRect(QRectF(-11, -1, 22, 30), 11, 11)
    g = QLinearGradient(-11, 0, 11, 0)
    g.setColorAt(0, QColor("#fbf8f2"))
    g.setColorAt(1, QColor("#e6dfd3"))
    p.setPen(QPen(QColor("#8d8378"), 1.2))
    p.setBrush(QBrush(g))
    p.drawPath(body)
    p.drawLine(pt(0, 0), pt(0, 11))
    p.setBrush(QColor("#c9a46a"))
    p.drawRoundedRect(QRectF(-1.6, 3, 3.2, 6), 1.5, 1.5)
    p.restore()


def ground_shadow(p, cx, w, a=50):
    g = QRadialGradient(cx, 0, w)
    g.setColorAt(0, qc("#000000", a))
    g.setColorAt(1, qc("#000000", 0))
    p.setPen(Qt.NoPen)
    p.setBrush(QBrush(g))
    p.drawEllipse(QPointF(cx, 0), w, w * 0.16)
