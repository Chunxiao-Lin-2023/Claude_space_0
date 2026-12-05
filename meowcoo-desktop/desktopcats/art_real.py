# -*- coding: utf-8 -*-
"""The second cat model (新模型): a big bean-shaped head, big round eyes, one soft pear-shaped silhouette, legs as
shaded columns, a round tube of a tail, soft-edged coat markings and a thin light outline. Few lines, soft shading,
big squash-and-stretch in the poses. Colours come from art.COLORS, so the coat presets keep working.

Coordinates: cat units, origin on the ground under the middle of the cat, y grows downwards (ground y = 0; a sitting
cat is about 170 units tall). Views: draw_front (sitting, facing you: the keyboard pose) and draw_side (standing /
walking, facing +x; facing = -1 mirrors). A pose is a dict; missing keys take FRONT / SIDE defaults."""

import math

from PySide6.QtCore import QPointF, QRectF, Qt
from PySide6.QtGui import QBrush, QColor, QLinearGradient, QPainterPath, QPen, QRadialGradient

PI = math.pi
LINE = 1.15                     # outline width
LINE_A = 150                    # outline alpha: light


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
    return mix(h, "#2a1f1a", f)


def lt(h, f):
    return mix(h, "#ffffff", f)


def pt(x, y):
    return QPointF(x, y)


def ease(x):
    return 0.5 - 0.5 * math.cos(PI * max(0.0, min(1.0, x)))


def outline(C, w=LINE, a=LINE_A):
    pen = QPen(qc(C["outline"], a), w)
    pen.setJoinStyle(Qt.RoundJoin)
    pen.setCapStyle(Qt.RoundCap)
    return pen


def ik2(a, target, l1, l2, bend):
    ax, ay = a
    tx, ty = target
    dx, dy = tx - ax, ty - ay
    d = max(1e-6, math.hypot(dx, dy))
    d2 = min(d, l1 + l2 - 1e-3)
    cos_a = (l1 * l1 + d2 * d2 - l2 * l2) / (2 * l1 * d2)
    ang = math.atan2(dy, dx) + bend * math.acos(max(-1.0, min(1.0, cos_a)))
    return ax + l1 * math.cos(ang), ay + l1 * math.sin(ang)


def catmull(pts, n=12):
    """Smooth curve through the given points (Catmull-Rom): bends are round, never hinged."""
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


def tube(points, w0, w1, round_start=True):
    """A soft tube along points: half-width from w0 to w1 (eased), round end (and start)."""
    c = catmull(points, 10) if len(points) > 2 else catmull(points, 12)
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
        w = w0 + (w1 - w0) * ease(L[i] / tot)
        A.append((x + nx * w, y + ny * w))
        B.append((x - nx * w, y - ny * w))
    path = QPainterPath()
    path.moveTo(*A[0])
    for q in A[1:]:
        path.lineTo(*q)
    ex, ey = c[-1]
    dx, dy = c[-1][0] - c[-2][0], c[-1][1] - c[-2][1]
    d = max(1e-6, math.hypot(dx, dy))
    path.cubicTo(A[-1][0] + dx / d * w1 * 1.3, A[-1][1] + dy / d * w1 * 1.3,
                 B[-1][0] + dx / d * w1 * 1.3, B[-1][1] + dy / d * w1 * 1.3, *B[-1])
    for q in reversed(B[:-1]):
        path.lineTo(*q)
    if round_start:
        sx, sy = c[0]
        dx, dy = c[1][0] - sx, c[1][1] - sy
        d = max(1e-6, math.hypot(dx, dy))
        path.cubicTo(B[0][0] - dx / d * w0 * 1.3, B[0][1] - dy / d * w0 * 1.3,
                     A[0][0] - dx / d * w0 * 1.3, A[0][1] - dy / d * w0 * 1.3, *A[0])
    path.closeSubpath()
    return path, c


def soft_spot(p, x, y, rx, ry, col, a=255, hard=0.55, rot=0.0):
    """A coat marking with a soft (airbrushed) edge."""
    p.save()
    p.translate(x, y)
    p.rotate(rot)
    p.scale(1.0, ry / float(rx))
    g = QRadialGradient(0, 0, rx)
    g.setColorAt(0, qc(QColor(col).name(), a))
    g.setColorAt(hard, qc(QColor(col).name(), a))
    g.setColorAt(1, qc(QColor(col).name(), 0))
    p.setPen(Qt.NoPen)
    p.setBrush(QBrush(g))
    p.drawEllipse(QPointF(0, 0), rx, rx)
    p.restore()


def soft_stroke(p, pts, w, col, a=170):
    """A soft stripe: a few strokes of falling alpha on top of each other."""
    path = QPainterPath()
    path.moveTo(*pts[0])
    if len(pts) == 3:
        path.quadTo(pt(*pts[1]), pt(*pts[2]))
    else:
        for q in pts[1:]:
            path.lineTo(*q)
    p.setBrush(Qt.NoBrush)
    for k, f in ((1.8, 0.25), (1.3, 0.45), (1.0, 0.8)):
        pen = QPen(qc(QColor(col).name(), int(a * f)), w * k)
        pen.setCapStyle(Qt.RoundCap)
        p.setPen(pen)
        p.drawPath(path)


def points_col(C):
    """Paw / leg-end colour: a little darker than the coat (a white coat only a touch, warm)."""
    b = QColor(C["base"])
    return mix(C["base"], "#b99a86", 0.30) if b.lightness() > 200 else dk(C["base"], 0.20)


# ---------------------------------------------------------------------------------------------- the head
HEAD_W, HEAD_H = 40.0, 33.0        # half width / half height of the bean


def head_shape(turn=0.0):
    """A bean: wide and round, a little flatter on top, the cheeks fullest just below the eyes."""
    w, h = HEAD_W * (1.0 - 0.06 * abs(turn)), HEAD_H
    s = QPainterPath()
    s.moveTo(0, -h)
    s.cubicTo(w * 0.62, -h, w, -h * 0.66, w, -h * 0.05)
    s.cubicTo(w, h * 0.55, w * 0.62, h, 0, h)
    s.cubicTo(-w * 0.62, h, -w, h * 0.55, -w, -h * 0.05)
    s.cubicTo(-w, -h * 0.66, -w * 0.62, -h, 0, -h)
    s.closeSubpath()
    return s


def ear_shapes(turn=0.0, flat=0.0):
    out = []
    for side in (-1, 1):
        far = side * turn < 0
        k = 1.0 - (0.25 * abs(turn) if far else 0.0)
        bx0, bx1 = side * 13, side * 37 * (1.0 - 0.06 * abs(turn))
        by0, by1 = -HEAD_H * 0.92, -HEAD_H * 0.38
        tx = side * (31 + 12 * flat) + turn * 4
        ty = -HEAD_H - 21 * k + 16 * flat
        e = QPainterPath()
        e.moveTo(bx0, by0)
        e.quadTo(side * 19 + turn * 2, ty + 7, tx - side * 3.5, ty + 3.5)
        e.quadTo(tx - side * 0.5, ty - 0.5, tx + side * 1.5, ty + 4.5)
        e.quadTo(side * 40, (ty + by1) / 2, bx1, by1)
        e.closeSubpath()
        out.append((side, e))
    return out


def draw_head(p, C, kind, cx, cy, s=1.0, turn=0.0, tilt=0.0, pose=None, outline_chin=True):
    """Head centred at (cx, cy). turn -1..1 (towards the screen's left / right), pose: eyes (open 0..1),
    look (dx, dy) -1..1, ears (0 up .. 1 flat back), mood ('', 'angry', 'happy'), mouth ('' / 'open')."""
    pose = pose or {}
    t = max(-1.0, min(1.0, turn))
    p.save()
    p.translate(cx, cy)
    p.rotate(tilt)
    p.scale(s, s)
    base = C["base"]
    # ears: one solid colour, a soft darker tip; behind the head
    for side, e in ear_shapes(t, pose.get("ears", 0.0)):
        col = base
        if kind == "calico":
            col = C["orange"] if side < 0 else C["black"]
        g = QLinearGradient(0, -HEAD_H - 30, 0, -HEAD_H * 0.4)
        if kind == "tabby":
            g.setColorAt(0, dk(base, 0.35))
            g.setColorAt(1, QColor(base))
        else:
            g.setColorAt(0, dk(col, 0.10))
            g.setColorAt(1, QColor(col))
        p.setPen(outline(C))
        p.setBrush(QBrush(g))
        p.drawPath(e)
    face = head_shape(t)
    g = QRadialGradient(-6 + 10 * t, -8, 50)
    g.setColorAt(0, lt(base, 0.10))
    g.setColorAt(0.65, QColor(base))
    g.setColorAt(1, dk(base, 0.10))
    p.setPen(Qt.NoPen)
    p.setBrush(QBrush(g))
    p.drawPath(face)
    p.save()
    p.setClipPath(face)
    off = 12.0 * t
    if kind == "calico":
        soft_spot(p, -22 + off * 0.3, -20, 26, 22, C["orange"], 255, 0.62, -15)
        soft_spot(p, 26 + off * 0.3, -26, 18, 14, C["black"], 255, 0.6, 20)
    elif kind == "tabby":
        for dx in (-7, 0, 7):                                          # soft "M" on the forehead
            soft_stroke(p, [(dx + off * 0.4, -31), (dx * 1.1 + off * 0.4, -17)], 2.6, C["stripe"], 150)
        for side in (-1, 1):
            for yy in (2, 9):
                soft_stroke(p, [(side * 41, yy - 3), (side * 33, yy - 3), (side * 27, yy + 1)], 2.0, C["stripe"], 120)
    # a lighter muzzle and chin, airbrushed
    soft_spot(p, off * 0.9, 16, 24, 15, C["muzzle"], 235, 0.35)
    # a little shadow under the chin edge
    p.restore()
    if outline_chin:
        p.setPen(outline(C))
        p.setBrush(Qt.NoBrush)
        p.drawPath(face)
    else:
        # outline only the upper part of the head (it melts into the body below)
        p.save()
        p.setClipRect(QRectF(-60, -60, 120, 60 + HEAD_H * 0.35))
        p.setPen(outline(C))
        p.setBrush(Qt.NoBrush)
        p.drawPath(face)
        p.restore()

    # eyes: big, round, flat colour, big black pupil, a highlight
    mood = pose.get("mood", "")
    open_ = pose.get("eyes", 1.0)
    lx, ly = pose.get("look", (t * 0.7, 0.0))
    for side in (-1, 1):
        far = side * t < 0
        sx = 1.0 - (0.42 * abs(t) if far else 0.0)          # the far eye narrows as the head turns
        ex = side * 17.5 * (1.0 - 0.10 * abs(t)) + 14 * t
        ey = 2.0
        r = 11.5
        p.save()
        p.translate(ex, ey)
        p.scale(sx, 1.0)
        if open_ < 0.15 or mood == "happy":
            pen = QPen(qc(C["outline"], 230), 2.4)
            pen.setCapStyle(Qt.RoundCap)
            p.setPen(pen)
            p.setBrush(Qt.NoBrush)
            arc = QPainterPath()
            if mood == "happy":
                arc.moveTo(-r * 0.8, 2)
                arc.quadTo(0, -8, r * 0.8, 2)
            else:
                arc.moveTo(-r * 0.8, 0)
                arc.quadTo(0, 5, r * 0.8, 0)
            p.drawPath(arc)
            p.restore()
            continue
        eye = QPainterPath()
        top = -r * open_
        if mood == "angry":                                  # flat top lid, slanting down to the nose
            eye.moveTo(-r, -r * 0.25 + side * 3.5)             # the inner corner (by the nose) lower: a glare
            eye.lineTo(r, -r * 0.25 - side * 3.5)
            eye.cubicTo(r, r * 1.2, -r, r * 1.2, -r, -r * 0.25 + side * 3.5)
        else:
            eye.addEllipse(QRectF(-r, top, 2 * r, r - top))
        ig = QRadialGradient(-2, -2, r * 1.2)
        ig.setColorAt(0, lt(C["eye_hi"], 0.15))
        ig.setColorAt(0.7, QColor(C["eye_hi"]))
        ig.setColorAt(1, QColor(C["eye_lo"]))
        p.setPen(QPen(qc(dk(C["eye_lo"], 0.55).name(), 200), 1.0))
        p.setBrush(QBrush(ig))
        p.drawPath(eye)
        p.save()
        p.setClipPath(eye)
        px_, py_ = lx * 3.2, ly * 2.6
        pw = pose.get("pupil", 4.8)
        p.setPen(Qt.NoPen)
        p.setBrush(QColor("#17110f"))
        p.drawEllipse(QPointF(px_, py_ + (r * (1 - open_)) * 0.5), pw, 8.6)
        p.setBrush(qc("#ffffff", 240))
        p.drawEllipse(QPointF(px_ - 3.6, py_ - 4.6), 2.7, 2.7)
        p.setBrush(qc("#ffffff", 200))
        p.drawEllipse(QPointF(px_ + 3.4, py_ + 4.2), 1.2, 1.2)
        p.restore()
        p.restore()
    # nose: a tiny rounded triangle; no mouth unless it meows
    nx = 13 * t
    nose = QPainterPath()
    nose.moveTo(nx - 2.8, 12.6)
    nose.quadTo(nx, 11.6, nx + 2.8, 12.6)
    nose.quadTo(nx + 0.8, 15.6, nx, 15.8)
    nose.quadTo(nx - 0.8, 15.6, nx - 2.8, 12.6)
    p.setPen(Qt.NoPen)
    p.setBrush(QColor(C["nose"]))
    p.drawPath(nose)
    if pose.get("mouth") == "open":
        mo = QPainterPath()
        mo.moveTo(nx - 4.5, 18.0)
        mo.quadTo(nx, 26, nx + 4.5, 18.0)
        mo.quadTo(nx, 19.5, nx - 4.5, 18.0)
        p.setPen(QPen(qc(C["outline"], 180), 1.0))
        p.setBrush(QColor("#8a3f45"))
        p.drawPath(mo)
    # whiskers: three thin lines each side, out through the cheek edge
    p.setBrush(Qt.NoBrush)
    wcol = "#3a302b" if kind != "tabby" else "#2c241e"
    for side in (-1, 1):
        far = side * t < 0
        L = 22 * (0.6 if far else 1.0)
        x0 = side * (HEAD_W - 10) + 8 * t
        for k, (dy, bend) in enumerate(((7, -2.5), (11, 0.0), (15, 2.5))):
            pen = QPen(qc(wcol, 170), 0.85)
            p.setPen(pen)
            w = QPainterPath()
            w.moveTo(x0, dy)
            w.quadTo(x0 + side * L * 0.55, dy + bend * 0.4 - 1, x0 + side * L, dy + bend * 1.6)
            p.drawPath(w)
    p.restore()


# ---------------------------------------------------------------------------------------------- front: sitting
FRONT = dict(head=(0.0, -128.0), turn=0.0, tilt=0.0, lean=0.0, breathe=0.0, squash=0.0,
             paw_l=None, paw_r=None, tail=0.0, tail_up=0.0, eyes=1.0, look=None, ears=0.0, mood="", mouth="")


def front_body():
    """One pear: narrow under the head, wide and round at the bottom."""
    b = QPainterPath()
    b.moveTo(-26, -112)
    b.cubicTo(-34, -92, -40, -70, -46, -44)
    b.cubicTo(-51, -22, -48, -2, -30, -1)
    b.lineTo(30, -1)
    b.cubicTo(48, -2, 51, -22, 46, -44)
    b.cubicTo(40, -70, 34, -92, 26, -112)
    b.closeSubpath()
    return b


def _leg_column(p, C, kind, x, top, bottom, w, lifted=False):
    """A front leg resting: a column inside the body, darker towards the paw, no outline."""
    g = QLinearGradient(0, top, 0, bottom)
    g.setColorAt(0.0, qc(points_col(C).name(), 0))
    g.setColorAt(0.45, qc(points_col(C).name(), 70))
    g.setColorAt(1.0, qc(points_col(C).name(), 150))
    p.setPen(Qt.NoPen)
    p.setBrush(QBrush(g))
    p.drawRoundedRect(QRectF(x - w / 2, top, w, bottom - top), w / 2, w / 2)
    if kind == "tabby":
        for f in (0.45, 0.62, 0.79):
            y = top + (bottom - top) * f
            soft_stroke(p, [(x - w / 2 + 2, y), (x + w / 2 - 2, y + 1.5)], 2.0, C["stripe"], 110)


def draw_paw(p, C, x, y, w=21, h=11, col=None):
    paw = QPainterPath()
    paw.addEllipse(QRectF(x - w / 2, y - h, w, h))
    g = QLinearGradient(0, y - h, 0, y)
    c = col or points_col(C)
    g.setColorAt(0, lt(c.name(), 0.10))
    g.setColorAt(1, dk(c.name(), 0.10))
    p.setPen(outline(C))
    p.setBrush(QBrush(g))
    p.drawPath(paw)


def draw_front(p, C, kind, pose=None, layer="all"):
    """A cat sitting up, facing you. paw_l / paw_r: None = resting, or a point the paw reaches for (a key, the
    mouse); lean: degrees, the whole cat tilts that way (+ = to the screen's right); squash 0..1 presses it down."""
    q = dict(FRONT, **(pose or {}))
    p.save()
    lean, sq, br = q["lean"], q["squash"], q["breathe"]
    # the whole cat leans around its bottom; squash: shorter and wider (a tap, a pounce)
    p.rotate(lean * 0.55)
    p.scale(1.0 + 0.05 * sq + 0.008 * br, 1.0 - 0.06 * sq + 0.010 * br)
    if layer in ("all", "back"):
        _front_back(p, C, kind, q)
    if layer in ("all", "legs"):
        _front_arms(p, C, kind, q)
    p.restore()


def _front_back(p, C, kind, q):
    base = C["base"]
    # tail: a round tube out to the side and up, soft colour changes
    sw, up = q["tail"], q["tail_up"]
    tpts = [(30, -8), (58, -10), (74 + 6 * sw, -30 - 6 * up), (72 + 10 * sw, -56 - 14 * up), (62 + 14 * sw, -66 - 16 * up)]
    tail, tc = tube(tpts, 6.0, 6.0)
    g = QLinearGradient(30, 0, 70, -70)
    if kind == "calico":
        g.setColorAt(0, QColor(C["orange"]))
        g.setColorAt(0.72, QColor(C["orange"]))
        g.setColorAt(0.86, QColor(C["black"]))
        g.setColorAt(1, QColor(C["black"]))
    else:
        g.setColorAt(0, QColor(base))
        g.setColorAt(1, dk(base, 0.25))
    p.setPen(outline(C))
    p.setBrush(QBrush(g))
    p.drawPath(tail)
    if kind == "tabby":
        p.save()
        p.setClipPath(tail)
        n = len(tc)
        for f in (0.30, 0.48, 0.66, 0.84):
            i = int(f * (n - 1))
            x, y = tc[i]
            j = max(0, i - 1)
            dx, dy = x - tc[j][0], y - tc[j][1]
            d = max(1e-6, math.hypot(dx, dy))
            nx, ny = -dy / d, dx / d
            soft_stroke(p, [(x + nx * 8, y + ny * 8), (x - nx * 8, y - ny * 8)], 2.6, C["stripe"], 150)
        p.restore()
        p.setPen(outline(C))
        p.setBrush(Qt.NoBrush)
        p.drawPath(tail)

    body = front_body()
    hx, hy = q["head"]
    sil = body.united(_head_at(hx + q["lean"] * 0.5, hy))
    g = QRadialGradient(-8, -78, 80)
    g.setColorAt(0, lt(base, 0.10))
    g.setColorAt(0.6, QColor(base))
    g.setColorAt(1, dk(base, 0.12))
    p.setPen(Qt.NoPen)
    p.setBrush(QBrush(g))
    p.drawPath(body)
    p.save()
    p.setClipPath(body)
    if kind == "calico":
        soft_spot(p, 24, -86, 20, 26, C["black"], 255, 0.6, 15)        # black on the right shoulder
        soft_spot(p, -36, -26, 26, 30, C["orange"], 255, 0.55, -10)    # orange on the left hip
        soft_spot(p, 44, -20, 16, 18, C["orange"], 255, 0.5)
    elif kind == "tabby":
        soft_spot(p, 0, -86, 22, 30, C["belly"], 230, 0.4)              # lighter chest
        for side in (-1, 1):
            for yy in (-82, -64, -46):
                soft_stroke(p, [(side * 50, yy), (side * 40, yy + 4), (side * 33, yy + 12)], 3.0, C["stripe"], 120)
    # the hind legs: a soft rounder shading at the sides of the bottom
    for side in (-1, 1):
        soft_spot(p, side * 36, -16, 18, 22, dk(base, 0.25).name(), 60, 0.2)
    # resting front legs: columns
    if q["paw_l"] is None:
        _leg_column(p, C, kind, -13, -66, -2, 20)
    if q["paw_r"] is None:
        _leg_column(p, C, kind, 13, -66, -2, 20)
    # a soft line between the legs
    p.setPen(QPen(qc(dk(base, 0.3).name(), 70), 1.0))
    if q["paw_l"] is None and q["paw_r"] is None:
        p.drawLine(pt(0, -40), pt(0, -4))
    p.restore()
    p.setPen(outline(C))
    p.setBrush(Qt.NoBrush)
    p.drawPath(sil)
    for key, x in (("paw_l", -13), ("paw_r", 13)):
        if q[key] is None:
            draw_paw(p, C, x, 0)
    draw_head(p, C, kind, hx + q["lean"] * 0.5, hy, 1.0, q["turn"], q["tilt"],
              {"eyes": q["eyes"], "look": q["look"] if q["look"] is not None else (q["turn"] * 0.7, 0.0),
               "ears": q["ears"], "mood": q["mood"], "mouth": q["mouth"]}, outline_chin=False)


def _head_at(x, y):
    h = head_shape()
    h.translate(x, y)
    return h


def _front_arms(p, C, kind, q):
    """A raised or reaching front leg: a thick soft tube from the shoulder, darker towards the paw."""
    for side, key in ((-1, "paw_l"), (1, "paw_r")):
        target = q[key]
        if target is None:
            continue
        sx, sy = side * 15, -78
        tx, ty = target
        mx, my = (sx + tx) / 2 + side * 6, (sy + ty) / 2
        path, c = tube([(sx, sy), (mx, my), (tx, ty - 5)], 10.5, 8.5, round_start=False)
        g = QLinearGradient(sx, sy, tx, ty)
        g.setColorAt(0, QColor(C["base"]))
        g.setColorAt(0.55, QColor(C["base"]))
        g.setColorAt(1, points_col(C))
        p.setPen(Qt.NoPen)
        p.setBrush(QBrush(g))
        p.drawPath(path)
        if kind == "tabby":
            p.save()
            p.setClipPath(path)
            for f in (0.45, 0.62, 0.79):
                x, y = c[int(f * (len(c) - 1))]
                soft_stroke(p, [(x - 10, y + 2), (x + 10, y - 2)], 2.0, C["stripe"], 110)
            p.restore()
        # outline the arm except where it leaves the body
        p.save()
        clip = QPainterPath()
        clip.addRect(QRectF(-300, -300, 600, 600))
        clip = clip.subtracted(_shoulder_mask(sx, sy))
        p.setClipPath(clip)
        p.setPen(outline(C))
        p.setBrush(Qt.NoBrush)
        p.drawPath(path)
        p.restore()
        draw_paw(p, C, tx, ty + 1, 19, 10)


def _shoulder_mask(sx, sy):
    m = QPainterPath()
    m.addEllipse(QPointF(sx, sy), 13, 14)
    return m


# ---------------------------------------------------------------------------------------------- side: standing / walking
SIDE = dict(bodyx=0.0, bodyy=-55.0, arch=0.0, head=(42.0, -102.0), turn=0.6, tilt=0.0, legs=None, tail=0.0,
            tail_up=0.0, eyes=1.0, look=None, ears=0.0, mood="", mouth="", puff=0.0, stretch=0.0)


def walk_legs(ph, stride=24.0, lift=10.0):
    """Paw offsets (from below each hip / shoulder) of a walk cycle at phase ph (0..1)."""
    out = {}
    for name, off in (("fn", 0.0), ("hn", 0.5), ("ff", 0.5), ("hf", 0.0)):
        t = (ph + off) % 1.0
        if t < 0.6:
            u = t / 0.6
            out[name] = (stride * (0.5 - u), 0.0)
        else:
            u = (t - 0.6) / 0.4
            out[name] = (stride * (-0.5 + ease(u)), -lift * math.sin(u * PI))
    return out


def draw_side(p, C, kind, pose=None, facing=1):
    """A cat standing / walking, side on, its big head turned towards you, facing +x (facing = -1 mirrors)."""
    q = dict(SIDE, **(pose or {}))
    p.save()
    if facing < 0:
        p.scale(-1, 1)
    base = C["base"]
    bx, by = q["bodyx"], q["bodyy"]
    arch, puff = q["arch"], q["puff"]
    sh = (bx + 22, by + 2)
    hip = (bx - 24, by - 2 - 8 * arch)
    legs = q["legs"] or {}

    def leg(joint, rel, front, near):
        jx, jy = joint
        tx, ty = jx + rel[0], rel[1]
        lift = -ty
        if front:
            mid = (jx + rel[0] * 0.45 - 2, (jy + ty) / 2)
            pts = [(jx, jy), mid, (tx + 1, ty - 6)]
            w0, w1 = 12.5 + puff, 7.4
        else:
            mid = (jx + rel[0] * 0.3 + 5 + lift * 0.3, (jy + ty) / 2 - 2)        # a gentle forward knee
            pts = [(jx, jy), mid, (tx - 1, ty - 6)]
            w0, w1 = 15.5 + puff, 7.6
        path, c = tube(pts, w0, w1, round_start=False)
        col = QColor(base) if near else dk(base, 0.14)
        g = QLinearGradient(0, jy, 0, ty)
        g.setColorAt(0, col)
        g.setColorAt(0.5, col)
        g.setColorAt(1, dk(col.name(), 0.22))
        p.setPen(Qt.NoPen)
        p.setBrush(QBrush(g))
        p.drawPath(path)
        if kind == "tabby":
            p.save()
            p.setClipPath(path)
            for f in (0.5, 0.66, 0.82):
                x, y = c[int(f * (len(c) - 1))]
                soft_stroke(p, [(x - 9, y), (x + 9, y + 1)], 2.0, C["stripe"], 110)
            p.restore()
        p.save()
        clip = QPainterPath()
        clip.addRect(QRectF(-400, jy + (8 if front else 12), 800, 400))
        p.setClipPath(clip)
        p.setPen(outline(C))
        p.setBrush(Qt.NoBrush)
        p.drawPath(path)
        p.restore()
        pw = QPainterPath()
        pw.addEllipse(QRectF(tx - 8 + (2 if front else 0), ty - 9, 16, 9.5))
        pg = QLinearGradient(0, ty - 9, 0, ty)
        pg.setColorAt(0, dk(col.name(), 0.18))
        pg.setColorAt(1, dk(col.name(), 0.30))
        p.setPen(outline(C))
        p.setBrush(QBrush(pg))
        p.drawPath(pw)

    leg(sh, legs.get("ff", (3.0, 0.0)), True, False)
    leg(hip, legs.get("hf", (-3.0, 0.0)), False, False)
    leg(hip, legs.get("hn", (3.0, 0.0)), False, True)
    leg(sh, legs.get("fn", (-3.0, 0.0)), True, True)

    # tail: a round tube up from the rump with a soft hook
    sw, up = q["tail"], q["tail_up"]
    t0 = (hip[0] - 16, hip[1] - 12)
    tpts = [t0, (t0[0] - 14 + 3 * sw, t0[1] - 22 - 6 * up), (t0[0] - 12 + 8 * sw, t0[1] - 52 - 14 * up),
            (t0[0] - 2 + 12 * sw, t0[1] - 66 - 16 * up)]
    tail, tc = tube(tpts, 6.0 + puff * 0.6, 6.0 + puff * 0.6)
    g = QLinearGradient(0, t0[1], 0, t0[1] - 80)
    if kind == "calico":
        g.setColorAt(0, QColor(C["orange"]))
        g.setColorAt(0.7, QColor(C["orange"]))
        g.setColorAt(0.85, QColor(C["black"]))
        g.setColorAt(1, QColor(C["black"]))
    else:
        g.setColorAt(0, QColor(base))
        g.setColorAt(1, dk(base, 0.25))
    p.setPen(outline(C))
    p.setBrush(QBrush(g))
    p.drawPath(tail)
    if kind == "tabby":
        p.save()
        p.setClipPath(tail)
        for f in (0.3, 0.5, 0.7, 0.88):
            x, y = tc[int(f * (len(tc) - 1))]
            soft_stroke(p, [(x - 8, y + 1), (x + 8, y - 1)], 2.6, C["stripe"], 150)
        p.restore()

    # body: a compact bean, the back arching up when puffed up
    top = by - 24 - 16 * arch - puff
    bot = by + 18 - 4 * arch
    body = QPainterPath()
    body.moveTo(sh[0] + 18, by - 8)
    body.cubicTo(sh[0] + 14, top + 2, bx + 6, top, bx - 6, top)
    body.cubicTo(hip[0] - 4, top, hip[0] - 22, by - 16 - 6 * arch, hip[0] - 20, by + 2)
    body.cubicTo(hip[0] - 18, bot + 2, hip[0] - 2, bot + 2, bx - 4, bot)
    body.cubicTo(bx + 8, bot, sh[0] + 4, bot + 2, sh[0] + 14, by + 10)
    body.cubicTo(sh[0] + 20, by + 4, sh[0] + 20, by - 2, sh[0] + 18, by - 8)
    body.closeSubpath()
    g = QLinearGradient(0, top, 0, bot)
    g.setColorAt(0, lt(base, 0.08))
    g.setColorAt(0.6, QColor(base))
    g.setColorAt(1, dk(base, 0.10))
    p.setPen(outline(C))
    p.setBrush(QBrush(g))
    p.drawPath(body)
    p.save()
    p.setClipPath(body)
    if kind == "calico":
        soft_spot(p, bx - 4, top + 4, 26, 16, C["orange"], 255, 0.55)
        soft_spot(p, bx + 22, top + 6, 14, 14, C["black"], 255, 0.55)
        soft_spot(p, hip[0] - 6, by - 2, 16, 18, C["orange"], 255, 0.5)
    elif kind == "tabby":
        for f in (-0.55, -0.25, 0.05, 0.35):
            x = bx + f * 44
            soft_stroke(p, [(x, top - 2), (x - 3, by - 6), (x + 1, by + 4)], 3.2, C["stripe"], 140)
    soft_spot(p, bx, bot + 2, 36, 10, C["belly"], 200, 0.3)
    p.restore()

    hx, hy = q["head"]
    draw_head(p, C, kind, bx + hx, by + 55 + hy, 0.92, q["turn"], q["tilt"],
              {"eyes": q["eyes"], "look": q["look"] if q["look"] is not None else (0.8, 0.1), "ears": q["ears"],
               "mood": q["mood"], "mouth": q["mouth"]})
    p.restore()


# ---------------------------------------------------------------------------------------------- props
def draw_keyboard(p, x, y, w=168, keys_down=()):
    """A small keyboard (our own: dark case, cream keys, a few honey-coloured keys); top edge at y."""
    h = w * 0.30
    p.save()
    p.translate(x, y)
    case = QPainterPath()
    case.addRoundedRect(QRectF(-w / 2, 0, w, h), 7, 7)
    p.setPen(QPen(QColor("#2b2826"), 1.2))
    cg = QLinearGradient(0, 0, 0, h)
    cg.setColorAt(0, QColor("#4a4643"))
    cg.setColorAt(1, QColor("#2e2b29"))
    p.setBrush(QBrush(cg))
    p.drawPath(case)
    rows = [14, 14, 13, 12, 8]
    kw = (w - 12) / 14.5
    kh = (h - 9) / 5.2
    for r, n in enumerate(rows):
        cx = -w / 2 + 6 + (r * 0.25 if r < 4 else 0) * kw
        for c in range(n):
            ww = kw
            if r == 4 and c == 3:
                ww = kw * 6.0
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


def draw_mouse(p, x, y, s=1.0):
    p.save()
    p.translate(x, y)
    p.scale(s, s)
    body = QPainterPath()
    body.addRoundedRect(QRectF(-11, -1, 22, 30), 11, 11)
    g = QLinearGradient(-11, 0, 11, 0)
    g.setColorAt(0, QColor("#fbf8f2"))
    g.setColorAt(1, QColor("#e6dfd3"))
    p.setPen(QPen(QColor("#8d8378"), 1.1))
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
