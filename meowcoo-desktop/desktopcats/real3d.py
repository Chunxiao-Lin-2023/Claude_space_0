# -*- coding: utf-8 -*-
"""The third cat model (第三版 · 真猫): Maomao and Gugu modelled after the photos and video of the real cats,
rendered in Blender (tools/cat3/: metaball body, particle fur, a rig and an action library) into sprite sheets
(sprites3d/<kind>/<action>.webp + .json). This module picks the frame for what the cat is doing and draws it.

It rides on the new model's machinery (real_poses): the same action names and timing, the distance-driven gait
(planted paws), the jump by flight angle, the keyboard duty (one keystroke = one slap, the mouse reach), so the
state machine and the desk work the same; only the drawing differs. Each cat also has its own moves from the
reference: Maomao drapes her front paws over an edge and rubs her cheek chin-up, Gugu sprawls out long, sniffs
along nose-down and kicks his blue fish on his back.
"""
import json
import math
import os
import random

from PySide6.QtCore import QPointF, QRectF, Qt
from PySide6.QtGui import QPainter, QPixmap

from . import art_real as R, real_poses as RP

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sprites3d")
V2_BODY = float(R.SIDE_SH_X - R.SIDE_HIP_X)     # the 2D model's shoulder-to-hip length (units): sprites match it
SIZE = 1.2                                      # .. times this (the 2D cat's big head makes it look bigger)

# cm the 3D cat moves per gait cycle (tools/cat3/actions3d.py POSE_DIST): the gait phase of the sprites is the
# app's distance-driven gait converted to these, so the planted paws stay put on the screen
DIST3D = {"walk": 13.0 / 0.6, "sniff": 13.0 * 0.8 / 0.6, "run": 52.0, "annoyed": 17.0 / 0.6, "stalk": 7.0 / 0.6}
ONE_SHOT = {"yawn", "stretch", "land", "groom", "swat"}
# the cats' own moves: (cat, action) -> (its variant, chance each time the action starts)
VARIANTS = {("maomao", "loaf"): ("drape", 0.35), ("maomao", "nuzzle"): ("chinrub", 0.65),
            ("gugu", "sleep"): ("sprawl", 0.45), ("gugu", "kick"): ("fishkick", 0.6),
            ("gugu", "belly"): ("fishkick", 0.3), ("gugu", "walk"): ("sniff", 0.3)}
FADE = 0.16                                     # cross-fade between actions (s)

_META, _PIX = {}, {}                             # (_PIX: insertion order = least recently used first)
KEEP = 14
KIND = {"calico": "maomao", "tabby": "gugu"}     # the app's cat kinds -> the sprite folders (the real cats' names)


def meta(kind):
    if kind not in _META:
        m = None
        try:
            with open(os.path.join(HERE, kind, "meta.json"), encoding="utf-8") as f:
                m = json.load(f)
        except Exception:
            m = None
        _META[kind] = m
    return _META[kind]


def available(kind=None):
    kinds = [KIND.get(kind, kind)] if kind else ["maomao", "gugu"]
    return all(meta(k) is not None and "sit" in meta(k).get("actions", {}) for k in kinds)


def sheet(kind, act):
    """The action's sprite sheet, decoded on first use; only the most recently used ones stay in memory (all of
    them would take ~120 MB, a cat uses a handful at a time)."""
    key = (kind, act)
    pm = _PIX.pop(key, False)
    if pm is False:
        pm = QPixmap(os.path.join(HERE, kind, act + ".webp"))
        pm = None if pm.isNull() else pm
    _PIX[key] = pm
    while len(_PIX) > KEEP:
        _PIX.pop(next(iter(_PIX)))
    return pm


def _frames(kind, act):
    m = meta(kind)
    a = m["actions"].get(act) if m else None
    return a["frames"] if a else None


def ease(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def _scale(kind):
    """Screen px per v2 unit is the caller's k; sprite px -> v2 units: V2_BODY / body_px."""
    m = meta(kind)
    return V2_BODY * SIZE / m["body_px"], m["pxcm"]


def _variant(c, kind, name):
    """The cat's own take on an action, chosen once each time the action starts."""
    v = VARIANTS.get((kind, name))
    if not v:
        return name
    st = getattr(c, "_r3v", None)
    pt = getattr(c, "pose_t", 0.0) or 0.0
    if st is None or st[0] != name or pt < st[1]:
        st = [name, pt, v[0] if random.random() < v[1] else name]
    st[1] = pt
    c._r3v = st
    act = st[2]
    return act if _frames(kind, act) else name


def pick(c, kind, name):
    """(action, frame index) of the sprite for the new-model action `name` the cat is doing."""
    t = getattr(c, "anim_t", 0.0)
    if name == "standoff":
        name = "headpush"
    if name == "crouch" and getattr(c, "state", "") in ("stalk", "hunt"):
        name = "stalk"
    if name == "jump":
        k, ang, _ = RP.jump_info(c, t)
        if k < 0:
            return _timed(kind, "crouch", t)
        if k > 1:
            return _timed(kind, "land", (k - 1.0) * 0.3)
        fr = _frames(kind, "jump")
        u = (40.0 - max(-40.0, min(40.0, ang))) / 80.0
        return "jump", int(round(u * (len(fr) - 1)))
    if name == "type":
        tap = getattr(c, "kb_tap", None)
        if tap is not None and tap[1] < RP.TAP:
            act = "type_r" if tap[2] < 0 else "type_l"
            n = len(_frames(kind, act))
            return act, min(n - 1, int(tap[1] / RP.TAP * n))
        return _timed(kind, "kb_rest", t)
    if name == "mouse":
        reach = getattr(c, "kb_reach", None)
        n = len(_frames(kind, "mouse"))
        if reach is None:
            u = (t % 3.0) / 3.0
            reach = ease(u / 0.25) if u < 0.25 else (1.0 if u < 0.75 else 1.0 - ease((u - 0.75) / 0.25))
        return "mouse", int(round(ease(reach) * (n - 1)))
    name = _variant(c, kind, name)
    if not _frames(kind, name):
        name = "sit"
    if name in DIST3D or name == "stalk":
        g = getattr(c, "ngait", None)
        if g is not None:
            # the app's gait is in 2D-model cycles: convert the distance to the 3D cycle
            v2 = RP.POSE_DIST.get("crouch" if name == "stalk" else ("walk" if name == "sniff" else name),
                                  RP.WALK_DIST)
            per_unit, pxcm = _scale(kind)
            d3 = DIST3D[name] * pxcm * per_unit                # the 3D cycle in v2 units
            ph = (g * v2 / d3) % 1.0
            n = len(_frames(kind, name))
            return name, int(ph * n) % n
    if name in ONE_SHOT:
        lt = getattr(c, "pose_t", None)
        return _timed(kind, name, lt if lt is not None else t, once=True)
    return _timed(kind, name, t)


def _timed(kind, act, t, once=False):
    m = meta(kind)["actions"][act]
    n = len(m["frames"])
    T = m["T"]
    u = (min(t, T * 0.999) if once else (t % T)) / T
    return act, int(u * n) % n


def _draw_frame(p, kind, act, fi, alpha=1.0, clip=None):
    pm = sheet(kind, act)
    fr = _frames(kind, act)
    if pm is None or not fr:
        return None
    f = fr[min(fi, len(fr) - 1)]
    p.save()
    if alpha < 0.999:
        p.setOpacity(p.opacity() * alpha)
    if clip is not None:
        p.setClipRect(clip, Qt.IntersectClip)
    p.drawPixmap(QRectF(-f["o"][0], -f["o"][1], f["w"], f["h"]), pm, QRectF(f["x"], f["y"], f["w"], f["h"]))
    p.restore()
    return f


def draw(p, c, kind, name, k, facing=1.0, shape=(1.0, 1.0), props=None):
    """Draw the cat with its ground origin at the painter's (0, 0); k: screen px per 2D-model unit (as
    draw_new's); facing -1..1 (narrowed while it turns); props: the step's _props (the desk, the bowl).
    Returns (head QPointF in the painter's coordinates, head radius in units, x scale) or None."""
    kind = KIND.get(kind, kind)
    if not available(kind):
        return None
    act, fi = pick(c, kind, name)
    per_unit, pxcm = _scale(kind)
    fb, fh = shape
    s = per_unit                                  # sprite px -> units
    f = max(-1.0, min(1.0, facing))
    fx = (1.0 if f >= 0 else -1.0) * max(0.44, abs(f))
    p.save()
    p.scale(k * fx, k)
    # the change from the previous action: a quick cross-fade (the 2D model blends its poses)
    prev = getattr(c, "_r3prev", None)
    cur = (act, fi)
    fade = getattr(c, "_r3fade", None)
    if prev is not None and prev[0] != act and act not in ("type_l", "type_r", "kb_rest"):
        fade = [prev, 0.0, getattr(c, "anim_t", 0.0)]
    if fade is not None:
        fade[1] = (getattr(c, "anim_t", 0.0) - fade[2]) / FADE
        if fade[1] >= 1.0:
            fade = None
    c._r3prev, c._r3fade = cur, fade
    sx, sy = s * (0.86 + 0.14 * fb), s * (0.96 + 0.04 * fh)
    frames = _frames(kind, act)
    F = frames[min(fi, len(frames) - 1)]
    view = meta(kind)["actions"][act]["view"]
    hang = act in ("dangle", "wriggle")
    desk = isinstance(props, tuple) and props and props[0] == "desk"

    def place(pp, fr):
        pp.scale(sx, sy)
        if hang:                                   # the scruff in the hand, 182 units above the ground origin
            sw = getattr(c, "swing", 0.0) * getattr(c, "facing", 1) / 7.0 if getattr(c, "state", "") == "dragged" else 0.0
            pp.translate(0, -182.0 / sy)
            pp.rotate(-sw * 14.0)
            pp.translate(fr["o"][0] - fr["scruff"][0], fr["o"][1] - fr["scruff"][1])

    def one(fr_act, fr_i, alpha, clip=None):
        frs = _frames(kind, fr_act)
        if not frs:
            return
        fr = frs[min(fr_i, len(frs) - 1)]
        p.save()
        place(p, fr)
        _draw_frame(p, kind, fr_act, fr_i, alpha, clip)
        p.restore()

    if desk and view == "front":
        _, mx, key_x = props
        # the keyboard's top edge where the paws rest (the duty frames all share the resting paws)
        rest = _frames(kind, "kb_rest") or frames
        r0 = rest[0]
        py = max((pw[1] - r0["o"][1]) for pw in r0["paws"]) * sy - 2.0
        pxs = [(pw[0] - r0["o"][0]) * sx for pw in r0["paws"]]
        kb_x = sum(pxs) / 2.0
        # the body above the keyboard's top edge
        p.save()
        place(p, F)
        top_clip = QRectF(-4000, -4000, 8000, 4000 + py / sy)
        _draw_frame(p, kind, act, fi, 1.0, top_clip)
        p.restore()
        keys = ()
        if key_x is not None:
            kw = (150 - 12) / 14.5
            keys = ((1, max(0, min(13, int((key_x - kb_x + 69) / kw)))),)
        R.draw_keyboard(p, kb_x, py, 150, keys)
        mouse_x = kb_x - 78 - (getattr(c, "kb_mx", 0.0) if act == "mouse" else 0.0) * 0.3
        R.draw_mouse(p, mouse_x, py + 6, 0.9)
        # the front paws over the keyboard
        p.save()
        place(p, F)
        for pw in F["paws"]:
            _draw_frame(p, kind, act, fi, 1.0, QRectF(pw[0] - F["o"][0] - 11, -4000, 22, 4000 + pw[1] - F["o"][1] + 9))
        p.restore()
    else:
        if fade is not None:
            one(fade[0][0], fade[0][1], 1.0 - ease(fade[1]))
            one(act, fi, ease(fade[1]))
        else:
            one(act, fi, 1.0)
        if desk:                                   # dozing behind the keyboard: the whole desk in front
            rest = _frames(kind, "kb_rest")
            kb_x, py = 12.0, -14.0
            if rest:
                r0 = rest[0]
                py = max((pw[1] - r0["o"][1]) for pw in r0["paws"]) * sy - 2.0
            R.draw_keyboard(p, kb_x, py, 150)
            R.draw_mouse(p, kb_x - 78, py + 6, 0.9)
        elif props == "bowl":
            RP.draw_bowl(p, 88)
    # where the head is (hats, bubbles)
    hx, hy, hr = F["head"]
    if hang:
        hx_u = (hx - F["scruff"][0]) * sx
        hy_u = (hy - F["scruff"][1]) * sy - 182.0
    else:
        hx_u, hy_u = (hx - F["o"][0]) * sx, (hy - F["o"][1]) * sy
    p.restore()
    return QPointF(hx_u * k * fx, hy_u * k), hr * s, fx


def preview(p, kind, w, h):
    """A sitting frame for the settings page (cat_preview), fitted into w x h with the ground at the bottom."""
    kind = KIND.get(kind, kind)
    if not available(kind):
        return None
    fr = _frames(kind, "sit")[0]
    pm = sheet(kind, "sit")
    if pm is None:
        return None
    k = min((w - 8) / fr["w"], (h - 8) / fr["h"])
    p.save()
    p.setRenderHint(QPainter.SmoothPixmapTransform)
    p.translate((w - fr["w"] * k) / 2, h - 4 - fr["h"] * k)
    p.scale(k, k)
    p.drawPixmap(QRectF(0, 0, fr["w"], fr["h"]), pm, QRectF(fr["x"], fr["y"], fr["w"], fr["h"]))
    p.restore()
    hx, hy, hr = fr["head"]
    return QPointF((w - fr["w"] * k) / 2 + hx * k, h - 4 - fr["h"] * k + hy * k), hr * k
