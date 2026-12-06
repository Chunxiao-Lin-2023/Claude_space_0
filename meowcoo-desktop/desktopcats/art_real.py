# -*- coding: utf-8 -*-
"""The second cat model (新模型): a big bean-shaped head, big round eyes, one soft pear-shaped silhouette, legs as
shaded columns, a round tube of a tail, soft-edged coat markings and a thin light outline. Few lines, soft shading,
big squash-and-stretch in the poses. Colours come from art.COLORS, so the coat presets keep working.

Coordinates: cat units, origin on the ground under the middle of the cat, y grows downwards (ground y = 0; a sitting
cat is about 170 units tall). Views: draw_front (sitting, facing you: the keyboard pose) and draw_side (standing /
walking, facing +x; facing = -1 mirrors). A pose is a dict; missing keys take FRONT / SIDE defaults."""

import math

from PySide6.QtCore import QPointF, QRectF, Qt
from PySide6.QtGui import QBrush, QColor, QLinearGradient, QPainterPath, QPen, QRadialGradient, QTransform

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


# The mixed model (经典头 + 新身体): the new model's body, legs, tail and poses, drawn with the classic model's
# bold outline and the classic head. Set by the caller around a draw (cat.draw_new / real_poses.render).
STYLE = {"classic": False}
CLASSIC_LINE, CLASSIC_A = 3.6, 255
CLASSIC_HEAD = 2.25               # classic head units -> new model units
CLASSIC_FRONT = (0.92, 1.16)      # sitting facing you: the body this much slimmer / taller


def outline(C, w=LINE, a=LINE_A):
    if STYLE["classic"]:
        w, a = w * CLASSIC_LINE / LINE, max(a, CLASSIC_A)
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
    if STYLE["classic"]:
        hard = max(hard, 0.9)                     # the classic model's patches have crisp edges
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
    if STYLE["classic"] and STYLE.get("stripe") and QColor(col).name() == QColor(STYLE["stripe"]).name():
        w, a = w * 1.7, min(235, int(a * 2.1))   # the classic model's bold, dark tabby stripes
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
    return mix(C["base"], "#c4beb8", 0.16) if b.lightness() > 200 else dk(C["base"], 0.20)   # white stays white


# ---------------------------------------------------------------------------------------------- the head
HEAD_W, HEAD_H = 40.0, 33.0        # half width / half height of the bean
HEAD_LOG = []                      # (painter transform at the head centre, head half-width) of each head drawn:
                                   # the app places hats and speech bubbles with it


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


def _classic_q(pose):
    """The new model's face pose -> the classic head's (art.head_content) face parameters."""
    eyes = pose.get("eyes", 1.0)
    mood = pose.get("mood", "")
    if eyes < 0.4:
        st = "happy" if mood == "happy" else ("sleep" if pose.get("asleep") else "closed")
    elif mood == "happy":
        st = "happy"
    elif mood in ("angry", "grumpy") or eyes < 0.75:
        st = "half"
    elif pose.get("mouth") == "hiss" or eyes > 1.05:
        st = "wide"
    else:
        st = "open"
    mouth = {"open": "open", "hiss": "open", "yawn": "yawn", "tongue": "tongue", "pant": "tongue"}.get(
        pose.get("mouth", ""), "w")
    lx, ly = pose.get("look") or (0.6, 0.0)
    return dict(ear=max(0.0, min(1.0, pose.get("ears", 0.0))), eyes=st, mouth=mouth,
                blush=1.0 if mood == "happy" else 0.0, lookx=lx, looky=ly, acc_h=None)


def classic_head(p, C, kind, cx, cy, s=1.0, tilt=0.0, pose=None, fx=2.0):
    """The classic model's head (art.head_content) at the new model's head position and size."""
    from . import art
    p.save()
    p.translate(cx, cy)
    if STYLE.get("front"):                       # the head is not stretched with the body
        p.scale(1.0 / STYLE["front"][0], 1.0 / STYLE["front"][1])
    p.rotate(tilt)
    k = s * CLASSIC_HEAD
    p.scale(k, k)
    p.translate(0, 3.0)
    HEAD_LOG.append((p.transform(), 17.0))          # (already in classic head units: hats at scale 1)
    q = _classic_q(pose or {})
    q["fx"] = fx
    art.head_content(p, q, C, kind)
    p.restore()


def draw_head(p, C, kind, cx, cy, s=1.0, turn=0.0, tilt=0.0, pose=None, outline_chin=True):
    """Head centred at (cx, cy). turn -1..1 (towards the screen's left / right), pose: eyes (open 0..1),
    look (dx, dy) -1..1, ears (0 up .. 1 flat back), mood ('', 'angry', 'happy'), mouth ('' / 'open')."""
    if STYLE["classic"]:
        return classic_head(p, C, kind, cx, cy, s, tilt, pose, max(-3.0, min(3.0, 0.6 + 4.0 * turn)))
    pose = pose or {}
    t = max(-1.0, min(1.0, turn))
    fxm = -1 if pose.get("flip") else 1            # drawn mirrored (turned the other way): keep the patches put
    p.save()
    p.translate(cx, cy)
    p.rotate(tilt)
    p.scale(s, s)
    HEAD_LOG.append((p.transform(), HEAD_W * (1.0 - 0.06 * abs(t))))
    base = C["base"]
    # ears: one solid colour, a soft darker tip; behind the head
    for side, e in ear_shapes(t, pose.get("ears", 0.0)):
        col = base
        if kind == "calico":
            col = C["orange"] if side * fxm < 0 else C["black"]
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
        soft_spot(p, fxm * -22 + off * 0.3, -20, 26, 22, C["orange"], 255, 0.62, -15 * fxm)
        soft_spot(p, fxm * 26 + off * 0.3, -26, 18, 14, C["black"], 255, 0.6, 20 * fxm)
    elif kind == "tabby":
        for dx in (-7, 0, 7):                                          # soft "M" on the forehead
            soft_stroke(p, [(dx + off * 0.4, -31), (dx * 1.1 + off * 0.4, -17)], 2.4, C["stripe"], 105)
        for side in (-1, 1):
            for yy in (2, 9):
                soft_stroke(p, [(side * 41, yy - 3), (side * 33, yy - 3), (side * 27, yy + 1)], 2.0, C["stripe"], 90)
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
        if mood == "grumpy":                                 # half-lidded, flat and unimpressed
            eye.moveTo(-r, -r * 0.05)
            eye.lineTo(r, -r * 0.05)
            eye.cubicTo(r, r * 1.15, -r, r * 1.15, -r, -r * 0.05)
        elif mood == "angry":                                # flat top lid, slanting down to the nose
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
    mouth = pose.get("mouth", "")
    if mouth == "yawn":                                  # a huge yawn: a tall rounded mouth, fangs, tongue
        mo = QPainterPath()
        mo.moveTo(nx - 7.5, 17.0)
        mo.quadTo(nx, 15.5, nx + 7.5, 17.0)
        mo.cubicTo(nx + 9.5, 26, nx + 6, 33.5, nx, 33.5)
        mo.cubicTo(nx - 6, 33.5, nx - 9.5, 26, nx - 7.5, 17.0)
        p.setPen(QPen(qc(C["outline"], 200), 1.0))
        p.setBrush(QColor("#7c3640"))
        p.drawPath(mo)
        p.save()
        p.setClipPath(mo)
        p.setPen(Qt.NoPen)
        p.setBrush(QColor("#f08f9c"))
        p.drawEllipse(QPointF(nx, 33.0), 6.5, 6.0)
        p.setBrush(QColor("#fffaf2"))
        for sx in (-1, 1):
            f = QPainterPath()
            f.moveTo(nx + sx * 6.8, 16.5)
            f.lineTo(nx + sx * 3.6, 16.5)
            f.lineTo(nx + sx * 5.6, 21.5)
            f.closeSubpath()
            p.drawPath(f)
        p.restore()
    elif mouth in ("open", "pant"):
        big = {"open": 1.0, "pant": 1.35}[mouth]
        mo = QPainterPath()
        mo.moveTo(nx - 4.5 * big, 17.5)
        mo.cubicTo(nx - 4.5 * big, 17.5 + 9 * big, nx + 4.5 * big, 17.5 + 9 * big, nx + 4.5 * big, 17.5)
        mo.quadTo(nx, 19.5, nx - 4.5 * big, 17.5)
        p.setPen(QPen(qc(C["outline"], 190), 1.0))
        p.setBrush(QColor("#7c3640"))
        p.drawPath(mo)
        p.save()
        p.setClipPath(mo)
        p.setPen(Qt.NoPen)
        p.setBrush(QColor("#f08f9c"))
        p.drawEllipse(QPointF(nx, 17.5 + 8 * big), 3.6 * big, 3.2 * big)
        p.restore()
    if mouth in ("tongue", "pant"):
        tg = QPainterPath()
        y0 = 18.0 if mouth == "tongue" else 22.0
        L = 11.0 if mouth == "tongue" else 12.0                 # the tongue hangs out
        tw = 4.6
        tg.moveTo(nx - tw, y0)
        tg.cubicTo(nx - tw - 0.4, y0 + L, nx + tw + 0.4, y0 + L, nx + tw, y0)
        tg.closeSubpath()
        p.setPen(QPen(qc("#b5606c", 220), 0.9))
        p.setBrush(QColor("#f28c9a"))
        p.drawPath(tg)
        p.setPen(QPen(qc("#c86b78", 160), 0.8))
        p.drawLine(pt(nx, y0 + 1.5), pt(nx, y0 + L * 0.55))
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
             paw_l=None, paw_r=None, tail=0.0, tail_up=0.0, eyes=1.0, look=None, ears=0.0, mood="", mouth="", kb=False)


def front_body(dx=0.0):
    """One pear: narrow under the head, wide and round at the bottom. dx: the neck follows the head sideways."""
    b = QPainterPath()
    b.moveTo(-26 + dx, -112)
    b.cubicTo(-34 + dx * 0.7, -92, -40 + dx * 0.3, -70, -46, -44)
    b.cubicTo(-51, -22, -48, -2, -30, -1)
    b.lineTo(30, -1)
    b.cubicTo(48, -2, 51, -22, 46, -44)
    b.cubicTo(40 + dx * 0.3, -70, 34 + dx * 0.7, -92, 26 + dx, -112)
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
    # the leg's edges: soft shading down both sides, so the column reads against the chest (as the reference)
    edge = dk(C["base"], 0.30).name()
    for sx in (-1, 1):
        if STYLE["classic"]:                      # one clean ink line, fading in from the chest
            g2 = QLinearGradient(0, top + 14, 0, bottom)
            g2.setColorAt(0.0, qc(C["outline"], 0))
            g2.setColorAt(0.4, qc(C["outline"], 150))
            g2.setColorAt(1.0, qc(C["outline"], 200))
            pen = QPen(QBrush(g2), 2.0)
            pen.setCapStyle(Qt.RoundCap)
            p.setPen(pen)
            p.setBrush(Qt.NoBrush)
            path = QPainterPath()
            path.moveTo(x + sx * (w / 2 - 0.8), top + 14)
            path.quadTo(pt(x + sx * (w / 2 - 0.2), (top + bottom) / 2), pt(x + sx * (w / 2 - 0.6), bottom - 4))
            p.drawPath(path)
            continue
        soft_stroke(p, [(x + sx * (w / 2 - 1.2), top + 18), (x + sx * (w / 2 - 0.8), (top + bottom) / 2),
                        (x + sx * (w / 2 - 1.0), bottom - 4)], 1.5, edge, 75)
    if kind == "tabby":
        for f in (0.45, 0.62, 0.79):
            y = top + (bottom - top) * f
            soft_stroke(p, [(x - w / 2 + 2, y), (x + w / 2 - 2, y + 1.5)], 2.0, C["stripe"], 80)


def draw_paw(p, C, x, y, w=21, h=11, col=None):
    paw = QPainterPath()
    paw.addEllipse(QRectF(x - w / 2, y - h, w, h))
    g = QLinearGradient(0, y - h, 0, y)
    c = col or points_col(C)
    g.setColorAt(0, lt(c.name(), 0.06))
    g.setColorAt(1, dk(c.name(), 0.14))
    p.setPen(outline(C, 0.8) if STYLE["classic"] else QPen(qc(C["outline"], 95), 1.0))   # (new: a light edge)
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
    if STYLE["classic"]:
        # under the big classic head the pear looked squat: a taller, slimmer body (the head keeps its shape)
        p.scale(*CLASSIC_FRONT)
        STYLE["front"] = CLASSIC_FRONT
    try:
        if layer in ("all", "back"):
            _front_back(p, C, kind, q)
        if layer in ("all", "legs"):
            _front_arms(p, C, kind, q)
    finally:
        STYLE["front"] = None
    p.restore()


def _near_rest(side, target, q=None):
    """A paw only lifted a little (kneading, a small step) stays a column; only a real reach becomes an arm.
    At the keyboard (q["kb"]) both front legs are arms in front of it, resting on its top edge."""
    if q is not None and q.get("kb"):
        return False
    if target is None:
        return True
    return abs(target[0] - side * 13) < 9 and target[1] > -22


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
            soft_stroke(p, [(x + nx * 8, y + ny * 8), (x - nx * 8, y - ny * 8)], 2.6, C["stripe"], 110)
        p.restore()
        p.setPen(outline(C))
        p.setBrush(Qt.NoBrush)
        p.drawPath(tail)

    hx, hy = q["head"]
    body = front_body(hx + q["lean"] * 0.5)
    sil = body.united(_head_at(hx + q["lean"] * 0.5, hy, q["turn"], q["tilt"]))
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
        fxm = -1 if q.get("flip") else 1
        soft_spot(p, fxm * 30, -84, 22, 30, C["black"], 255, 0.62, 12 * fxm)       # black down the right shoulder
        soft_spot(p, fxm * -44, -34, 24, 40, C["orange"], 255, 0.62, -6 * fxm)     # orange along the left side
        soft_spot(p, fxm * 48, -26, 14, 22, C["orange"], 255, 0.55, 8 * fxm)       # a little orange on the right hip
    elif kind == "tabby":
        soft_spot(p, 0, -78, 17, 40, C["belly"], 175, 0.15)             # lighter chest, a soft vertical bib
        for side in (-1, 1):
            for yy in (-82, -64, -46):
                soft_stroke(p, [(side * 50, yy), (side * 40, yy + 4), (side * 33, yy + 12)], 2.8, C["stripe"], 90)
    # the hind legs: a soft rounder shading at the sides of the bottom
    for side in (-1, 1):
        soft_spot(p, side * 36, -16, 18, 22, dk(base, 0.25).name(), 60, 0.2)
    # resting front legs: columns
    rest = {}
    for side, key in ((-1, "paw_l"), (1, "paw_r")):
        if _near_rest(side, q[key], q):
            tx, ty = q[key] if q[key] is not None else (side * 13, -2)
            rest[key] = (tx, ty)
            _leg_column(p, C, kind, tx, -66, ty, 20)
    # a soft shadow between the legs
    if len(rest) == 2:
        soft_stroke(p, [(0, -46), (0, -24), (0, -3)], 1.6, dk(base, 0.35).name(), 80)
    p.restore()
    p.setPen(outline(C))
    p.setBrush(Qt.NoBrush)
    p.drawPath(sil)
    # the hind paws peek out at both sides of the bottom
    for side in (-1, 1):
        draw_paw(p, C, side * 37 + q["lean"] * 0.2, 1.5, 23, 9)
    for key, (x, y) in rest.items():
        draw_paw(p, C, x, y + 2)
        if y < -8:                                   # a kneading paw lifted: its pink pad shows
            p.setPen(Qt.NoPen)
            p.setBrush(qc(C["pad"], 200))
            p.drawEllipse(QPointF(x, y - 2.5), 3.4, 2.4)
    draw_head(p, C, kind, hx + q["lean"] * 0.5, hy, 1.0, q["turn"], q["tilt"],
              {"eyes": q["eyes"], "look": q["look"] if q["look"] is not None else (q["turn"] * 0.7, 0.0),
               "ears": q["ears"], "mood": q["mood"], "mouth": q["mouth"], "flip": q.get("flip")}, outline_chin=False)


def _head_at(x, y, turn=0.0, tilt=0.0):
    """The head's outline where draw_head puts it (same turn and tilt), for the one silhouette with the body."""
    tr = QTransform()
    tr.translate(x, y)
    tr.rotate(tilt)
    if STYLE["classic"]:                          # the classic head's outline (as classic_head places it)
        from . import art
        if STYLE.get("front"):
            tr = QTransform()
            tr.translate(x, y)
            tr.scale(1.0 / STYLE["front"][0], 1.0 / STYLE["front"][1])
            tr.rotate(tilt)
        tr.scale(CLASSIC_HEAD, CLASSIC_HEAD)
        tr.translate(0, 3.0)
        return tr.map(art.head_parts(0.0)[1])
    return tr.map(head_shape(max(-1.0, min(1.0, turn))))


def _front_arms(p, C, kind, q):
    """A raised or reaching front leg: a thick soft tube from the shoulder, darker towards the paw."""
    for side, key in ((-1, "paw_l"), (1, "paw_r")):
        target = q[key]
        if q.get("kb") and target is None:
            target = (side * 15.0, -17.0)                 # resting on the keyboard's top edge
        if _near_rest(side, target, q):
            continue
        tx, ty = target
        held = ty < -70                 # a paw held up at the chest / face: the forearm rises from the lower chest
        sx, sy = (side * 13, -56) if held else ((side * 21, -92) if ty < -36 else (side * 17, -82))
        # rubber-hose: the leg is as long as it needs to be (a paw curled up at the chest, or stretched far out to
        # the mouse); it keeps its volume, so it gets a little thinner when stretched and plumper when short
        L = max(1.0, math.hypot(tx - sx, ty - sy))
        k = max(0.80, min(1.30, (72.0 / L) ** 0.4))
        curled = held
        raised = not held and ty < -36  # swiping / lifted high: the paw turns its pads to you
        bow = side * (2 if held else 9)
        mx, my = (sx + tx) / 2 + bow, (sy + ty) / 2 + (0 if held else 4)
        w0, w1 = (9.5, 7.5) if held else (11.5, 8.5)
        path, c = tube([(sx, sy), (mx, my), (tx, ty - (2 if curled else 5))], w0 * k, w1 * k, round_start=False)
        g = QLinearGradient(sx, sy, tx, ty)
        g.setColorAt(0, QColor(C["base"]))
        g.setColorAt(0.75, QColor(C["base"]))
        g.setColorAt(1, mix(C["base"], points_col(C).name(), 0.6))
        p.setPen(Qt.NoPen)
        p.setBrush(QBrush(g))
        p.drawPath(path)
        if kind == "tabby":
            p.save()
            p.setClipPath(path)
            for f in (0.45, 0.62, 0.79):
                x, y = c[int(f * (len(c) - 1))]
                soft_stroke(p, [(x - 10, y + 2), (x + 10, y - 2)], 2.0, C["stripe"], 80)
            p.restore()
        # outline the arm except where it leaves the body
        p.save()
        clip = QPainterPath()
        clip.addRect(QRectF(-300, -300, 600, 600))
        clip = clip.subtracted(_shoulder_mask(sx, sy) if not held else _shoulder_mask(sx, sy - 10))
        p.setClipPath(clip)
        # a forearm held up in front of the chest is the chest's own colour: only a soft edge, no hard line
        if STYLE["classic"]:
            # bold for an arm out in the air; a curled paw tucked to the chest only a fine line
            tucked = curled or L < 40                # a short forearm in front of the chest
            p.setPen(QPen(qc(C["outline"], 110), 1.4) if tucked else outline(C, 1.0 if not held else 0.6))
        else:
            p.setPen(outline(C) if not held else Qt.NoPen)
        p.setBrush(Qt.NoBrush)
        p.drawPath(path)
        p.restore()
        if curled:                                   # a paw held up, curled under: rounder, smaller, a pink bean
            draw_paw(p, C, tx, ty + 5, 15 * k, 12 * k, QColor(C["base"]))
            p.setPen(Qt.NoPen)
            p.setBrush(qc(C["pad"], 200))
            p.drawEllipse(QPointF(tx, ty + 1.5), 3.2 * k, 2.4 * k)
        elif raised:                                 # a round mitten showing its beans
            draw_paw(p, C, tx, ty + 7, 19, 16, QColor(C["base"]))
            p.setPen(Qt.NoPen)
            p.setBrush(qc(C["pad"], 215))
            p.drawEllipse(QPointF(tx, ty + 1.5), 4.6, 3.6)
            for dx, dy in ((-5.5, -4.5), (-1.8, -6.2), (1.8, -6.2), (5.5, -4.5)):
                p.drawEllipse(QPointF(tx + dx, ty + dy + 0.5), 1.7, 1.9)
        else:
            draw_paw(p, C, tx, ty + 1, 19, 10)


def _shoulder_mask(sx, sy):
    m = QPainterPath()
    m.addEllipse(QPointF(sx, sy), 13, 14)
    return m


# ---------------------------------------------------------------------------------------------- side: standing / walking
SIDE = dict(bodyx=0.0, bob=0.0, alt=0.0, sh_dx=0.0, sh_dy=0.0, hip_dx=0.0, hip_dy=0.0, arch=0.0, head_drop=0.0,
            head_dx=0.0, head_dy=0.0, tilt=0.0, legs=None, tail=0.0, tail_up=0.6, tail_curl=1.0, eyes=1.0, look=None,
            ears=0.0, mood="", mouth="", puff=0.0, rot=0.0)
LEG_REST = {"front": 74.0, "hind": 76.0}
SIDE_SH_X, SIDE_HIP_X = 35.0, -42.0      # shoulder / hip along the body: a longer body (1.1.1: +17%)
SIDE_SH_Y, SIDE_HIP_Y = -80.0, -82.0       # joint heights: legs ~40% of the standing height, as the reference


WALK_STANCE = 0.6


def walk_legs(ph, stride=30.0, lift=12.0):
    """Paw offsets (from below each shoulder / hip) of a walk cycle at phase ph (0..1). As in the old model: a paw
    on the ground slides back at exactly the body's speed (so it stays planted while the body moves on
    stride / WALK_STANCE per cycle), then swings forward in an eased arc; the four legs in the old model's order
    (near hind, near front a quarter later, far hind, far front)."""
    out = {}
    for name, off in (("hn", 0.0), ("fn", 0.25), ("hf", 0.5), ("ff", 0.75)):
        t = (ph + off) % 1.0
        if t < WALK_STANCE:
            u = t / WALK_STANCE
            out[name] = (stride * (0.5 - u), 0.0)
        else:
            u = (t - WALK_STANCE) / (1.0 - WALK_STANCE)
            out[name] = (stride * (-0.5 + ease(u)), -lift * math.sin(u * PI))
    return out


def side_head(p, C, kind, hx, hy, q, s=1.0):
    """The head in profile, facing +x: round, a small muzzle bump, the near eye big at the front, the far eye
    peeking out past the face, both ears up on top."""
    if STYLE["classic"]:
        return classic_head(p, C, kind, hx + 4, hy, s * 0.95, q.get("tilt", 0.0), q, 3.0)
    base = C["base"]
    mood = q.get("mood", "")
    flat = q.get("ears", 0.0)
    R = 31.0
    p.save()
    p.translate(hx, hy)
    p.rotate(q.get("tilt", 0.0))
    p.scale(s, s)
    HEAD_LOG.append((p.transform(), R))
    # ears: the far one (front) and the near one (back), both behind the head
    for k, (x0, x1, tipx) in enumerate(((-2, 24, 18), (-26, 2, -14))):
        e = QPainterPath()
        ty = -R - 22 + 14 * flat
        tx = tipx - 12 * flat
        e.moveTo(x0, -R * 0.55)
        e.quadTo(x0 + 2, ty + 10, tx - 2, ty + 2)
        e.quadTo(tx + 1, ty - 1, tx + 3, ty + 3)
        e.quadTo(x1 + 2, -R * 0.7, x1, -R * 0.45)
        e.closeSubpath()
        col = base
        if kind == "calico":
            col = C["black"] if k == 0 else C["orange"]
        g = QLinearGradient(0, ty, 0, -R * 0.5)
        g.setColorAt(0, dk(col, 0.28 if kind == "tabby" else 0.08))
        g.setColorAt(1, QColor(col))
        p.setPen(outline(C))
        p.setBrush(QBrush(g))
        p.drawPath(e)
    lx, ly = q.get("look") or (0.6, 0.0)
    open_ = q.get("eyes", 1.0)

    def eye(cx, cy, r, sx, near):
        p.save()
        p.translate(cx, cy)
        p.scale(sx, 1.0)
        if open_ < 0.15 or mood == "happy":
            pen = QPen(qc(C["outline"], 230), 2.2 / max(0.4, sx))
            pen.setCapStyle(Qt.RoundCap)
            p.setPen(pen)
            p.setBrush(Qt.NoBrush)
            a = QPainterPath()
            a.moveTo(-r * 0.8, 1 if mood == "happy" else 0)
            a.quadTo(0, -7 if mood == "happy" else 5, r * 0.8, 1 if mood == "happy" else 0)
            p.drawPath(a)
            p.restore()
            return
        path = QPainterPath()
        if mood == "angry":
            path.moveTo(-r, -r * 0.55)
            path.lineTo(r, -r * 0.05)
            path.cubicTo(r, r * 1.15, -r, r * 1.15, -r, -r * 0.55)
        else:
            path.addEllipse(QRectF(-r, -r * open_, 2 * r, r + r * open_))
        ig = QRadialGradient(-2, -2, r * 1.2)
        ig.setColorAt(0, lt(C["eye_hi"], 0.15))
        ig.setColorAt(0.7, QColor(C["eye_hi"]))
        ig.setColorAt(1, QColor(C["eye_lo"]))
        p.setPen(QPen(qc(dk(C["eye_lo"], 0.55).name(), 200), 1.0 / max(0.4, sx)))
        p.setBrush(QBrush(ig))
        p.drawPath(path)
        p.save()
        p.setClipPath(path)
        p.setPen(Qt.NoPen)
        p.setBrush(QColor("#17110f"))
        pk = q.get("pupil", 1.0)                       # < 1: shrunk pupils, a fright
        p.drawEllipse(QPointF(lx * 3.0 + 1.5, ly * 2.5), 4.6 * pk, 8.2 * pk)
        if near:
            p.setBrush(qc("#ffffff", 240))
            p.drawEllipse(QPointF(lx * 3.0 - 2.4, ly * 2.5 - 4.6), 2.6, 2.6)
            p.setBrush(qc("#ffffff", 200))
            p.drawEllipse(QPointF(lx * 3.0 + 4.2, ly * 2.5 + 4.0), 1.1, 1.1)
        p.restore()
        p.restore()

    # the far eye first: it peeks out past the front of the face
    eye(R * 0.93, 0.0, 10.0, 0.42, False)
    face = QPainterPath()
    face.moveTo(-R * 0.1, -R)
    face.cubicTo(R * 0.55, -R, R * 0.92, -R * 0.62, R * 0.95, -R * 0.08)        # forehead to the front
    face.cubicTo(R * 1.02, R * 0.12, R * 1.08, R * 0.30, R * 0.98, R * 0.46)     # the little muzzle bump
    face.cubicTo(R * 0.85, R * 0.78, R * 0.35, R * 0.98, -R * 0.15, R * 0.92)     # chin and jaw
    face.cubicTo(-R * 0.7, R * 0.86, -R * 1.0, R * 0.4, -R * 0.98, -R * 0.05)    # cheek to the back
    face.cubicTo(-R * 0.96, -R * 0.6, -R * 0.6, -R, -R * 0.1, -R)
    face.closeSubpath()
    g = QRadialGradient(R * 0.1, -R * 0.3, R * 1.5)
    g.setColorAt(0, lt(base, 0.10))
    g.setColorAt(0.65, QColor(base))
    g.setColorAt(1, dk(base, 0.10))
    p.setPen(outline(C))
    p.setBrush(QBrush(g))
    p.drawPath(face)
    p.save()
    p.setClipPath(face)
    if kind == "calico":
        soft_spot(p, -R * 0.55, -R * 0.55, 26, 22, C["orange"], 255, 0.6, 10)
        soft_spot(p, R * 0.35, -R * 0.95, 14, 10, C["black"], 255, 0.55)
    elif kind == "tabby":
        for dx in (-14, -6, 2):
            soft_stroke(p, [(dx, -R - 1), (dx + 2, -R * 0.55)], 2.4, C["stripe"], 105)
        for yy in (4, 11):
            soft_stroke(p, [(-R * 0.95, yy - 2), (-R * 0.55, yy), (-R * 0.25, yy + 4)], 2.2, C["stripe"], 90)
    soft_spot(p, R * 0.72, R * 0.48, 15, 11, C["muzzle"], 230, 0.35)
    p.restore()
    eye(R * 0.48, -1.0, 11.0, 0.82, True)
    if mood == "angry":                          # a furrowed brow
        p.setPen(QPen(qc(C["outline"], 200), 1.5))
        p.drawLine(pt(R * 0.20, -R * 0.42), pt(R * 0.72, -R * 0.30))
    # nose at the front, mouth only when it meows / hisses
    nose = QPainterPath()
    nose.moveTo(R * 0.98, R * 0.14)
    nose.quadTo(R * 1.08, R * 0.16, R * 1.06, R * 0.26)
    nose.quadTo(R * 1.0, R * 0.30, R * 0.94, R * 0.22)
    nose.closeSubpath()
    p.setPen(Qt.NoPen)
    p.setBrush(QColor(C["nose"]))
    p.drawPath(nose)
    if q.get("mouth") == "open":
        mo = QPainterPath()
        mo.moveTo(R * 0.92, R * 0.42)
        mo.quadTo(R * 0.80, R * 0.70, R * 0.62, R * 0.56)
        mo.quadTo(R * 0.80, R * 0.52, R * 0.92, R * 0.42)
        p.setPen(QPen(qc(C["outline"], 180), 1.0))
        p.setBrush(QColor("#8a3f45"))
        p.drawPath(mo)
    elif q.get("mouth") == "hiss":                # a wide open hiss with a fang
        mo = QPainterPath()
        mo.moveTo(R * 0.98, R * 0.36)
        mo.quadTo(R * 0.92, R * 0.90, R * 0.46, R * 0.66)
        mo.quadTo(R * 0.62, R * 0.50, R * 0.98, R * 0.36)
        p.setPen(QPen(qc(C["outline"], 200), 1.0))
        p.setBrush(QColor("#7c3640"))
        p.drawPath(mo)
        f = QPainterPath()
        f.moveTo(R * 0.90, R * 0.40)
        f.lineTo(R * 0.80, R * 0.44)
        f.lineTo(R * 0.86, R * 0.58)
        f.closeSubpath()
        p.setPen(Qt.NoPen)
        p.setBrush(QColor("#fffaf2"))
        p.drawPath(f)
    # whiskers: back over the cheek
    wcol = "#2c241e"
    p.setBrush(Qt.NoBrush)
    for k, (dy, bend) in enumerate(((0.36, -3), (0.46, 0), (0.56, 3))):
        p.setPen(QPen(qc(wcol, 170), 0.85))
        w = QPainterPath()
        x0, y0 = R * 0.55, R * dy
        w.moveTo(x0, y0)
        w.quadTo(x0 - 14, y0 + bend * 0.3 - 1, x0 - 30, y0 + bend * 1.6)
        p.drawPath(w)
    p.restore()


def side_joints(q):
    bx, bob, arch = q["bodyx"], q["bob"], q["arch"]
    sh = (bx + SIDE_SH_X + q["sh_dx"], SIDE_SH_Y + bob + q["sh_dy"] - q["alt"])
    hip = (bx + SIDE_HIP_X + q["hip_dx"], SIDE_HIP_Y + bob + q["hip_dy"] - 4 * arch - q["alt"])
    return sh, hip


def side_leg(joint, target, front, puff=0.0, lift=0.0):
    """Rubber-hose leg from a joint (inside the body) to a paw: as long as it needs to be. Shorter than at rest it
    bends (elbow back / knee forward) in an arc, longer it straightens and thins a little (keeps its volume)."""
    jx, jy = joint
    tx, ty = target
    dx, dy = tx - jx, ty - jy
    L = max(1.0, math.hypot(dx, dy))
    Lr = LEG_REST["front" if front else "hind"]
    ux, uy = dx / L, dy / L
    nx, ny = -uy, ux                      # for a leg going down this points backwards (-x)
    bend = 0.5 * math.sqrt(max(0.0, Lr * Lr - L * L))
    k = max(0.80, min(1.25, (Lr / L) ** 0.4))
    if front:
        b = bend + 2.0
        mid = (jx + dx * 0.5 + nx * b, jy + dy * 0.5 + ny * b)          # elbow goes back
        return tube([(jx, jy), mid, (tx, ty)], (13.0 + puff * 0.5) * k, 9.4 * k, round_start=False)
    b = bend + 4.0
    knee = (jx + dx * 0.38 - nx * b, jy + dy * 0.38 - ny * b)            # knee goes forward
    hk = max(0.0, 1.0 - lift / 12.0) * min(1.0, L / Lr)
    hock = (jx + dx * 0.72 + nx * 7 * hk, jy + dy * 0.72 + ny * 7 * hk)    # the heel, a little back
    return tube([(jx, jy), knee, hock, (tx, ty)], (16.0 + puff * 0.5) * k, 9.2 * k, round_start=False)


def side_body(sh, hip, arch, puff, drop):
    """The loaf between the shoulder and hip joints: withers, a back rising to the rump (a hump when arched), the
    round rump, the belly sweeping up, a deep chest."""
    sx, sy = sh
    hx, hy = hip
    peak = (hx + 12 + 14 * arch, min(sy, hy) - 27 - 30 * arch - puff)
    withers = (sx + 4, sy - 16 + 8 * arch + drop * 0.4)
    b = QPainterPath()
    b.moveTo(*withers)
    b.cubicTo(sx - 12, withers[1] - 4, peak[0] + 22, peak[1], peak[0], peak[1])
    b.cubicTo(peak[0] - 18, peak[1], hx - 24, hy - 14 - 8 * arch, hx - 26, hy + 6)
    b.cubicTo(hx - 25, hy + 22, hx - 17, hy + 32, hx - 8, hy + 34)
    b.cubicTo(hx + 14, hy + 37 - 6 * arch, sx - 22, sy + 35 - 6 * arch, sx - 4, sy + 30)
    b.cubicTo(sx + 12, sy + 28, sx + 20, sy + 14, sx + 18, sy - 2)
    b.cubicTo(sx + 16, sy - 10, sx + 10, withers[1] + 1, withers[0], withers[1])
    b.closeSubpath()
    return b, peak


def side_tail(t0, up, sway, curl, puff, arch):
    """A round tube: up = 1 straight up with the tip hooked forward, 0 out behind, -1 hanging low."""
    # an S: out from the rump first, then curving up (or down), the tip hooking forward
    th = math.radians(-8 + 62 * up + 10 * arch)
    bends = [math.radians(26 * up * curl + 8 * sway), math.radians((14 + 10 * max(0.0, up)) * curl + 12 * sway),
             math.radians((18 + 14 * max(0.0, up)) * curl + 14 * sway)]
    pts = [t0]
    x, y = t0
    for seg, b in zip((20, 26, 22), bends):
        x += -math.cos(th) * seg
        y += -math.sin(th) * seg
        pts.append((x, y))
        th += b
    return tube(pts, 6.6 + puff * 1.9, 6.6 + puff * 1.9)       # fur up: a bottle-brush tail


def draw_side(p, C, kind, pose=None, facing=1):
    """A cat standing / walking / leaping, side on, facing +x (facing = -1 mirrors). One silhouette: the chest runs
    into the near front leg, the rump into the near hind leg; the far legs are darker, behind.
    legs: {"fn" / "ff" / "hn" / "hf": (dx, dy)} paw offsets from below the joint on the ground (dy < 0 lifts it),
    or (dx, dy, "j") offsets from the joint itself (in the air)."""
    q = dict(SIDE, **(pose or {}))
    p.save()
    if facing < 0:
        p.scale(-1, 1)
    if q["rot"]:                                   # a leap: the whole cat follows its path (+ = nose up)
        p.translate(q["bodyx"], SIDE_HIP_Y - q["alt"])
        p.rotate(-q["rot"])
        p.translate(-q["bodyx"], -SIDE_HIP_Y + q["alt"])
    base = C["base"]
    arch, puff, drop = q["arch"], q["puff"], q["head_drop"]
    legs = q["legs"] or {}
    sh, hip = side_joints(q)
    ground = -q["alt"]

    def target(joint, key, dflt):
        v = legs.get(key, dflt)
        if len(v) > 2:
            return (joint[0] + v[0], joint[1] + v[1]), max(0.0, -v[1])
        return (joint[0] + v[0], ground + v[1] - 6), max(0.0, -v[1])

    light = QColor(base).lightness() > 200

    def leg_fill(joint, ty, near):
        if light:                      # a white coat: white legs, only a cool shadow on the far ones (no grey socks)
            col = QColor(base) if near else mix(base, "#b8b6bd", 0.30)
            end = dk(col.name(), 0.05)
        else:
            col = QColor(base) if near else dk(base, 0.16)
            end = dk(col.name(), 0.26)
        g = QLinearGradient(0, joint[1], 0, ty + 6)
        g.setColorAt(0, col)
        g.setColorAt(0.45, col)
        g.setColorAt(1, end)
        return QBrush(g)

    def paw(path_end, near, front):
        x, y = path_end
        col = QColor(base) if near else dk(base, 0.16)
        pw = QPainterPath()
        pw.addEllipse(QRectF(x - 9 + (2 if front else -1), y - 3.5, 19, 10))
        g = QLinearGradient(0, y - 4, 0, y + 6)
        g.setColorAt(0, dk(col.name(), 0.20))
        g.setColorAt(1, dk(col.name(), 0.32))
        return pw, QBrush(g)

    def stripes(path, c):
        if kind != "tabby":
            return
        p.save()
        p.setClipPath(path)
        for f in (0.52, 0.68, 0.84):
            x, y = c[int(f * (len(c) - 1))]
            soft_stroke(p, [(x - 10, y), (x + 10, y + 1)], 2.2, C["stripe"], 80)
        p.restore()

    # far legs, behind everything (darker), each with its own outline
    for joint, key, front, dflt in ((sh, "ff", True, (4.0, 0.0)), (hip, "hf", False, (-4.0, 0.0))):
        tgt, lift = target(joint, key, dflt)
        path, c = side_leg(joint, tgt, front, puff, lift)
        pw, pb = paw(tgt, False, front)
        whole = path.united(pw)
        p.setPen(outline(C))
        p.setBrush(leg_fill(joint, tgt[1], False))
        p.drawPath(whole)
        stripes(path, c)

    # tail
    t0 = (hip[0] - 18, hip[1] - 24 - 6 * arch)
    tail, tc = side_tail(t0, q["tail_up"], q["tail"], q["tail_curl"], puff, arch)
    g = QLinearGradient(tc[0][0], tc[0][1], tc[-1][0], tc[-1][1])
    if kind == "calico":
        g.setColorAt(0, QColor(C["orange"]))
        g.setColorAt(0.7, QColor(C["orange"]))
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
        for f in (0.3, 0.5, 0.7, 0.88):
            x, y = tc[int(f * (len(tc) - 1))]
            j = max(0, int(f * (len(tc) - 1)) - 1)
            ddx, ddy = x - tc[j][0], y - tc[j][1]
            d = max(1e-6, math.hypot(ddx, ddy))
            soft_stroke(p, [(x - ddy / d * 8, y + ddx / d * 8), (x + ddy / d * 8, y - ddx / d * 8)], 2.6,
                        C["stripe"], 110)
        p.restore()

    body, peak = side_body(sh, hip, arch, puff, drop)
    near = []
    for joint, key, front, dflt in ((hip, "hn", False, (4.0, 0.0)), (sh, "fn", True, (-4.0, 0.0))):
        tgt, lift = target(joint, key, dflt)
        path, c = side_leg(joint, tgt, front, puff, lift)
        near.append((path, c, joint, tgt, front))
    for path, c, joint, tgt, front in near:
        p.setPen(Qt.NoPen)
        p.setBrush(leg_fill(joint, tgt[1], True))
        p.drawPath(path.united(paw(tgt, True, front)[0]))
        stripes(path, c)
    top = peak[1]
    bot = max(sh[1], hip[1]) + 36
    g = QLinearGradient(0, top, 0, bot)
    g.setColorAt(0, lt(base, 0.08))
    g.setColorAt(0.6, QColor(base))
    g.setColorAt(1, QColor(base))
    p.setPen(Qt.NoPen)
    p.setBrush(QBrush(g))
    p.drawPath(body)
    p.save()
    p.setClipPath(body)
    mx = (sh[0] + hip[0]) / 2
    if kind == "calico":
        soft_spot(p, mx - 20, top + 10, 30, 18, C["orange"], 255, 0.55)
        soft_spot(p, mx + 12, top + 12, 16, 14, C["black"], 255, 0.55)
        soft_spot(p, hip[0] - 14, hip[1] + 8, 18, 20, C["orange"], 255, 0.5)
    elif kind == "tabby":
        span = sh[0] - hip[0]
        for k, f in enumerate((-0.47, -0.24, -0.01, 0.22, 0.42)):
            x = mx + f * span
            y0 = top - 2 + (6 if k == 4 else 0) + (abs(f) * 4)
            soft_stroke(p, [(x + 3, y0), (x - 5, y0 + 18 + 3 * (k % 2)), (x - 1, y0 + 30 + 4 * (k % 2))],
                        2.4, C["stripe"], 95)
    soft_spot(p, mx, bot - 2, 30, 6, C["belly"], 150, 0.2)
    p.restore()
    sil = body
    for path, c, joint, tgt, front in near:
        sil = sil.united(path).united(paw(tgt, True, front)[0])
    p.setPen(outline(C))
    p.setBrush(Qt.NoBrush)
    p.drawPath(sil)
    p.setPen(QPen(qc(C["outline"], 70), 1.0))
    th = QPainterPath()
    th.moveTo(hip[0] + 16, hip[1] + 6)
    th.cubicTo(hip[0] + 20, hip[1] + 18, hip[0] + 14, hip[1] + 30, hip[0] + 6, hip[1] + 36)
    p.drawPath(th)
    if puff > 0.5:
        p.setPen(outline(C))
        p.setBrush(QColor(base) if kind != "calico" else QColor(C["orange"]))
        for k in range(3):
            x = peak[0] - 14 + k * 12
            y = top + 1 + abs(k - 1) * 2.5
            tuft = QPainterPath()
            tuft.moveTo(x - 6, y + 2)
            tuft.quadTo(x - 3, y - 2 - puff * 0.8, x + 1, y - 3 - puff)
            tuft.quadTo(x, y - 1, x + 5, y + 2)
            p.drawPath(tuft)
    side_head(p, C, kind, sh[0] + 28 + q["head_dx"], sh[1] - 36 + q["head_dy"] + drop, q, 1.05)
    p.restore()


# ---------------------------------------------------------------------------------------------- lying, held
def _coat_tail(p, C, kind, path, c):
    g = QLinearGradient(c[0][0], c[0][1], c[-1][0], c[-1][1])
    if kind == "calico":
        g.setColorAt(0, QColor(C["orange"]))
        g.setColorAt(0.7, QColor(C["orange"]))
        g.setColorAt(0.88, QColor(C["black"]))
        g.setColorAt(1, QColor(C["black"]))
    else:
        g.setColorAt(0, QColor(C["base"]))
        g.setColorAt(1, dk(C["base"], 0.25))
    p.setPen(outline(C))
    p.setBrush(QBrush(g))
    p.drawPath(path)
    if kind == "tabby":
        p.save()
        p.setClipPath(path)
        n = len(c)
        for f in (0.25, 0.45, 0.65, 0.85):
            i = int(f * (n - 1))
            x, y = c[i]
            j = max(0, i - 1)
            ddx, ddy = x - c[j][0], y - c[j][1]
            d = max(1e-6, math.hypot(ddx, ddy))
            soft_stroke(p, [(x - ddy / d * 8, y + ddx / d * 8), (x + ddy / d * 8, y - ddx / d * 8)], 2.6,
                        C["stripe"], 110)
        p.restore()


def _bean_body(p, C, kind, path, box, belly_up=False):
    x0, y0, x1, y1 = box
    base = C["base"]
    g = QLinearGradient(0, y0, 0, y1)
    g.setColorAt(0, lt(base, 0.08) if not belly_up else QColor(C["belly"]))
    g.setColorAt(0.6, QColor(base))
    g.setColorAt(1, dk(base, 0.08))
    p.setPen(Qt.NoPen)
    p.setBrush(QBrush(g))
    p.drawPath(path)
    p.save()
    p.setClipPath(path)
    w, h = x1 - x0, y1 - y0
    if kind == "calico" and not belly_up:
        soft_spot(p, x0 + 0.32 * w, y0 + 0.18 * h, 0.22 * w, 0.30 * h, C["orange"], 255, 0.58)
        soft_spot(p, x0 + 0.62 * w, y0 + 0.10 * h, 0.13 * w, 0.24 * h, C["black"], 255, 0.55)
        soft_spot(p, x0 + 0.10 * w, y0 + 0.55 * h, 0.12 * w, 0.28 * h, C["orange"], 255, 0.5)
    elif kind == "tabby" and not belly_up:
        for f in (0.18, 0.34, 0.50, 0.66, 0.80):
            x = x0 + f * w
            soft_stroke(p, [(x + 3, y0 - 2), (x - 4, y0 + 0.30 * h), (x, y0 + 0.50 * h)], 2.4, C["stripe"], 95)
    if belly_up:
        soft_spot(p, x0 + 0.5 * w, y0 + 0.2 * h, 0.36 * w, 0.30 * h, C["belly"], 230, 0.45)
    p.restore()
    p.setPen(outline(C))
    p.setBrush(Qt.NoBrush)
    p.drawPath(path)


LOAF = dict(eyes=1.0, look=None, turn=0.35, tilt=0.0, ears=0.0, mood="", mouth="", breathe=0.0, tail=0.0)


def draw_loaf(p, C, kind, pose=None):
    """Lying like a loaf, paws tucked under, seen from the front-side; the head turned to you."""
    q = dict(LOAF, **(pose or {}))
    br = q["breathe"]
    p.save()
    # tail wrapped round along the ground in front
    sw = q["tail"]
    tail, tc = tube([(-50, -12), (-58, -2), (-30, 2 + sw), (6 + 6 * sw, 0)], 6.2, 6.2)
    _coat_tail(p, C, kind, tail, tc)
    body = QPainterPath()
    top = -66 - 2 * br
    body.moveTo(-62, -18)
    body.cubicTo(-64, top - 4, -6, top - 8, 30, top + 4)
    body.cubicTo(52, top + 12, 58, -22, 54, -10)
    body.cubicTo(50, 0, -54, 2, -62, -18)
    body.closeSubpath()
    _bean_body(p, C, kind, body, (-64, top - 8, 58, 0))
    for x in (26, 44):                                       # tucked front paws peeking out
        draw_paw(p, C, x, 1, 17, 8)
    draw_head(p, C, kind, 40, -78 - br, 0.95, q["turn"], q["tilt"],
              {"eyes": q["eyes"], "look": q["look"] if q["look"] is not None else (0.3, 0.1), "ears": q["ears"],
               "mood": q["mood"], "mouth": q["mouth"], "flip": q.get("flip")})
    p.restore()


def draw_sleep(p, C, kind, pose=None):
    """Curled up asleep: a round bun, the head tucked in on the front, the tail wrapped round the nose."""
    q = dict(LOAF, **(pose or {}))
    br = q["breathe"]
    p.save()
    body = QPainterPath()
    h = 62 + 2.5 * br
    body.addEllipse(QRectF(-62, -h, 124, h))
    _bean_body(p, C, kind, body, (-62, -h, 62, 0))
    # ears and head on the right front, turned towards you, chin on the paws
    draw_head(p, C, kind, 24, -34 - br * 0.6, 0.86, q["turn"], 18 + q["tilt"],
              {"eyes": min(q["eyes"], 0.0) if q["eyes"] < 0.5 else q["eyes"], "look": (0.0, 0.3),
               "ears": q["ears"], "mood": q["mood"], "mouth": q["mouth"], "flip": q.get("flip")})
    tail, tc = tube([(-56, -14), (-44, 2), (0, 4), (30 + 4 * q["tail"], -4)], 7.0, 6.4)
    _coat_tail(p, C, kind, tail, tc)
    p.restore()


BELLY = dict(eyes=1.0, look=None, ears=0.0, mood="happy", mouth="", breathe=0.0, tail=0.0, paws=None, kick=0.0,
             wiggle=0.0, hug=0.0)


def draw_belly(p, C, kind, pose=None):
    """On its back, paws up and curled, the light belly showing; the head lying sideways, looking at you."""
    q = dict(BELLY, **(pose or {}))
    p.save()
    wg = q["wiggle"]
    p.rotate(wg * 3)
    sw = q["tail"]
    tail, tc = tube([(-58, -14), (-76, -8 + 4 * sw), (-92, -16 + 8 * sw), (-100, -32 + 10 * sw)], 6.4, 6.4)
    _coat_tail(p, C, kind, tail, tc)
    paws = q["paws"] or {}
    kick, hug = q["kick"], q["hug"]
    far = dk(C["base"], 0.12) if QColor(C["base"]).lightness() <= 200 else QColor(mix(C["base"], "#b8b6bd", 0.22))
    # (joint, knee / elbow, paw): front legs bent at the wrist, paws flopped towards the face (or hugging the hand,
    # pointing back over the belly); hind legs knees up, paws up and apart (kicking: pumping out and in)
    k1, k2 = kick, -kick
    legs = {
        "hf": ((-36, -44), (-30 + 16 * k2, -80 + 8 * k2), (-48 - 24 * k2, -96 - 4 * k2)),
        "ff": ((18, -52), (22 - 4 * hug, -90), (32 - 22 * hug, -84 + 6 * hug)),
        "hn": ((-24, -46), (-14 + 16 * k1, -84 + 8 * k1), (-36 - 24 * k1, -104 - 4 * k1)),
        "fn": ((30, -50), (38 - 6 * hug, -90), (48 - 26 * hug, -80 + 6 * hug)),
    }
    for key, v in paws.items():
        if key in legs:
            legs[key] = (legs[key][0], legs[key][1], v)
    for key in ("hf", "ff"):
        a, m, b = legs[key]
        _limb(p, C, a, b, 13 if key[0] == "h" else 11.5, 9, 0, far, mid=m)
    # the near legs too grow from behind the body's upper edge (a clean join, no notch)
    for key in ("hn", "fn"):
        a, m, b = legs[key]
        _limb(p, C, a, b, 13.5 if key[0] == "h" else 12, 9.5, 0, None, mid=m)
    body = QPainterPath()
    body.moveTo(-64, -24)
    body.cubicTo(-68, -64, 50, -72, 62, -32)
    body.cubicTo(66, -6, -60, 4, -64, -24)
    body.closeSubpath()
    _bean_body(p, C, kind, body, (-66, -68, 66, 0), belly_up=True)
    draw_head(p, C, kind, 68, -40, 0.95, 0.15, -34,
              {"eyes": q["eyes"], "look": q["look"] if q["look"] is not None else (0.0, 0.0), "ears": q["ears"],
               "mood": q["mood"], "mouth": q["mouth"]})
    p.restore()


HANG = dict(eyes=1.0, look=None, ears=0.3, mood="", mouth="", tilt=0.0, swing=0.0, pedal=0.0, curl=0.0, tail=0.0,
            tuck=False)


def _limb(p, C, a, b, w0, w1, bow=0.0, col=None, paw=(17, 10), mid=None):
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    dx, dy = b[0] - a[0], b[1] - a[1]
    d = max(1e-6, math.hypot(dx, dy))
    if mid is None:
        mid = (mx - dy / d * bow, my + dx / d * bow)
    path, c = tube([a, mid, b], w0, w1, round_start=False)
    base = col or QColor(C["base"])
    g = QLinearGradient(a[0], a[1], b[0], b[1])
    g.setColorAt(0, base)
    g.setColorAt(0.5, base)
    g.setColorAt(1, points_col(C) if col is None else dk(base.name(), 0.2))
    p.setPen(Qt.NoPen)
    p.setBrush(QBrush(g))
    p.drawPath(path)
    # outline everything but where the leg grows out of the body (no flat seam at the top)
    p.save()
    clip = QPainterPath()
    clip.addRect(QRectF(-400, -400, 800, 800))
    hole = QPainterPath()
    hole.addEllipse(QPointF(a[0], a[1]), w0 + 2.5, w0 + 2.5)
    p.setClipPath(clip.subtracted(hole))
    p.setPen(outline(C))
    p.setBrush(Qt.NoBrush)
    p.drawPath(path)
    p.restore()
    if paw:
        draw_paw(p, C, b[0], b[1] + paw[1] * 0.55, paw[0], paw[1])
    return path


def draw_hang(p, C, kind, pose=None):
    """Picked up / held. The origin is the hand at the scruff, everything hangs below it. Rubber-hose legs dangle;
    curl folds the cat into a ball (held in arms); pedal kicks the legs (wriggling)."""
    q = dict(HANG, **(pose or {}))
    p.save()
    p.rotate(q["swing"] * 7)
    cu, ped = q["curl"], q["pedal"]
    limp = 1.0 - cu
    bot = 104 + 12 * limp - 26 * cu                       # bottom of the body: hanging limp it stretches long
    # tail: hangs, or wraps up round the front when curled
    sw = q["tail"]
    if cu < 0.5 and q["tuck"]:                          # limp: the tail hangs and curls under, between the legs
        tpts = [(6, bot - 4), (12 + 4 * sw, bot + 20), (6 + 6 * sw, bot + 34), (-8 + 6 * sw, bot + 30)]
    elif cu < 0.5:
        tpts = [(6, bot - 4), (14 + 6 * sw, bot + 20), (8 + 12 * sw, bot + 42), (-6 + 12 * sw, bot + 48)]
    else:
        tpts = [(14, bot - 8), (34, bot - 10), (36, bot - 36), (22 + 4 * sw, bot - 52)]
    tail, tc = tube(tpts, 6.2, 6.2)
    _coat_tail(p, C, kind, tail, tc)
    # hind legs: short, dangling (or tucked up)
    for side in (-1, 1):
        kk = ped * math.sin(side * 1.3) * 9
        a = (side * 20, bot - 14)
        b = (side * (19 + 6 * cu) + kk * 0.3, bot + 22 + 8 * limp - 34 * cu + kk)
        _limb(p, C, a, b, 14.5, 10.5, side * 4 * (1 - 0.7 * limp))
    body = QPainterPath()
    body.moveTo(-18, 26)
    body.cubicTo(-34, 44, -40, bot - 26, -32, bot - 4)
    body.cubicTo(-24, bot + 10, 24, bot + 10, 32, bot - 4)
    body.cubicTo(40, bot - 26, 34, 44, 18, 26)
    body.closeSubpath()
    _bean_body(p, C, kind, body, (-40, 26, 40, bot + 8))
    # front legs hang in front of the belly (or fold up to the chest)
    for side in (-1, 1):
        kk = ped * math.sin(side * 1.3 + 1.7) * 9
        a = (side * 14, 48)
        b = (side * (11 - 3 * cu) + kk * 0.3, 86 + 10 * limp - 38 * cu + kk)
        _limb(p, C, a, b, 9.5, 7.2, -side * 3 * (1 - 0.7 * limp))
    if cu < 0.5:                                          # the scruff, pinched up by the hand
        sc = QPainterPath()
        sc.moveTo(-9, -25)
        sc.quadTo(-4, -33, 0, -39)
        sc.quadTo(4, -33, 9, -25)
        sc.closeSubpath()
        p.setPen(outline(C))
        p.setBrush(QColor(C["base"]))
        p.drawPath(sc)
    draw_head(p, C, kind, 0, 4, 1.0, 0.0, q["tilt"],
              {"eyes": q["eyes"], "look": q["look"] if q["look"] is not None else (0.0, 0.2), "ears": q["ears"],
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
