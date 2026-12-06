# -*- coding: utf-8 -*-
"""Every action of the new cat model (新模型) as a function of time: ACTIONS[name] = (cycle seconds, fn(t) -> list
of draw steps). A draw step is (view, pose) with view one of "front", "side", "side_l" (facing left), "loaf",
"sleep", "belly", "hang". render(p, C, kind, name, t) draws one frame with the cat's origin at (0, 0) on the ground.

The motion follows the cartoon rules the model is built on: rubber-hose legs (a leg is as long as it needs to be),
squash and stretch on every push and landing, overlapping action (head, ears and tail settle after the body),
slow in / slow out (ease) and a little anticipation before big moves."""

import math

from . import art_real as R

PI = math.pi

# Distance the body travels per gait cycle, in model units. The app advances the gait by distance moved
# (gait += moved / (stride * scale), as the old model does), so planted paws never slide.
WALK_STRIDE = 30.0                       # paw sweep while on the ground (art_real.walk_legs stride)
WALK_DIST = WALK_STRIDE / R.WALK_STANCE  # = 50 units per walk cycle
RUN_DIST = 170.0                         # per gallop cycle
STALK_DIST = 18.0 / R.WALK_STANCE        # the low creep
ANNOY_STRIDE = 56.0                      # the huffy trot: big straight steps
ANNOY_DIST = ANNOY_STRIDE / R.WALK_STANCE
# distance per gait cycle for each moving action (the app: gait += moved / (POSE_DIST[pose] * scale))
POSE_DIST = {"walk": WALK_DIST, "run": RUN_DIST, "annoyed": ANNOY_DIST, "crouch": STALK_DIST, "jump": RUN_DIST}


def phase_of(c, t, rate):
    """Gait phase: the cat's distance-driven gait in the app, time * rate in the review sheets."""
    g = None
    if c is not None:
        g = getattr(c, "ngait", None)              # the app's new-model gait (its own stride)
        if g is None:
            g = getattr(c, "gait", None)
    return g if g is not None else t * rate


def jump_info(c, t=0.0, T=1.3):
    """(phase, nose-up angle in degrees, lift) of a leap. In the app it comes from the real flight (vertical and
    horizontal speed, as the old model does: the body follows its path); in the review sheets a jump is simulated:
    crouch (phase < 0), flight (0..1), landing (> 1); lift is the simulated height (the app moves the window)."""
    if c is not None:
        ji = getattr(c, "jump_info", None)
        if ji is not None:
            return ji[0], ji[1], 0.0
        if getattr(c, "airborne", False) and hasattr(c, "valt"):
            sc = getattr(c, "sc", 1.0) or 1.0
            ang = math.degrees(math.atan2(c.valt / sc, abs(getattr(c, "vx", 0.0)) / sc + 160.0))
            return (0.3 if c.valt > 0 else 0.75), ang, 0.0
        return 0.5, 0.0, 0.0
    u = (t % T) / T
    if u < 0.25:
        return u / 0.25 - 1.0, 0.0, 0.0
    if u < 0.78:
        s = (u - 0.25) / 0.53
        H, dur, vx = 70.0, 0.53 * T, 260.0
        lift = 4 * H * s * (1 - s)
        valt = 4 * H * (1 - 2 * s) / dur
        return s, math.degrees(math.atan2(valt, vx + 160.0)), lift
    return 1.0 + (u - 0.78) / 0.22, 0.0, 0.0


def ease(x):
    return R.ease(x)


def tri(x):
    """0 -> 1 -> 0 over x in 0..1"""
    return 1.0 - abs(2.0 * (x % 1.0) - 1.0)


def blink(t, every=3.7, dur=0.16, off=0.0):
    u = (t + off) % every
    if u < dur:
        return abs(u / dur * 2.0 - 1.0)
    return 1.0


def local_t(c, t):
    """Time since this action began (the app sets c.pose_t when the pose changes); one-shot moves (a yawn, the
    stretch, a landing) start from their beginning instead of wherever the global clock is."""
    v = getattr(c, "pose_t", None) if c is not None else None
    return v if v is not None else t


def sway(t, period, amp=1.0, phase=0.0):
    return amp * math.sin(2 * PI * (t / period + phase))


# ------------------------------------------------------------------------------------------------ front family
def a_sit(t, c=None):
    return [("front", {"breathe": sway(t, 3.2), "eyes": blink(t), "tail": sway(t, 4.0, 0.6),
                       "tail_up": 0.15 + sway(t, 8.0, 0.15), "tilt": sway(t, 7.0, 4.0),
                       "look": (sway(t, 7.0, 0.5, 0.2), 0.05)})]


def a_happy(t, c=None):
    """Content: eyes squeezed into happy arcs, kneading with the front paws, tail up and swaying."""
    k = (t / 0.9) % 1.0
    left = k < 0.5
    press = tri(k * 2.0)
    pl = (-13, -2 - 19 * press) if left else None
    pr = (13, -2 - 19 * press) if not left else None
    return [("front", {"mood": "happy", "paw_l": pl, "paw_r": pr, "squash": 0.35 * (1.0 - press),
                       "lean": (-5 if left else 5) * press, "tail": sway(t, 2.2, 0.8), "tail_up": 0.4,
                       "breathe": sway(t, 3.0), "tilt": sway(t, 1.8, 3.0)})]


def a_beg(t, c=None):
    """Sitting up tall, paws curled at the chest, looking up."""
    bob = sway(t, 1.4, 1.0)
    return [("front", {"squash": -2.4 + 0.2 * bob, "paw_l": (-9, -66 + 2 * bob), "paw_r": (9, -66 - 2 * bob),
                       "look": (0.0, -0.7), "tilt": sway(t, 2.8, 6.0), "eyes": blink(t, 3.0),
                       "mouth": "open" if (t % 2.8) < 0.5 else "", "tail": sway(t, 2.0, 0.7), "tail_up": 0.3})]


def a_groom(t, c=None, T=2.4):
    """Washing: the paw comes up to the mouth and gets licked (head bowed to it, tongue out), then wipes up
    over the cheek to the ear, the head tipping into it; eyes shut throughout."""
    u = (t % T) / T
    if u < 0.55:
        lick = tri((u / 0.55) * 3.0)
        paw = (8 + 2 * lick, -100 + 5 * lick)
        return [("front", {"paw_r": paw, "tilt": -10 + 4 * lick, "eyes": 0.0, "mouth": "tongue" if lick > 0.35 else "",
                           "head": (-2, -126 + 3 * lick), "tail": sway(t, 3.0, 0.4), "lean": 2, "breathe": sway(t, 3.0)})]
    e = ease((u - 0.55) / 0.45)
    w = math.sin(PI * e)
    paw = (8 + 18 * w, -100 - 30 * w)
    return [("front", {"paw_r": paw, "tilt": -10 + 22 * w, "eyes": 0.0, "head": (-2 - 3 * w, -126 + 2 * w),
                       "ears": 0.35 * w, "tail": sway(t, 3.0, 0.4), "lean": 2 + 3 * w, "breathe": sway(t, 3.0)})]


def a_yawn(t, c=None, T=2.4):
    """A big yawn: the head tips back, the eyes squeeze shut, the mouth opens wide (fangs, tongue), the ears go
    back and the body stretches up a little; then it all settles with a smack."""
    u = (local_t(c, t) % T) / T
    o = ease(u / 0.35) if u < 0.35 else (1.0 if u < 0.65 else 1.0 - ease((u - 0.65) / 0.35))
    return [("front", {"mouth": "yawn" if o > 0.3 else ("open" if o > 0.12 else ""), "eyes": max(0.0, 1.0 - 1.8 * o),
                       "tilt": sway(t, 9.0, 2.0), "head": (0, -128 - 8 * o), "squash": -0.9 * o, "ears": 0.55 * o,
                       "look": (0.0, -0.4 * o), "tail": sway(t, 3.0, 0.4), "tail_up": 0.2 + 0.3 * o})]


def a_swat(t, c=None, T=1.1):
    """Anticipation (paw cocked back at the chest), a fast swipe up and out to the side showing the beans,
    a slower recovery."""
    u = (t % T) / T
    if u < 0.30:
        e = ease(u / 0.30)
        paw, lean, sq = (13 + 4 * e, -2 - 44 * e), -4 * e, 0.4 * e
    elif u < 0.42:
        e = ease((u - 0.30) / 0.12)
        paw, lean, sq = (17 + 54 * e, -46 - 72 * e), -4 + 14 * e, 0.4 - 0.8 * e
    elif u < 0.6:
        paw, lean, sq = (71, -118), 10, -0.4
    else:
        e = ease((u - 0.6) / 0.4)
        paw, lean, sq = (71 - 58 * e, -118 + 116 * e), 10 - 10 * e, -0.4 + 0.4 * e
    return [("front", {"paw_r": paw if u < 0.97 else None, "lean": lean, "squash": sq, "look": (0.9, -0.2),
                       "ears": 0.4, "tail": sway(t, 0.8, 0.9), "tilt": lean * 0.4})]


def a_greet(t, c=None):
    """Says hello (the old greet): a front paw up beside the face, waving; happy squint, a meow, tail straight up."""
    u = (t % 2.0) / 2.0
    wave = math.sin(2 * PI * t / 0.45)
    return [("front", {"paw_r": (44 + 12 * wave, -114 - 5 * math.cos(2 * PI * t / 0.45)), "tail_up": 1.0,
                       "tail": sway(t, 1.0, 0.5), "mouth": "open" if 0.15 < u < 0.4 else "",
                       "mood": "happy" if u > 0.45 else "", "lean": 4, "tilt": -5 + sway(t, 2.0, 4.0)})]


def a_nuzzle(t, c=None):
    """Rubbing its cheek on something beside it (the cursor / the other cat, old nuzzle): head turned and tipped
    towards it, pushing out and back along it, eyes squeezed happy, tail up."""
    k = 0.5 + 0.5 * sway(t, 1.6, 1.0)
    return [("front", {"turn": 0.55, "tilt": 14 + 10 * k, "head": (10 + 9 * k, -124 + 3 * k), "lean": 6 + 6 * k,
                       "mood": "happy", "squash": 0.2 * k, "ears": 0.25, "tail_up": 0.8,
                       "tail": sway(t, 1.6, 0.6, 0.25)})]


def a_groom_other(t, c=None):
    """Washing the other cat beside it: head turned and reaching over and down to it, each lick a downward drag of
    the tongue, eyes shut."""
    k = (t / 0.6) % 1.0
    drag = ease(k / 0.7) if k < 0.7 else 1.0 - ease((k - 0.7) / 0.3)
    return [("front", {"turn": 0.75, "tilt": 22 + 6 * drag, "head": (16 + 2 * drag, -122 + 7 * drag), "eyes": 0.0,
                       "mouth": "tongue" if k < 0.75 else "", "lean": 9, "ears": 0.15, "tail": sway(t, 2.4, 0.5),
                       "tail_up": 0.5})]


def a_pant(t, c=None):
    """Hot / out of breath: tongue hanging out, quick breaths heaving the chest, eyes half shut, ears a bit back."""
    q = sway(t, 0.32, 1.0)
    return [("front", {"mouth": "pant", "breathe": 4.0 * q, "squash": 0.18 * q, "eyes": 0.6, "ears": 0.3,
                       "head": (0, -127 + 1.5 * q), "tilt": sway(t, 1.9, 3.0), "tail": sway(t, 2.0, 0.3),
                       "tail_up": -0.1})]


def a_grumpy(t, c=None):
    """Bothered: ears back, eyes half shut and flat, the tail tip flicking."""
    flick = math.sin(2 * PI * t / 0.6) * (1.0 if (t % 2.4) < 1.2 else 0.2)
    return [("front", {"mood": "grumpy", "ears": 0.85 + 0.15 * max(0.0, flick), "tail": flick * 0.9, "tail_up": -0.2,
                       "tilt": -4 + sway(t, 4.8, 2.0), "squash": 0.15 + 0.05 * sway(t, 3.0), "breathe": sway(t, 3.0),
                       "look": (0.4 * sway(t, 4.8, 1.0), 0.1)})]


def a_annoyed(t, c=None):
    """Had enough: a stiff-legged huffy trot away (big straight steps, a bouncy gait), nose in the air, eyes
    shut in disdain, tail straight up flicking its tip, muttering. Distance-driven like the walk (ANNOY_DIST per
    cycle), so it only trots while it actually moves."""
    ph = phase_of(c, t, 1.0 / 0.5) % 1.0
    w = 2 * PI * ph
    legs = R.walk_legs(ph, ANNOY_STRIDE, 9)
    return [("side", {"legs": legs, "bob": -2.5 * abs(math.sin(2 * w)), "rot": 2.0,
                      "tilt": -12 + 2 * math.sin(2 * w), "head_dy": -3, "mood": "" if (t % 1.8) < 1.2 else "angry",
                      "eyes": 0.0 if (t % 1.8) < 1.2 else 1.0, "ears": 0.6,
                      "mouth": "open" if 1.2 <= (t % 1.8) < 1.5 else "", "tail_up": 1.0, "tail_curl": 0.5,
                      "tail": 0.5 * math.sin(2 * PI * t / 0.3), "look": (1.0, -0.2)})]


def a_lick(t, c=None):
    """Licking a treat held up: neck stretched up, tongue going."""
    k = (t / 0.5) % 1.0
    return [("front", {"squash": -1.8, "head": (0, -134 - 5 * tri(k)), "tilt": 6, "look": (0.2, -0.9), "ears": 0.1,
                       "mouth": "tongue" if tri(k) > 0.35 else "", "eyes": 0.6,
                       "tail_up": 0.6, "tail": sway(t, 1.4, 0.5)})]


KEY_SPOTS = ((-34, -6), (30, -7), (-16, -4), (40, -8), (-40, -6), (22, -5), (-8, -3), (12, -6))
TAP = 0.30                                      # one keystroke, seconds


def _tap(u, side, kx, ky):
    """One keystroke at progress u (0..1): curl up just above the keys, slap the key, back to the edge."""
    rest = (side * 15.0, -17.0)
    curl = (side * 14, -32)                     # just above the keys (not up at the chest)
    if u < 0.35:
        e = ease(u / 0.35)
        return (rest[0] + (curl[0] - rest[0]) * e, rest[1] + (curl[1] - rest[1]) * e), -0.15 * e
    if u < 0.55:
        e = ease((u - 0.35) / 0.2)
        return (curl[0] + (kx - curl[0]) * e, curl[1] + (ky - curl[1]) * e), -0.15 + 0.5 * e
    if u < 0.8:
        return (kx, ky), 0.35 * (1.0 - ease((u - 0.55) / 0.25))
    e = ease((u - 0.8) / 0.2)
    return (kx + (rest[0] - kx) * e, ky + (rest[1] - ky) * e), 0.0


def a_type(t, c=None, rate=6.0):
    """Typing along with the keyboard: both front paws rest on its top edge (as the reference); one paw at a time
    lifts just above the keys and slaps one, the body giving a little on each slap; left and right in turn.
    In the app every real keystroke is one slap (c.kb_tap = (n, age, x)); the review sheets type at `rate`."""
    tap = getattr(c, "kb_tap", None) if c is not None else None
    if tap is not None:
        n, age, kx = tap
        u = age / TAP
        side = -1 if kx < 0 else 1
        ky = KEY_SPOTS[n % len(KEY_SPOTS)][1]
    else:
        n = int(t * rate)
        u = (t * rate) % 1.0
        kx, ky = KEY_SPOTS[n % len(KEY_SPOTS)]
        side = -1 if kx < 0 else 1
    if u >= 1.0:
        return a_kb_rest(t, c, typing=True)
    tgt, sq = _tap(u, side, kx, ky)
    on = u < 0.8
    return [("front", {"kb": True, "paw_l": tgt if side < 0 else None, "paw_r": tgt if side > 0 else None,
                       "squash": sq, "lean": side * 4 * (1 if on else 0), "look": (side * 0.5, 1.0),
                       "tilt": side * 4 * (1 if on else 0), "tail": sway(t, 3.0, 0.4), "breathe": sway(t, 3.0),
                       "_props": ("desk", MOUSE_X, kx if 0.5 < u < 0.85 else None)})]


MOUSE_X = -100.0                                # where the mouse lies beside the keyboard (model units)


def a_kb_rest(t, c=None, typing=False):
    """On duty, nothing to do: both paws on the keyboard's edge, watching the screen, breathing, the tail
    swaying; now and then a slow blink."""
    return [("front", {"kb": True, "look": (0.1, 0.9 if typing else 0.6), "tail": sway(t, 4.0, 0.5),
                       "breathe": sway(t, 3.4), "eyes": blink(t, 4.6), "tilt": sway(t, 9.0, 2.5),
                       "_props": ("desk", MOUSE_X, None)})]


def a_kb_doze(t, c=None):
    """On duty but nobody's been typing for a while: loafed behind the keyboard, dozing."""
    q = a_loaf(t, c)[0][1]
    q = dict(q, eyes=0.0 if (t % 9.0) < 7.5 else 0.45, _props=("desk", MOUSE_X, None))
    return [("loaf", q)]


def a_mouse(t, c=None, T=3.0):
    """Minding the mouse: the right paw stays on the keyboard, the left reaches out to the mouse and pushes it
    about, the body leaning after it, eyes on the screen. In the app the reach and the mouse follow the real
    pointer (c.kb_reach 0..1, c.kb_mx offset, c.kb_click age)."""
    if c is not None and getattr(c, "kb_reach", None) is not None:
        e = ease(c.kb_reach)
        mx = MOUSE_X + getattr(c, "kb_mx", 0.0) * e
        click = getattr(c, "kb_click", 9.0)
    else:
        u = (t % T) / T
        e = ease(u / 0.25) if u < 0.25 else (1.0 if u < 0.75 else 1.0 - ease((u - 0.75) / 0.25))
        mx = MOUSE_X + math.sin(2 * PI * t * 1.4) * 8 * (1 if 0.3 < u < 0.7 else 0)
        click = (t % 1.1) if 0.3 < u < 0.7 else 9.0
    press = 1.0 - min(1.0, click / 0.18) if click < 0.18 else 0.0
    tgt = (-15 + (mx + 15) * e, -17 + 9 * e + 3 * press)
    return [("front", {"kb": True, "paw_l": tgt, "lean": -18 * e, "turn": -0.4 * e, "look": (-1.0 * e, 0.7 * e),
                       "tilt": -10 * e, "squash": 0.2 * press, "tail": sway(t, 3.0, 0.5),
                       "_props": ("desk", mx, None)})]


def a_headpush(t, c=None):
    """The shift change, one cat's half (each cat is its own window in the app): arched, head down, forehead
    pressed to the other cat's, shoving back and forth."""
    q = a_standoff(t, c)[0][1]
    q = {k: v for k, v in q.items() if k not in ("bodyx", "_scale", "_other")}
    q["sh_dx"] = q.get("sh_dx", 0.0) * 1.0
    return [("side", q)]


# ------------------------------------------------------------------------------------------------ side family
def a_stand(t, c=None):
    return [("side", {"tail": sway(t, 3.0, 0.5), "tail_up": 0.85 + sway(t, 6.0, 0.08), "bob": sway(t, 3.2, 0.8),
                      "eyes": blink(t, 4.1), "head_dy": sway(t, 5.0, 1.5)})]


def a_walk(t, c=None, T=0.9):
    """The old model's walk, redrawn: paws planted (the gait advances with the distance moved), four-beat
    (near hind, near front, far hind, far front), the body bobbing twice a cycle and rolling a little, the head
    bobbing a beat later, the tail swaying."""
    ph = phase_of(c, t, 1.0 / T) % 1.0
    w = 2 * PI * ph
    bob = 1.6 * math.cos(2 * w)
    ws = getattr(c, "walk_scale", 1.0) if c is not None else 1.0
    return [("side", {"legs": R.walk_legs(ph, WALK_STRIDE * ws, 12 * min(ws, 1.3)), "bob": bob,
                      "rot": 1.1 * math.sin(w), "head_dy": 1.8 * math.cos(2 * w + 0.9), "tilt": 1.8 * math.sin(w + 0.5),
                      "tail": sway(t, T * 2, 0.5), "tail_up": 0.85, "eyes": blink(t, 3.3)})]


def a_run(t, c=None, T=0.5):
    """A gallop (gait advanced by distance, RUN_DIST per cycle): gathered (legs bunched under, back rounded) ->
    extended (legs flung out, body long and off the ground), head bobbing, ears back, the tail waving half a beat
    behind."""
    ph = phase_of(c, t, 1.0 / T) % 1.0
    s = math.sin(2 * PI * ph)                 # +1 extended, -1 gathered
    ext = 0.5 + 0.5 * s
    gat = 1.0 - ext
    air = max(0.0, s)
    legs = {"fn": (40 * ext - 22 * gat, -14 * ext - 4 * air), "ff": (32 * ext - 26 * gat, -10 * ext - 4 * air),
            "hn": (-42 * ext + 30 * gat, -12 * ext), "hf": (-36 * ext + 26 * gat, -8 * ext)}
    return [("side", {"legs": legs, "alt": 12 * air, "sh_dx": 8 * ext - 12 * gat, "hip_dx": -8 * ext + 12 * gat,
                      "sh_dy": 13 * gat, "hip_dy": 11 * gat, "arch": 0.32 * gat, "head_dy": 6 - 4 * s, "head_dx": 4,
                      "rot": -3 * math.cos(2 * PI * ph), "tilt": 3 * math.cos(2 * PI * ph),
                      "tail_up": 0.15 + 0.2 * math.sin(2 * PI * ph - 1.6), "tail": 0.5 * math.sin(2 * PI * ph - 1.6),
                      "ears": 0.45, "look": (1.0, 0.0)})]


def a_jump(t, c=None, T=1.3):
    """A leap that follows its path (the old model's three beats): going up, nose up, front paws reaching ahead,
    hind legs pushed straight out behind; over the top, stretched long; coming down, nose down, front paws
    reaching for the ground, hind legs tucked; the tail streams behind. In the app the pose comes from the real
    flight (jump_info); the review sheets simulate crouch -> flight -> landing around it."""
    k, ang, lift = jump_info(c, t, T)
    if k < 0:                                        # (review only) the crouch before the leap
        return a_crouch(t, None, pounce=1.0 + k)
    if k > 1:                                        # (review only) the landing
        return a_land((k - 1.0) * 0.22 * T, None)
    ang = max(-50.0, min(55.0, ang))
    up = ang / 55.0 if ang > 0 else ang / 50.0
    a, d = max(0.0, up), max(0.0, -up)
    stretch = 1.0 - abs(up)
    legs = {"fn": (44 + 10 * a - 22 * d, 16 - 12 * a + 38 * d, "j"), "ff": (36 + 8 * a - 20 * d, 22 - 12 * a + 34 * d, "j"),
            "hn": (-56 - 14 * a + 50 * d, 40 + 10 * a - 14 * d, "j"), "hf": (-50 - 14 * a + 46 * d, 42 + 10 * a - 14 * d, "j")}
    return [("side", {"rot": ang * 0.72, "legs": legs, "sh_dx": 8 + 4 * stretch, "hip_dx": -8 - 4 * stretch,
                      "head_dy": -4 * a + 4 * d, "tilt": -6 * a + 8 * d, "tail_up": 0.05 + 0.35 * d - 0.15 * a,
                      "tail": -0.4, "ears": 0.35 + 0.25 * abs(up), "look": (1.0, 0.5 * d - 0.3 * a),
                      "_lift": lift})]


def a_crouch(t, c=None, pounce=None):
    """Low to the ground, eyes locked on. Stalking (state stalk / hunt) it creeps along with the gait; otherwise
    the butt wiggles and the tail tip twitches (pounce 0..1: the wiggle before a leap, sinking lower)."""
    st = getattr(c, "state", "") if c is not None else ""
    base = {"sh_dy": 28, "hip_dy": 18, "head_dy": 34, "head_dx": 12, "tail_up": -0.3, "ears": 0.2, "look": (1.0, 0.2)}
    if st in ("stalk", "hunt"):
        ph = phase_of(c, t, 1.2) % 1.0
        legs = R.walk_legs(ph, 18, 6)
        return [("side", dict(base, legs=legs, bob=0.8 * math.cos(4 * PI * ph), tail=0.4 * math.sin(2 * PI * t / 0.6)))]
    w = math.sin(2 * PI * t / 0.35)
    e = 1.0 if pounce is None else ease(pounce)
    return [("side", dict(base, sh_dy=28 * e, hip_dy=(18 - 5 * abs(w)) * e, hip_dx=9 * w * e, head_dy=34 * e,
                          head_dx=12 * e, legs={"fn": (6, 0), "ff": (2, 0), "hn": (-4, 0), "hf": (0, 0)},
                          tail=0.8 * math.sin(2 * PI * t / 0.5), tail_up=0.6 - 0.9 * e))]


def a_land(t, c=None, T=0.8):
    """Just landed (held 0.6-0.9 s in the app): the impact squash once at the start, then a low crouch with wide
    eyes, as the old model's land pose."""
    u = local_t(c, t)
    sq = math.sin(PI * min(1.0, u / 0.22)) if u < 0.22 else 0.0
    settle = 1.0 if u >= 0.22 else min(1.0, u / 0.11)
    return [("side", {"sh_dy": 26 * settle + 8 * sq, "hip_dy": 22 * settle + 7 * sq, "head_dy": 18 * settle + 6 * sq,
                      "legs": {"fn": (16 + 8 * sq, 0), "ff": (9 + 4 * sq, 0), "hn": (-14 - 8 * sq, 0), "hf": (-8, 0)},
                      "tail_up": 0.3 - 0.3 * sq, "eyes": 1.0, "ears": 0.4, "look": (1.0, 0.1)})]


def a_stretch(t, c=None, T=3.0):
    """The big stretch: front paws slide far forward, chest down, rump up, a yawn; then back."""
    u = (local_t(c, t) % T) / T
    e = ease(u / 0.35) if u < 0.35 else (1.0 if u < 0.7 else 1.0 - ease((u - 0.7) / 0.3))
    return [("side", {"sh_dy": 30 * e, "hip_dy": -6 * e, "sh_dx": 10 * e,
                      "legs": {"fn": (4 + 42 * e, 0), "ff": (2 + 36 * e, 0), "hn": (-2 - 6 * e, 0), "hf": (0, 0)},
                      "head_dy": 22 * e, "head_dx": 14 * e, "eyes": 1.0 - e, "mouth": "yawn" if e > 0.6 else "",
                      "tail_up": 0.6 + 0.4 * e, "tail": sway(t, 2.0, 0.3)})]


def a_arch(t, c=None):
    """Frightened (the Halloween cat): on tiptoe, back arched high, fur and tail bristling like a bottle brush,
    ears flat, eyes wide with shrunk pupils, hissing; crab-hopping sideways."""
    ph = (t / 0.7) % 1.0
    hop = abs(math.sin(PI * ph))
    return [("side", {"arch": 1.15, "puff": 3.4, "alt": 5 * hop, "bodyx": -4 * math.cos(2 * PI * ph), "ears": 1.0,
                      "mood": "", "eyes": 1.15, "pupil": 0.5, "mouth": "hiss" if (t % 1.4) < 0.9 else "open",
                      "head_drop": 22, "tail_up": 1.0, "tail_curl": 0.7, "tail": 0.15 * math.sin(2 * PI * t / 0.35),
                      "look": (0.6, 0.1), "legs": {"fn": (6, -2 * hop), "ff": (2, -1 * hop), "hn": (-6, -2 * hop),
                                                   "hf": (-2, -1 * hop)}})]


def a_eat(t, c=None):
    chew = math.sin(2 * PI * t / 0.45)
    return [("side", {"sh_dy": 16, "head_dy": 58 + 4 * chew, "head_dx": 14, "tilt": 22 + 3 * chew, "eyes": 0.0,
                      "ears": 0.15 * max(0.0, chew), "bob": 0.6 * chew,
                      "tail_up": 0.1, "tail": sway(t, 3.0, 0.4), "legs": {"fn": (4, 0), "ff": (0, 0)},
                      "_props": "bowl"})]


def a_standoff(t, c=None):
    """The shift change: two cats forehead to forehead, backs arched, glaring and shoving: one pushes, the other
    gives a little, then back (the other cat drawn mirrored)."""
    push = math.sin(2 * PI * t / 0.9) * 3.0
    q = {"arch": 1.0, "puff": 3.0, "head_drop": 30, "bob": -4, "ears": 0.9, "mood": "angry", "tail_up": 1.0,
         "tail_curl": 0.4, "look": (1.0, 0.3), "tilt": 26, "head_dx": -2, "tail": sway(t, 0.7, 0.3),
         "legs": {"fn": (10, 0), "ff": (4, 0), "hn": (-10, 0), "hf": (-4, 0)}}
    return [("side", dict(q, bodyx=-90 + push, sh_dx=push * 0.6, _scale=0.8)),
            ("side_l", dict(q, bodyx=-90 - push, sh_dx=-push * 0.6, _scale=0.8, _other=True))]


# ------------------------------------------------------------------------------------------------ lying, held
def a_loaf(t, c=None):
    flick = math.sin(2 * PI * t / 0.5) * (1.0 if (t % 5.0) < 1.0 else 0.0)        # now and then the tail tip
    return [("loaf", {"breathe": sway(t, 3.4), "eyes": 0.45 if (t % 6.0) < 4.5 else blink(t, 6.0),
                      "tail": sway(t, 5.0, 0.6) + 0.5 * flick})]


def a_sleep(t, c=None):
    return [("sleep", {"breathe": sway(t, 3.8), "eyes": 0.0, "tail": sway(t, 7.0, 0.4)})]


def a_belly(t, c=None):
    """Rolled over, belly up: front paws flopped at the wrist, hind legs up, a slow wriggle, the head rolling,
    happy squint (now and then a look)."""
    w = sway(t, 2.4, 1.0)
    return [("belly", {"wiggle": w, "kick": 0.25 * sway(t, 1.2, 1.0), "tail": sway(t, 1.8, 1.0),
                       "mood": "happy" if (t % 3.0) < 2 else "", "breathe": sway(t, 3.0)})]


def a_kick(t, c=None):
    """On its back holding the hand with the front paws and bunny-kicking it with the hind legs (the old kick)."""
    k = math.sin(2 * PI * t / 0.35)
    return [("belly", {"kick": k, "hug": 1.0, "wiggle": 0.3 * k, "mood": "angry", "ears": 0.6, "mouth": "open",
                       "tail": math.sin(2 * PI * t / 0.25)})]


def a_dangle(t, c=None):
    """Held by the scruff / falling: dragged, it swings with the drag (the cat's swing spring, as in the old
    model); legs and tail dangle and sway a little against the swing."""
    if c is not None and getattr(c, "state", "") == "dragged":
        sw = getattr(c, "swing", 0.0) * getattr(c, "facing", 1) / 7.0
    else:
        sw = sway(t, 1.6, 1.0) if c is None else 0.0
    return [("hang", {"swing": sw, "tilt": -4 * sw, "ears": 0.3, "eyes": 1.0, "look": (0.0, 0.3), "tuck": True,
                      "tail": -0.8 * sw + sway(t, 1.6, 0.3, 0.2), "pedal": 0.15 * math.sin(2 * PI * t / 1.0)})]


def a_cradle(t, c=None):
    """Held in arms (the old cradle: the loaf, held): curled up, paws tucked, head up looking around; eyes
    squeezed happy when content (mood > 55)."""
    content = True
    stats = getattr(c, "stats", None) if c is not None else None
    if stats is None and c is not None and getattr(c, "src", None) is not None:
        stats = c.src.stats
    if stats:
        content = stats.get("mood", 60) > 55
    happy = content and math.sin(t * 0.4) > 0.2
    return [("loaf", {"breathe": sway(t, 3.0), "eyes": 1.0, "mood": "happy" if happy else "",
                      "tilt": -6 + 5 * math.sin(t * 0.7), "turn": 0.2 + 0.25 * math.sin(t * 0.5),
                      "look": (0.6 * math.sin(t * 0.5), -0.2), "tail": sway(t, 3.0, 0.4)})]


def a_wriggle(t, c=None):
    return [("hang", {"pedal": math.sin(2 * PI * t / 0.3), "swing": sway(t, 0.6, 1.4), "mood": "angry",
                      "ears": 0.8, "mouth": "open" if (t % 1.2) < 0.4 else "", "tail": sway(t, 0.4, 1.0)})]


ACTIONS = {
    # front (sitting)
    "sit": (7.0, a_sit), "happy": (1.8, a_happy), "beg": (2.8, a_beg), "groom": (2.4, a_groom),
    "yawn": (2.4, a_yawn), "swat": (1.1, a_swat), "greet": (2.0, a_greet), "nuzzle": (1.6, a_nuzzle),
    "groom_other": (1.2, a_groom_other), "pant": (0.64, a_pant), "grumpy": (2.4, a_grumpy),
    "annoyed": (0.9, a_annoyed), "lick": (1.0, a_lick), "type": (1.0, a_type), "mouse": (3.0, a_mouse),
    # side
    "stand": (6.0, a_stand), "walk": (0.9, a_walk), "run": (0.5, a_run), "jump": (1.3, a_jump),
    "crouch": (1.4, a_crouch), "land": (0.8, a_land), "stretch": (3.0, a_stretch), "arch": (1.4, a_arch),
    "eat": (1.8, a_eat), "standoff": (1.8, a_standoff),
    # lying / held
    "loaf": (6.0, a_loaf), "sleep": (7.6, a_sleep), "belly": (4.8, a_belly), "kick": (0.7, a_kick),
    "dangle": (3.2, a_dangle), "cradle": (6.0, a_cradle), "wriggle": (1.2, a_wriggle),
    # the keyboard station
    "kb_rest": (6.0, a_kb_rest), "kb_doze": (9.0, a_kb_doze), "headpush": (1.8, a_headpush),
}

# the old model's pose names -> the new model's actions (the house / desktop state machine keeps its names)
OLD_TO_NEW = {"stand": "stand", "walk": "walk", "run": "run", "jump": "jump", "sit": "sit", "loaf": "loaf",
              "stretch": "stretch", "belly": "belly", "arch": "arch", "groom": "groom", "greet": "greet",
              "swat": "swat", "happy": "happy", "nuzzle": "nuzzle", "groom_other": "groom_other", "beg": "beg",
              "yawn": "yawn", "sleep": "sleep", "eat": "eat", "crouch": "crouch", "land": "land",
              "dangle": "dangle", "annoyed": "annoyed", "pant": "pant", "cradle": "cradle", "wriggle": "wriggle",
              "kick": "kick", "grumpy": "grumpy", "lick": "lick",
              "type": "type", "mouse": "mouse", "kb_rest": "kb_rest", "kb_doze": "kb_doze", "headpush": "headpush"}
# poses only the new model has -> what the old model draws meanwhile (its pose data stays valid)
NEW_ONLY_FALLBACK = {"type": "sit", "mouse": "sit", "kb_rest": "sit", "kb_doze": "loaf", "headpush": "stand"}


def draw_bowl(p, x):
    from PySide6.QtCore import QRectF
    from PySide6.QtGui import QColor, QPainterPath, QPen
    b = QPainterPath()
    b.moveTo(x - 20, -14)
    b.cubicTo(x - 18, 2, x + 18, 2, x + 20, -14)
    b.closeSubpath()
    p.setPen(QPen(QColor("#8a6f5a"), 1.1))
    p.setBrush(QColor("#e98f6b"))
    p.drawPath(b)
    p.setBrush(QColor("#a8724a"))
    p.drawEllipse(QRectF(x - 17, -17, 34, 6))


# how long the change into each action takes (seconds), as the old model's BLEND_DUR; others 0.22
BLEND_DUR = {"stretch": 0.55, "belly": 0.55, "sleep": 0.45, "loaf": 0.4, "run": 0.14, "walk": 0.16, "jump": 0.1,
             "annoyed": 0.12, "arch": 0.08, "dangle": 0.12, "land": 0.06, "wriggle": 0.1, "kick": 0.12}
SIT_POSES = ("sit", "happy", "greet", "beg", "groom", "yawn", "swat", "nuzzle", "groom_other", "pant", "grumpy",
             "lick", "type", "mouse")
RUN_POSES = ("run", "annoyed", "jump")


def steps(name, t, c=None):
    T, fn = ACTIONS[name]
    return fn(t, c)


def live_overlay(st, live):
    """The app's live touches on top of an action, as the old model's update_anim: live = {"blink": bool,
    "look": (x, y) towards the cursor or None, "ear": 0..1 twitch, "talk": bool (mouth flaps while a bubble
    opens), "tail": (dx, dy) the tail's lag spring}. Only the first (this cat's) step is touched."""
    if not st or not live:
        return st
    view, q = st[0]
    q = dict(q)
    eyes_open = q.get("eyes", 1.0) > 0.15 and q.get("mood", "") != "happy"
    if live.get("blink") and eyes_open:
        q["eyes"] = 0.0
    lk = live.get("look")
    if lk is not None and eyes_open:
        q["look"] = lk
        if view == "front":
            q["tilt"] = q.get("tilt", 0.0) + max(-7.0, min(7.0, lk[1] * 7.0))
    if live.get("ear"):
        q["ears"] = min(1.0, q.get("ears", 0.0) + 0.35 * live["ear"])
    if live.get("talk") and not q.get("mouth") and q.get("eyes", 1.0) > 0.15:
        q["mouth"] = "open"
    tl = live.get("tail")
    if tl:
        q["tail"] = q.get("tail", 0.0) + tl[0] * 0.06
        q["tail_up"] = q.get("tail_up", 0.0) + tl[1] * 0.05
    return [(view, q)] + list(st[1:])


def _lerp_v(a, b, k):
    if isinstance(b, bool) or isinstance(a, bool):
        return b if k > 0.5 else a
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return a + (b - a) * k
    if isinstance(a, tuple) and isinstance(b, tuple) and len(a) == len(b):
        return tuple(_lerp_v(x, y, k) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return {key: _lerp_v(a.get(key, v), v, k) for key, v in b.items()}
    return b if k > 0.5 else a


_REST = {"paw_l": (-13.0, -2.0), "paw_r": (13.0, -2.0)}
_HEAD_AT = {"front": (0.0, -128.0), "side": (63.0, -116.0)}      # where each view's head sits (rest pose)
_DEFAULTS = {"front": R.FRONT, "side": R.SIDE, "side_l": R.SIDE, "loaf": R.LOAF, "sleep": getattr(R, "SLEEP", {}),
             "belly": R.BELLY, "hang": R.HANG}


def blend_steps(a, b, k):
    """Change from one action to the next (k 0..1, eased by the caller): the same view blends every number
    (a resting front paw counts as its rest point, so it lifts / settles smoothly); a change of view (sitting
    up -> walking off) cross-fades the two drawings, the outgoing one turning towards the new one."""
    if k >= 1 or not a:
        return b
    if k <= 0:
        return a
    va, vb = a[0][0], b[0][0]
    if va == vb:
        dflt = _DEFAULTS.get(vb, {})
        qa, qb = a[0][1], b[0][1]
        out = {}
        for key in set(qa) | set(qb):
            x, y = qa.get(key, dflt.get(key)), qb.get(key, dflt.get(key))
            if key in _REST:
                x = _REST[key] if x is None else x
                y2 = _REST[key] if y is None else y
                v = _lerp_v(x, y2, k)
                out[key] = None if (y is None and k > 0.95) else v
            elif x is None:
                out[key] = y
            elif y is None:
                out[key] = x if k < 0.5 else None
            else:
                out[key] = _lerp_v(x, y, k)
        return [(vb, out)] + list(b[1:])
    qa = dict(a[0][1], _alpha=1.0 - k)
    if va == "front":
        qa["turn"] = qa.get("turn", 0.0) + 0.7 * k
    qb = dict(b[0][1], _alpha=k)
    if va in _HEAD_AT and vb in _HEAD_AT:            # slide the two drawings so their heads meet mid-fade
        (ax, ay), (bx, by) = _HEAD_AT[va], _HEAD_AT[vb]
        dx, dy = bx - ax, by - ay
        qa["_shift"] = (dx * k, dy * k)
        qb["_shift"] = (-dx * (1.0 - k), -dy * (1.0 - k))
    return [(va, qa), (vb, qb)] + list(b[1:])


def render(p, C, kind, name, t, other=None, c=None, st=None, facing=1.0, classic=False):
    """classic=True: the mixed model -- this model's body, legs and poses with the classic outline and head."""
    old = R.STYLE["classic"]
    R.STYLE["classic"] = classic
    R.STYLE["stripe"] = C.get("stripe")
    try:
        return _render(p, C, kind, name, t, other, c, st, facing)
    finally:
        R.STYLE["classic"] = old


def _render(p, C, kind, name, t, other=None, c=None, st=None, facing=1.0):
    """Draw action `name` at time t (seconds), or the given steps st (blended / with live touches). C: this
    cat's colours; other: (C, kind) of the second cat for two-cat actions (the standoff); c: the cat (gait,
    flight, swing, ...) or None for the review sheets. facing: -1 .. 1, the cat's continuous body projection
    while it turns around (the old model's face_draw): the drawing narrows (never below 0.44) and flips."""
    if st is None:
        st = steps(name, t, c)
    if facing != 1.0:
        f = max(-1.0, min(1.0, facing))
        w = max(0.0, min(1.0, (f + 0.25) / 0.5))          # around the middle the two orientations cross-fade
        sx, sy = max(0.44, abs(f)), 1.0 - 0.035 * (1.0 - abs(f))
        for sgn, a in ((1, w), (-1, 1.0 - w)):
            if a <= 0.001:
                continue

            def one(pp, sgn=sgn):
                pp.save()
                pp.scale(sgn * sx, sy)
                st2 = st if sgn > 0 else [(v, dict(q, flip=True) if v in ("front", "loaf", "sleep") else q)
                                          for v, q in st]
                _render(pp, C, kind, name, t, other, c, st2, 1.0)
                pp.restore()
            if a >= 0.999:
                one(p)
            else:
                _faded(p, a, one)
        return
    for view, q in st:
        q = dict(q)
        props = q.pop("_props", None)
        sc = q.pop("_scale", 1.0)
        is_other = q.pop("_other", False)
        lift = q.pop("_lift", 0.0)
        alpha = q.pop("_alpha", 1.0)
        CC, kk = (other if (is_other and other) else (C, kind))
        if alpha < 0.999:                            # faded: draw the whole cat on a layer, then fade the layer
            _faded(p, alpha, lambda pp: _draw_step(pp, CC, kk, view, q, props, sc, lift))
        else:
            _draw_step(p, CC, kk, view, q, props, sc, lift)


def _faded(p, alpha, fn, box=(-200.0, -300.0, 400.0, 340.0)):
    from PySide6.QtCore import QPointF, QRectF
    from PySide6.QtGui import QImage, QPainter, QTransform
    tr = p.transform()
    r = tr.mapRect(QRectF(*box)).toAlignedRect()
    if r.width() <= 0 or r.height() <= 0:
        return
    img = QImage(r.width(), r.height(), QImage.Format_ARGB32_Premultiplied)
    img.fill(0)
    q = QPainter(img)
    q.setRenderHint(QPainter.Antialiasing)
    q.setTransform(tr * QTransform.fromTranslate(-r.x(), -r.y()))
    fn(q)
    q.end()
    p.save()
    p.resetTransform()
    p.setOpacity(p.opacity() * alpha)
    p.drawImage(QPointF(r.x(), r.y()), img)
    p.restore()


KB_X = 12.0                                     # the keyboard's centre at the station


DESK_LIFT = 33.0                  # units the whole desk scene is raised (keyboard bottom on the ground line)


def _desk(p, mx, key_x):
    keys = ()
    if key_x is not None:                        # the key under the slapping paw goes down
        kw = (150 - 12) / 14.5
        keys = ((1, max(0, min(13, int((key_x - KB_X + 69) / kw)))),)
    R.draw_keyboard(p, KB_X, -14, 150, keys)
    R.draw_mouse(p, mx, -14, 0.9)


def _draw_step(p, CC, kk, view, q, props, sc, lift):
    p.save()
    shift = q.pop("_shift", None)
    if shift:
        p.translate(*shift)
    if lift:
        p.translate(0, -lift)
    if (isinstance(props, tuple) and props[0] in ("desk", "mouse")) or props == "keyboard":
        # the keyboard (top edge 14 above the ground, 45 deep) stands on the ground, not over the taskbar:
        # cat, keyboard and mouse go up together
        p.translate(0, -DESK_LIFT)
    if view in ("side", "side_l"):
        p.scale(sc, sc)
    if isinstance(props, tuple) and props[0] == "desk":
        _, mx, key_x = props
        if view == "front":
            R.draw_front(p, CC, kk, q, "back")
            _desk(p, mx, key_x)
            R.draw_front(p, CC, kk, q, "legs")
        else:                                          # dozing behind it
            p.save()
            p.translate(0, -6)
            if view == "loaf":
                R.draw_loaf(p, CC, kk, q)
            p.restore()
            _desk(p, mx, key_x)
    elif props == "keyboard":
        R.draw_front(p, CC, kk, q, "back")
        R.draw_keyboard(p, 4, -14, 150)
        R.draw_front(p, CC, kk, q, "legs")
    elif isinstance(props, tuple) and props[0] == "mouse":
        R.draw_front(p, CC, kk, q, "back")
        R.draw_keyboard(p, 26, -14, 150)
        R.draw_mouse(p, props[1], -14, 0.9)
        R.draw_front(p, CC, kk, q, "legs")
    elif view == "front":
        R.draw_front(p, CC, kk, q)
    elif view == "side":
        R.draw_side(p, CC, kk, q)
        if props == "bowl":
            draw_bowl(p, 88)
    elif view == "side_l":
        R.draw_side(p, CC, kk, q, facing=-1)
    elif view == "loaf":
        R.draw_loaf(p, CC, kk, q)
    elif view == "sleep":
        p.scale(1.12, 1.12)                          # curled up it keeps the loaf's volume
        R.draw_sleep(p, CC, kk, q)
    elif view == "belly":
        R.draw_belly(p, CC, kk, q)
    elif view == "hang":
        p.translate(0, -182)                         # the hand (the app's drag point: 82 cat units up)
        R.draw_hang(p, CC, kk, q)
    p.restore()
