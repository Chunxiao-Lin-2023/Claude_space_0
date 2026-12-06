"""MeowCoo v3 action library: per action, a pose (rig.POSE dict) for time t, plus how to render it.

The same actions, names and cycle times as the 2D model (real_poses.py), so the app's state machine drives both the
same way: walk / run / stalk paws stay planted (the paw slides back at exactly the body's speed while on the
ground; the app advances the gait by distance), a jump follows the flight, one-shot moves start at 0.

ACTIONS[name] = (T seconds per cycle, frames, fn(rig, t), view)
view: "side" (cat side-on, facing right), "q34" (turned three-quarters towards the viewer), "front" (sitting,
nearly facing the viewer, still turned a little to the right so a mirrored frame faces left).
Frames are sampled at t = T * i / frames; the app picks frame int(phase * frames).

Signature moves (from the photos / video of the real cats), used by the app as variants:
  maomao: "drape" (loafed on an edge, front paws hanging over it), "chinrub" (chin up, rubbing her cheek on it)
  gugu:   "sprawl" (lying long on his side, legs stretched out), "fishkick" (on his back kicking the blue fish)
"""
import math

from mathutils import Vector

PI = math.pi
TB = 10           # tail bones
VIEW_YAW = {"side": 0.0, "q34": -50.0, "front": -62.0}


def ease(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def tri(x):
    x = x % 1.0
    return 1.0 - abs(2 * x - 1.0)


def sway(t, period, amp=1.0, phase=0.0):
    return amp * math.sin(2 * PI * t / period + phase)


def blink(t, period=3.7):
    return 0.0 if (t % period) > period - 0.13 else 1.0


def tail_curve(base=-20.0, curl=6.0, lift=0.0, wave=0.0, ph=0.0, yaw=0.0, yaw_each=0.0):
    """Per-bone (pitch, yaw) for the tail: base = first bone's bend (deg, + = up), curl = extra bend per bone,
    wave = a travelling side-to-side wave (deg), yaw = the first bone turned sideways (+ = to its left, away
    from the viewer), yaw_each = a sideways bend per bone (wrapping round the body)."""
    out = []
    for i in range(TB):
        u = i / (TB - 1)
        p = (base + lift) if i == 0 else curl * (0.6 + 0.8 * u)
        y = (yaw if i == 0 else yaw_each) + wave * math.sin(ph - 2.2 * u)
        out.append((p, y))
    return out


def U(dx, dz=0.0, dy=0.0, lift=0.0):
    """A paw on the floor below its shoulder / hip as the body is posed (+dx forward)."""
    return (("under", dx, dz, dy), lift, None)


def rest(r):
    j = r.j
    return {k: Vector(v) for k, v in (("fl", j["fpaw_l"]), ("fr", j["fpaw_r"]), ("hl", j["hpaw_l"]),
                                      ("hr", j["hpaw_r"]))}


def reach(r, key, p, lift=1.0, bone="chest"):
    """A front paw off the ground with its wrist at p, given in the rest pose and carried by `bone` as posed
    (so "in front of the chest" stays in front of the chest however the body is turned)."""
    return (r.j["fpaw_" + key[1]], lift, (bone, Vector(p)) if bone else Vector(p))


def gait(r, ph, stride, lift, order=(("hl", 0.0), ("fl", 0.25), ("hr", 0.5), ("fr", 0.75)), stance=0.6, dz=None):
    """The 2D walk_legs in 3D: paws slide back at body speed on the ground, swing forward in an eased arc."""
    rp = rest(r)
    legs = {}
    for k, off in order:
        t = (ph + off) % 1.0
        if t < stance:
            u = t / stance
            x, z, l = stride * (0.5 - u), 0.0, 0.0
        else:
            u = (t - stance) / (1 - stance)
            x, z, l = stride * (-0.5 + ease(u)), lift * math.sin(u * PI), math.sin(u * PI)
        p = rp[k] + Vector((x, 0, z))
        if dz:
            p.z += dz
        legs[k] = (p, l, None)
    return legs


# ----------------------------------------------------------------------------------------------------- locomotion
WALK_STRIDE = 13.0
WALK_STANCE = 0.6
WALK_DIST = WALK_STRIDE / WALK_STANCE        # cm the body moves per walk cycle
RUN_DIST = 52.0
ANNOY_STRIDE = 17.0
ANNOY_DIST = ANNOY_STRIDE / WALK_STANCE
STALK_STRIDE = 7.0
STALK_DIST = STALK_STRIDE / WALK_STANCE
POSE_DIST = {"walk": WALK_DIST, "run": RUN_DIST, "annoyed": ANNOY_DIST, "crouch": STALK_DIST, "jump": RUN_DIST,
             "sniff": WALK_DIST * 0.8}


def a_stand(r, t):
    return dict(tail=tail_curve(-35, 9, wave=6 * math.sin(2 * PI * t / 6.0)), head=sway(t, 3.0, 3),
                head_yaw=sway(t, 6.0, 8), z=0.25 * math.sin(2 * PI * t / 3.0), eyes=blink(t, 3.0))


def a_walk(r, t, T=0.9):
    ph = (t / T) % 1.0
    w = 2 * PI * ph
    return dict(legs=gait(r, ph, WALK_STRIDE, 3.2), z=0.6 * math.cos(2 * w), roll=1.5 * math.sin(w),
                spine_yaw=2.5 * math.sin(w), head=-6 + 2.0 * math.cos(2 * w + 0.9), neck=-6,
                tail=tail_curve(-40, 7, wave=10, ph=w), eyes=1.0)


def a_sniff(r, t, T=1.08):
    """Gugu's walk in the video: head low, nose to the floor, tail low with the tip up."""
    ph = (t / T) % 1.0
    w = 2 * PI * ph
    return dict(legs=gait(r, ph, WALK_STRIDE * 0.8, 2.6), z=0.4 * math.cos(2 * w) - 1.0, roll=1.2 * math.sin(w),
                neck=-28, head=-14 + 3 * math.sin(4 * w), spine=-3, chest=-6,
                tail=tail_curve(-55, 9, wave=8, ph=w), eyes=1.0)


def a_run(r, t, T=0.5):
    """Gallop: gathered (legs bunched under, back rounded) -> extended (legs flung out, body long, off the
    ground); ears back, the tail waving half a beat behind."""
    ph = (t / T) % 1.0
    s = math.sin(2 * PI * ph)
    ext, gat = 0.5 + 0.5 * s, 0.5 - 0.5 * s
    air = max(0.0, s)
    rp = rest(r)
    legs = {}
    for k, dx_e, dx_g, lag in (("fl", 11, -6, 0.0), ("fr", 8, -8, 0.08), ("hl", -12, 9, 0.0), ("hr", -9, 8, 0.08)):
        ss = math.sin(2 * PI * (ph - lag))
        e, g = 0.5 + 0.5 * ss, 0.5 - 0.5 * ss
        legs[k] = (rp[k] + Vector((dx_e * e + dx_g * g, 0, 4 * e + 3 * max(0, ss))), e, None)
    return dict(legs=legs, z=4 * air, pitch=-3 * math.cos(2 * PI * ph), spine=-8 * gat + 4 * ext,
                hips=8 * gat - 4 * ext, chest=-4 * gat, neck=-8, head=4 * s, ears=0.45,
                tail=tail_curve(-15 + 10 * math.sin(2 * PI * ph - 1.6), 2, wave=6, ph=2 * PI * ph))


def a_crouch(r, t, T=1.4):
    """Low to the ground, eyes locked on, the butt wiggling and the tail tip twitching (also the stalk: the app
    plays the stalk frames by distance)."""
    w = math.sin(2 * PI * t / 0.35)
    rp = rest(r)
    legs = {k: (rp[k] + Vector((2 if k[0] == "f" else -2, 0, 0)), 0.0, None) for k in rp}
    return dict(legs=legs, z=-6, pitch=-4, hips=-6 + 2 * abs(w), spine_yaw=3 * w, neck=-12, head=10, ears=0.2,
                tail=tail_curve(-60, 4, wave=12, ph=2 * PI * t / 0.5), eyes=1.0)


def a_stalk(r, t, T=1.2):
    """The creep: low, the gait advancing by distance (short steps), head level and still."""
    ph = (t / T) % 1.0
    return dict(legs=gait(r, ph, STALK_STRIDE, 2.0, dz=0.0), z=-6, pitch=-4, hips=-4, neck=-12, head=10,
                ears=0.2, tail=tail_curve(-60, 4, wave=5, ph=2 * PI * ph), eyes=1.0)


def a_jump(r, t, T=1.3):
    """The leap by flight angle: frames 0..N-1 run from going up (nose up, front paws reaching ahead, hind legs
    pushed out behind) through stretched long to coming down (nose down, front paws reaching for the ground,
    hind legs tucked). The app picks the frame by the real flight angle."""
    u = (t % T) / T                               # 0 = steep up .. 1 = steep down
    ang = 40 - 80 * u
    up = max(-1, min(1, ang / 40))
    a, d = max(0, up), max(0, -up)
    rp = rest(r)
    legs = {
        "fl": (rp["fl"] + Vector((10 + 4 * a - 6 * d, 0, 8 + 4 * a - 2 * d)), 1.0, None),
        "fr": (rp["fr"] + Vector((8 + 4 * a - 6 * d, 0, 7 + 4 * a - 2 * d)), 1.0, None),
        "hl": (rp["hl"] + Vector((-12 - 4 * a + 10 * d, 0, 6 + 6 * d)), 1.0, None),
        "hr": (rp["hr"] + Vector((-10 - 4 * a + 10 * d, 0, 6 + 6 * d)), 1.0, None),
    }
    return dict(legs=legs, z=6, pitch=ang * 0.7, ears=0.4, spine=-4 * (1 - abs(up)), floor=-99,
                tail=tail_curve(-10 + 20 * d, 2), eyes=1.0)


def a_land(r, t):
    sq = math.sin(PI * min(1.0, t / 0.22)) if t < 0.22 else 0.0
    rp = rest(r)
    legs = {k: (rp[k] + Vector((3 if k[0] == "f" else -3, 0, 0)), 0.0, None) for k in rp}
    return dict(legs=legs, z=-4 - 3 * sq, pitch=-2, neck=-6, ears=0.4, tail=tail_curve(-30, 5), eyes=1.0)


def a_stretch(r, t, T=3.0):
    """The big stretch: front paws slide far forward, chest down, rump up, a yawn; then back."""
    u = (t % T) / T
    e = ease(u / 0.3) if u < 0.3 else (1.0 if u < 0.7 else 1.0 - ease((u - 0.7) / 0.3))
    rp = rest(r)
    legs = {"fl": (rp["fl"] + Vector((12 * e, 0, 0)), 0.0, None), "fr": (rp["fr"] + Vector((12 * e, 0, 0)), 0.0, None),
            "hl": (rp["hl"] + Vector((-2 * e, 0, 0)), 0.0, None), "hr": (rp["hr"] + Vector((-2 * e, 0, 0)), 0.0, None)}
    y = max(0.0, (e - 0.5) * 2)
    return dict(legs=legs, pitch=-16 * e, z=-3 * e, spine=-8 * e, chest=-6 * e, neck=12 * e, head=10 * e + 8 * y,
                tail=tail_curve(-10 + 50 * e, 4), eyes=1.0 - 0.95 * e, mouth=0.9 * y, ears=0.5 * y)


def a_arch(r, t):
    """Frightened: on tiptoe, back arched high, tail bristling up, ears flat, hissing; crab-hopping sideways."""
    ph = (t / 0.7) % 1.0
    hop = abs(math.sin(PI * ph))
    rp = rest(r)
    legs = {k: (rp[k] + Vector((3 if k[0] == "f" else -3, 0, 2 * hop)), 0.0, None) for k in rp}
    return dict(legs=legs, z=3 + 2 * hop, y=2 * math.cos(2 * PI * ph), spine=16, hips=-14, chest=12, neck=-26,
                head=12, ears=1.0, tail=tail_curve(70, 3, wave=4, ph=t * 9), eyes=1.0, mouth=0.45)


def a_eat(r, t):
    chew = math.sin(2 * PI * t / 0.45)
    rp = rest(r)
    legs = {k: (rp[k] + Vector((-1 if k[0] == "f" else 1, 0, 0)), 0.0, None) for k in rp}
    return dict(legs=legs, z=-2, pitch=-6, neck=-38, head=-16 + 3 * chew, eyes=0.0, tail=tail_curve(-50, 6),
                mouth=0.15 + 0.12 * max(0.0, chew), ears=0.15 * max(0.0, chew))


def a_headpush(r, t):
    """The shift change, one cat's half: arched, head down, forehead pushed forward, shoving back and forth."""
    push = math.sin(2 * PI * t / 0.9)
    rp = rest(r)
    legs = {k: (rp[k] + Vector((3 if k[0] == "f" else -3, 0, 0)), 0.0, None) for k in rp}
    return dict(legs=legs, x=1.5 * push, spine=12, hips=-8, chest=8, neck=-24, head=-14, ears=0.9,
                tail=tail_curve(55, 4, wave=5, ph=t * 6), eyes=0.5)


def a_annoyed(r, t, T=0.9):
    """A stiff-legged huffy trot away (big straight steps, a bouncy gait), nose in the air, eyes shut in
    disdain, tail straight up flicking its tip."""
    ph = (t / T) % 1.0
    w = 2 * PI * ph
    return dict(legs=gait(r, ph, ANNOY_STRIDE, 3.0, order=(("hl", 0.0), ("fr", 0.0), ("hr", 0.5), ("fl", 0.5))),
                z=1.2 * abs(math.sin(w)), head=16, neck=8, eyes=0.0, mouth=0.12 if (t % 1.2) < 0.3 else 0.0,
                tail=tail_curve(65, 3, wave=6, ph=t * 20), ears=0.5)


# ------------------------------------------------------------------------------------------------------ sitting
def sit_base(r, t, fl=None, fr=None):
    """Sitting upright: rump down, chest up, front legs straight down in front, hind legs folded beside the body
    (hock flat on the floor, paws forward), tail round the side."""
    legs = {"fl": fl or U(1.5, 0.0, 0.6), "fr": fr or U(1.5, 0.0, -0.6),
            "hl": U(9.0, 0.0, 1.5), "hr": U(9.0, 0.0, -1.5)}
    return dict(legs=legs, pitch=28, hips=40, spine=4, chest=6, neck=-24, head=-26, z=-2.0, hflat=1.0, head_yaw=-10,
                tail=tail_curve(-75, -8, wave=5, ph=t * 0.8, yaw=-55, yaw_each=-6), eyes=blink(t))


def chest_point(r, side, dx=0.0, dy=0.0, dz=0.0):
    """A point in front of the sitting cat's chest (side +1 its left, -1 its right), for paws held up."""
    j = r.j
    return Vector((j["chest"].x + 9 + dx, side * 3.5 + dy, j["chest"].z + 6 + dz))


def a_sit(r, t):
    q = sit_base(r, t)
    q["head_yaw"] = -10 + sway(t, 7.0, 10)
    q["head_roll"] = sway(t, 7.0, 4, 1.0)
    return q


def a_happy(r, t):
    """Content: eyes squeezed, kneading with the front paws (left, right), tail up and swaying."""
    k = (t / 0.9) % 1.0
    left = k < 0.5
    press = tri(k * 2.0)
    fl = U(2.5 + 1.5 * press, 0.0, 0.6, lift=0.0) if left else U(1.5, 0.0, 0.6)
    fr = U(2.5 + 1.5 * press, 0.0, -0.6) if not left else U(1.5, 0.0, -0.6)
    lifted = (("fl" if left else "fr"), (1.0 - press))
    q = sit_base(r, t, fl, fr)
    key, l = lifted
    p = q["legs"][key]
    q["legs"][key] = (("under", p[0][1], 2.5 * l, p[0][3]), l, None)
    q.update(eyes=0.22, head_roll=sway(t, 1.8, 6), spine_yaw=(-3 if left else 3) * press,
             tail=tail_curve(40, 6, wave=14, ph=2 * PI * t / 2.2))
    return q


def a_beg(r, t):
    """Sitting up tall on its haunches, front paws curled at the chest, looking up."""
    bob = sway(t, 1.4, 1.0)
    fk = {"fl": (10, 80, -50), "fr": (14, 76, -50)}
    q = sit_base(r, t)
    q.update(fk=fk, pitch=70, hips=0, spine=2, chest=4, z=2.0 + 0.4 * bob, neck=-10, head=-6 + 2 * bob,
             head_yaw=sway(t, 2.8, 6), eyes=1.0, tail=tail_curve(-70, -6, yaw=-50, yaw_each=-6))
    return q


def a_groom(r, t, T=2.4):
    """Washing: the paw comes up to the mouth and gets licked (head bowed to it, tongue out), then wipes up over
    the cheek to the ear, the head tipping into it; eyes shut throughout."""
    u = (t % T) / T
    j = r.j
    mouth = Vector((j["head"].x + 4.0, -2.5, j["head"].z - 4.5))
    ear = Vector((j["head"].x + 0.5, -5.5, j["head"].z + 2.5))
    if u < 0.55:                                   # lick the paw
        k = math.sin(2 * PI * u / 0.18)
        w = mouth + Vector((1.0 + 0.6 * k, 0, -1.5))
        head, roll, tg = -18 + 3 * k, -4, 0.6 + 0.4 * max(0.0, k)
    else:                                          # wipe over the face to the ear
        e = ease((u - 0.55) / 0.35)
        w = mouth.lerp(ear, e) + Vector((1.5, 0, 0))
        head, roll, tg = -14 + 6 * e, -22 * e, 0.0
    q = sit_base(r, t)
    q["legs"]["fr"] = reach(r, "fr", w, bone="head")
    q.update(neck=-18, head=head, head_roll=roll, head_yaw=-12, eyes=0.0, tongue=tg, mouth=0.2 if tg else 0.0,
             ears=0.2)
    return q


def a_yawn(r, t, T=2.4):
    """A big yawn: head tips back, eyes squeeze shut, mouth opens wide, ears go back, body stretches up a little;
    then it all settles with a smack."""
    u = (t % T) / T
    e = ease(u / 0.3) if u < 0.3 else (1.0 if u < 0.62 else 1.0 - ease((u - 0.62) / 0.25))
    smack = math.sin(2 * PI * (u - 0.87) / 0.13) if u > 0.87 else 0.0
    q = sit_base(r, t)
    q.update(neck=-24 + 10 * e, head=-26 + 30 * e, chest=6 + 4 * e, z=-2 + 0.8 * e, eyes=1.0 - e,
             mouth=e + 0.15 * max(0.0, smack), ears=0.6 * e, tongue=0.1 * e)
    return q


def a_swat(r, t, T=1.1):
    """Anticipation (paw cocked back at the chest), a fast swipe up and out to the side, a slower recovery."""
    u = (t % T) / T
    cock = chest_point(r, -1, dx=-4, dz=-3)
    out = chest_point(r, -1, dx=6, dy=-5, dz=9)
    if u < 0.35:
        p = chest_point(r, -1, dx=-4, dz=-6 + 3 * ease(u / 0.35))
    elif u < 0.5:
        p = cock.lerp(out, ease((u - 0.35) / 0.15))
    else:
        p = out.lerp(chest_point(r, -1, dx=2, dz=-12), ease((u - 0.5) / 0.5))
    q = sit_base(r, t)
    q["legs"]["fr"] = reach(r, "fr", p)
    q.update(ears=0.5, eyes=1.0, head_yaw=-8, spine_yaw=-4)
    return q


def a_greet(r, t, T=2.0):
    """Says hello: a front paw up beside the face, waving; happy squint, a meow, tail straight up."""
    j = r.j
    wave = math.sin(2 * PI * t / 0.5)
    p = Vector((j["head"].x + 5, -6.5 + 1.5 * wave, j["head"].z - 3.5 + 1.0 * abs(wave)))
    q = sit_base(r, t)
    q["legs"]["fr"] = reach(r, "fr", p, bone="head")
    meow = (t % T) / T
    q.update(eyes=0.3, mouth=0.45 * math.sin(PI * min(1.0, meow / 0.3)) if meow < 0.3 else 0.0, head_roll=8,
             spine_yaw=4, tail=tail_curve(70, 4, wave=6, ph=t * 4))
    return q


def a_nuzzle(r, t, T=1.6):
    """Rubbing its cheek on something beside it: head turned and tipped towards it, pushing out and back along
    it, eyes squeezed happy, tail up."""
    k = math.sin(2 * PI * t / T)
    q = sit_base(r, t)
    q.update(head_yaw=-30 - 8 * k, head_roll=24 + 6 * k, neck=-14, head=-14 + 4 * k, x=0.8 * k, eyes=0.15,
             tail=tail_curve(65, 5, wave=8, ph=t * 3), ears=0.2)
    return q


def a_chinrub(r, t, T=1.6):
    """Maomao's cheek rub (photo 05): chin up and out, eyes shut, the side of her face rubbed along it, up and
    down, a little purr-wobble."""
    k = math.sin(2 * PI * t / T)
    q = sit_base(r, t)
    q.update(neck=-10 + 4 * k, head=10 + 6 * k, head_roll=20 - 8 * k, head_yaw=-40, chest=12, z=-1.2, eyes=0.0,
             ears=0.35, tail=tail_curve(60, 6, wave=8, ph=t * 3))
    return q


def a_groom_other(r, t, T=1.2):
    """Washing the other cat beside it: head turned and reaching over and down to it, each lick a downward drag
    of the tongue, eyes shut."""
    u = (t % T) / T
    lick = math.sin(PI * u)
    q = sit_base(r, t)
    q.update(head_yaw=-34, neck=-14 - 8 * u, head=-28 + 10 * lick, head_roll=10, spine_yaw=-6, eyes=0.0,
             tongue=0.6 + 0.4 * lick, mouth=0.25)
    return q


def a_pant(r, t, T=0.64):
    """Hot / out of breath: tongue hanging out, quick breaths heaving the chest, eyes half shut, ears a bit back."""
    b = math.sin(2 * PI * t / T)
    q = sit_base(r, t)
    q.update(mouth=0.45 + 0.1 * b, tongue=0.9, chest=6 + 2 * b, z=-2 + 0.35 * b, eyes=0.5, ears=0.35, head=-24)
    return q


def a_grumpy(r, t, T=2.4):
    """Bothered: ears back, eyes half shut and flat, the tail tip flicking."""
    q = sit_base(r, t)
    flick = math.sin(2 * PI * t / 0.4)
    q.update(ears=1.0, eyes=0.42, head=-34, neck=-26, head_yaw=-16,
             tail=tail_curve(-75, -8, yaw=-55, yaw_each=-6 + 6 * flick))
    return q


def a_lick(r, t, T=1.0):
    """Licking a treat held up: neck stretched up, tongue going."""
    k = (t % 0.33) / 0.33
    q = sit_base(r, t)
    q.update(neck=10, head=22, chest=14, z=-1.0, tongue=math.sin(PI * k), mouth=0.3, eyes=0.6, ears=0.1)
    return q


# ---------------------------------------------------------------------------------------------- the keyboard desk
# The desk frames are drawn front-on as the 2D model's: the keyboard lies in front of the sitting cat (the app
# draws it in 2D between the "body" and the "paws" layers).
def kb_paw(side, dx=0.0, dz=0.0, dy=0.0, lift=0.0):
    """A front paw resting on the keyboard's top edge in front of the chest (side +1 its left, -1 its right)."""
    return (("under", 6.0 + dx, KB_H + dz, side * 0.4 + dy), lift, None)


KB_H = 5.5          # the keyboard's top edge above the floor (cm)


def kb_base(r, t, typing=False):
    q = sit_base(r, t, kb_paw(1), kb_paw(-1))
    q.update(pitch=22, hips=34, chest=2, neck=-20, head=-26 if typing else -20,
             tail=tail_curve(-75, -8, wave=4, ph=t, yaw=-55, yaw_each=-6))
    return q


def a_kb_rest(r, t):
    """On duty, nothing to do: both paws on the keyboard's edge, watching the screen, breathing, a slow blink."""
    q = kb_base(r, t)
    q.update(eyes=blink(t, 4.6), head_roll=sway(t, 9.0, 3), z=-2 + 0.25 * sway(t, 3.4))
    return q


def a_type_l(r, t, T=0.30):
    """One keystroke with the left front paw (the app plays it once per real key): up, slap, back."""
    return _tap(r, t / T, 1)


def a_type_r(r, t, T=0.30):
    return _tap(r, t / T, -1)


def _tap(r, u, side):
    q = kb_base(r, 0.0, typing=True)
    key = "fl" if side > 0 else "fr"
    # (dx, dz, dy): resting -> curled up above the keys -> the slap a little further out -> back
    rest_, up, hit = (0.0, 0.0, 0.0), (-1.5, 4.5, 0.0), (3.0, -0.6, -side * 1.0)
    if u < 0.35:
        a, b, e, sq = rest_, up, ease(u / 0.35), 0.0
    elif u < 0.55:
        a, b, e = up, hit, ease((u - 0.35) / 0.2)
        sq = e
    elif u < 0.8:
        a, b, e, sq = hit, hit, 0.0, 1.0 - ease((u - 0.55) / 0.25)
    else:
        a, b, e, sq = hit, rest_, ease((u - 0.8) / 0.2), 0.0
    dx, dz, dy = (a[i] + (b[i] - a[i]) * e for i in range(3))
    q["legs"][key] = kb_paw(side, dx, dz, dy, lift=min(1.0, max(0.0, dz / 4.5)))
    q.update(z=-2 - 0.4 * sq, spine_yaw=side * 3 * sq, head_yaw=-10 + side * 8, head=-28, eyes=1.0)
    return q


def a_mouse(r, t, T=3.0):
    """Minding the mouse: the left paw stays on the keyboard, the right reaches out to the viewer's left (where
    the 2D mouse lies) and pushes it about. Frames = reach 0..1 (the app picks by its live reach)."""
    e = ease((t % T) / T)
    q = kb_base(r, t)
    q["legs"]["fr"] = kb_paw(-1, 4.0 * e, -0.5 * e, -9.0 * e, lift=0.3 * e)
    q.update(spine_yaw=-10 * e, head_yaw=-18 * e, head_roll=6 * e, roll=4 * e, eyes=1.0)
    return q


def a_kb_doze(r, t):
    """On duty but nobody's been typing for a while: loafed behind the keyboard, dozing."""
    q = a_loaf(r, t)
    q.update(eyes=0.0 if (t % 9.0) < 7.5 else 0.45, neck=-14, head=-16)
    return q


# ------------------------------------------------------------------------------------------------ lying, held
def loaf_base(r, t):
    legs = {"fl": U(-1.0, 0.0, 0.5), "fr": U(-1.0, 0.0, -0.5), "hl": U(7.0, 0.0, 1.5), "hr": U(7.0, 0.0, -1.5)}
    return dict(legs=legs, z=-13 + sway(t, 3.4, 0.3), fflat=1.0, hflat=1.0, pitch=2, spine=3, neck=-6, head=-8,
                tail=tail_curve(-30, 3, yaw=-40, yaw_each=-12))


def a_loaf(r, t):
    q = loaf_base(r, t)
    flick = math.sin(2 * PI * t / 0.5) * (1.0 if (t % 5.0) < 1.0 else 0.0)
    q.update(eyes=0.45 if (t % 6.0) < 4.5 else blink(t, 6.0), head_yaw=sway(t, 6.0, 6),
             tail=tail_curve(-30, 3, yaw=-40, yaw_each=-12 + 8 * flick))
    return q


def a_drape(r, t):
    """Maomao on the edge (photos 01 / 09): loafed, front paws hanging limp over the edge in front of her, chin
    resting on it, eyes half shut."""
    q = loaf_base(r, t)
    fk = {"fl": (22, 0, -10), "fr": (28, 4, -10)}
    q.update(fk=fk, z=-12.5 + sway(t, 3.8, 0.3), neck=-22, head=-14, eyes=0.35 if (t % 7) < 6 else 0.0,
             x=-2.0, head_yaw=-8)
    return q


def a_sleep(r, t):
    """Asleep: loafed low, head down on the front paws, eyes shut, the tail wrapped round the front."""
    q = loaf_base(r, t)
    br = sway(t, 3.8, 0.35)
    q.update(z=-13.5 + br, neck=-30, head=-28, head_yaw=-14, head_roll=-8, eyes=0.0, ears=0.25,
             tail=tail_curve(-30, 3, yaw=-55, yaw_each=-15 + 2 * sway(t, 7.0)))
    return q


def a_sprawl(r, t):
    """Gugu stretched out long on his side (photo 07 / REFERENCE): belly towards us, legs out straight, head
    flat, asleep."""
    br = sway(t, 4.0, 0.3)
    fk = {"fl": (80, 5, 0), "fr": (65, 10, -10), "hl": (-55, 10, 0), "hr": (-40, 5, 10)}
    return dict(fk=fk, roll=-82, z=-16 + br, spine=-4, chest=-4, neck=6, head=4, head_roll=0, eyes=0.0,
                tail=tail_curve(-15, 2, wave=4, ph=t * 0.8), ears=0.2)


def a_belly(r, t):
    """Rolled over, belly up: front paws flopped at the wrist, hind legs up, a slow wriggle, the head rolling,
    happy squint."""
    w = sway(t, 2.4, 1.0)
    fk = {"fl": (35, 60, -60), "fr": (25, 70, -60), "hl": (40 + 6 * w, -50, 30), "hr": (30 - 6 * w, -40, 30)}
    return dict(fk=fk, roll=-150 + 8 * w, z=-10, spine_yaw=6 * w, head_roll=10 * w, head=-20, neck=-30,
                eyes=0.25 if (t % 3.0) < 2 else 1.0, tail=tail_curve(-20, 2, wave=10, ph=t * 3), floor=-99)


def a_kick(r, t, T=0.7):
    """On its back holding the hand with the front paws and bunny-kicking it with the hind legs."""
    k = math.sin(2 * PI * t / 0.35)
    fk = {"fl": (45, 80, -40), "fr": (40, 85, -40), "hl": (45 + 20 * k, -60 - 25 * k, 30),
          "hr": (40 - 20 * k, -60 + 25 * k, 30)}
    return dict(fk=fk, roll=-150, z=-10, spine=8, chest=6, neck=-34, head=-14, ears=0.6, eyes=1.0, mouth=0.35,
                tail=tail_curve(-20, 2, wave=20, ph=t * 18), floor=-99)


def a_fishkick(r, t, T=0.7):
    """Gugu on his back kicking the blue fish toy (photo 13): the fish held in his front paws, hind legs
    bunny-kicking it, eyes wide."""
    q = a_kick(r, t, T)
    q.update(_fish=True, mouth=0.0, eyes=1.0, ears=0.3)
    return q


def a_dangle(r, t, T=3.2):
    """Held by the scruff: hanging head-up below the hand, legs and tail dangling straight down, swaying a
    little against the swing."""
    sw = sway(t, 1.6, 1.0)
    p = math.sin(2 * PI * t / 1.0)
    fk = {"fl": (-72 + 5 * p, 10, 0), "fr": (-68 - 5 * p, 12, 0), "hl": (-72 + 5 * p, -10, 5),
          "hr": (-68 - 5 * p, -12, 5)}
    return dict(fk=fk, pitch=78 + 3 * sw, z=0.0, neck=-6, head=-22, ears=0.3, eyes=1.0, floor=-99,
                tail=tail_curve(-60, 0, wave=10, ph=t * 2), _hang=True)


def a_wriggle(r, t, T=1.2):
    """Held and not having it: legs pedalling fast, body twisting, ears back, mouth open now and then."""
    k = math.sin(2 * PI * t / 0.3)
    fk = {"fl": (-50 + 30 * k, 40, 0), "fr": (-50 - 30 * k, 40, 0), "hl": (-50 - 30 * k, -40, 20),
          "hr": (-50 + 30 * k, -40, 20)}
    return dict(fk=fk, pitch=76 + 5 * sway(t, 0.6), spine_yaw=10 * sway(t, 0.6), z=0.0, neck=-4, head=-18,
                ears=0.8, eyes=1.0, mouth=0.5 if (t % 1.2) < 0.4 else 0.0, floor=-99,
                tail=tail_curve(-60, 0, wave=25, ph=t * 12), _hang=True)


def a_cradle(r, t):
    """Held in arms: the loaf, held: paws tucked, head up looking around (the app floats it in the arms)."""
    q = loaf_base(r, t)
    q.update(head_yaw=20 * math.sin(t * 0.5), head_roll=-6 + 5 * math.sin(t * 0.7),
             eyes=0.25 if math.sin(t * 0.4) > 0.2 else 1.0)
    return q


ACTIONS = {
    # side
    "stand": (6.0, 12, a_stand, "side"),
    "walk": (0.9, 16, a_walk, "side"),
    "sniff": (1.08, 16, a_sniff, "side"),
    "run": (0.5, 10, a_run, "side"),
    "crouch": (1.4, 8, a_crouch, "side"),
    "stalk": (1.2, 12, a_stalk, "side"),
    "jump": (1.0, 9, a_jump, "side"),
    "land": (0.8, 6, a_land, "side"),
    "stretch": (3.0, 16, a_stretch, "side"),
    "arch": (1.4, 8, a_arch, "side"),
    "eat": (1.8, 8, a_eat, "side"),
    "headpush": (1.8, 8, a_headpush, "side"),
    "annoyed": (0.9, 10, a_annoyed, "side"),
    # sitting (front)
    "sit": (7.0, 14, a_sit, "front"),
    "happy": (1.8, 12, a_happy, "front"),
    "beg": (2.8, 8, a_beg, "front"),
    "groom": (2.4, 16, a_groom, "front"),
    "yawn": (2.4, 14, a_yawn, "front"),
    "swat": (1.1, 10, a_swat, "front"),
    "greet": (2.0, 12, a_greet, "front"),
    "nuzzle": (1.6, 10, a_nuzzle, "front"),
    "chinrub": (1.6, 10, a_chinrub, "front"),
    "groom_other": (1.2, 8, a_groom_other, "front"),
    "pant": (0.64, 6, a_pant, "front"),
    "grumpy": (2.4, 8, a_grumpy, "front"),
    "lick": (1.0, 8, a_lick, "front"),
    # the keyboard desk
    "kb_rest": (6.0, 8, a_kb_rest, "front"),
    "type_l": (0.30, 6, a_type_l, "front"),
    "type_r": (0.30, 6, a_type_r, "front"),
    "mouse": (3.0, 6, a_mouse, "front"),
    "kb_doze": (9.0, 6, a_kb_doze, "q34"),
    # lying, held
    "loaf": (6.0, 10, a_loaf, "q34"),
    "drape": (7.0, 8, a_drape, "q34"),
    "sleep": (7.6, 8, a_sleep, "q34"),
    "sprawl": (8.0, 8, a_sprawl, "side"),
    "belly": (4.8, 12, a_belly, "side"),
    "kick": (0.7, 8, a_kick, "side"),
    "fishkick": (0.7, 8, a_fishkick, "side"),
    "dangle": (3.2, 10, a_dangle, "side"),
    "wriggle": (1.2, 10, a_wriggle, "side"),
    "cradle": (6.0, 8, a_cradle, "q34"),
}
