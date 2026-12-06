# -*- coding: utf-8 -*-
"""A cat: its window, behaviour state machine, interactions and animation."""

import math
import random
import time

from PySide6.QtCore import Qt, QPointF, QRectF
from PySide6.QtGui import QColor, QCursor, QFontMetricsF, QPainter, QPainterPath, QPen, QPixmap, QRadialGradient
from PySide6.QtWidgets import QWidget

from . import art, art_real as AR, real_poses as RP, real3d as R3
from .art import CAT_W, CAT_H, GROUND, TOP, PI, POSES, BLEND_DUR, SIT_POSES, CALM_POSES, RUN_POSES
from .art import STRIDE_RUN, STRIDE_WALK, clamp, draw_cat, draw_head, draw_particle, LayerCache, blend
from .config import ACC_LABEL, CHATS, LINES

FREE = ("idle", "loaf", "walk", "groom", "stand", "yawn", "stretch")
QUIET_OK = FREE + ("beg", "happy", "land")
SOCIAL = ("approach", "wait", "greet", "chat", "nuzzle", "groom_other", "groomed", "spar",
          "chase", "flee", "follow", "lead", "startled")
STALKABLE = ("idle", "loaf", "groom", "stand", "walk", "yawn", "stretch")
GAP = {"greet": 112, "chat": 118, "nuzzle": 64, "groom": 68, "spar": 96, "snuggle": 74, "share": 118}
LINKED = ("greet", "chat", "nuzzle", "groom", "spar")
# states whose handlers run physics themselves; any other state that becomes airborne just falls
SELF_PHYSICS = ("fall", "chase", "flee", "play", "spar", "startled", "pounce", "climb_jump",
                "hunt_pounce", "toy", "dragged", "box_jump")


def ease(t):
    t = 0.0 if t < 0 else (1.0 if t > 1 else t)
    return t * t * (3 - 2 * t)


# how long a full turn takes, by pose family (seconds)
TURN_FAST = RUN_POSES + ("crouch", "land", "jump", "swat")
TURN_SLOW = ("sleep", "loaf", "belly", "stretch", "eat", "dangle")


def weighted(opts):
    total = sum(w for _, w in opts)
    if total <= 0:
        return opts[0][0]
    r = random.uniform(0, total)
    for name, w in opts:
        r -= w
        if r <= 0:
            return name
    return opts[-1][0]


NEW_SC = 0.45          # the new model's units -> cat units (about the old cat's size)

HIDE_WEIGHT = {"off": 0, "rare": 0.5, "sometimes": 1.2, "often": 3.0}   # 躲猫猫 by themselves (of ~100)
HUNGER_RATE = 100.0 / (6 * 3600)   # empty in 6 h: hungry enough to beg (75) after about 4.5 h

class Cat(QWidget):
    def __init__(self, app, kind, fx, fy):
        # WindowDoesNotAcceptFocus: a cat never takes the keyboard from the app you are typing in
        flags = Qt.FramelessWindowHint | Qt.Tool | Qt.NoDropShadowWindowHint | Qt.WindowDoesNotAcceptFocus
        if app.cfg["topmost"]:
            flags |= Qt.WindowStaysOnTopHint
        super().__init__(None, flags)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.setAttribute(Qt.WA_MacAlwaysShowToolWindow)
        self.setCursor(Qt.OpenHandCursor)
        self.app, self.kind = app, kind
        self.fx, self.fy = float(fx), float(fy)
        self.alt = self.valt = self.vx = self.vfy = 0.0
        self.airborne = False
        self.facing = random.choice((-1, 1))
        self.face_draw = float(self.facing)   # continuous body projection, -1 .. 1
        self.vis = self.facing                # direction the drawing currently faces
        self.head_dir = self.facing
        self.turn = None                      # {"t", "dur", "frm", "to"} while turning around
        self.want_t = None
        self.turn_cool = 0.0
        self.state, self.timer, self.st_t, self.data = "idle", 2.0, 0.0, {}
        self.pose_name, self.anim_t = "sit", random.uniform(0, 10)
        self.q = POSES["sit"](0, None)
        self.blend_from, self.blend_t = None, 1.0
        self.gait = 0.0
        self.moved = 0.0
        self.partner = None
        self.reserved_by = None
        self.platform = None
        self.blink_until = 0.0
        self.next_blink = time.monotonic() + random.uniform(1, 4)
        self.ear_t, self.next_ear = 1.0, time.monotonic() + random.uniform(2, 7)
        self.swing = self.swing_v = self.drag_vx = 0.0
        self.tail_o = [0.0, 0.0]
        self.tail_v = [0.0, 0.0]
        self.prev_fx = self.fx
        self.stats = {"hunger": 30.0, "energy": 80.0, "mood": 70.0}
        self.acc_h = self.acc_b = None
        self.bubble = None
        self.badge = None
        self.pending = []
        self.particles = []
        self.clicks = []
        self.recent = []
        self.annoyed_until = 0.0
        self.play_rest_until = 0.0
        self.press = None
        self.fx_t = 0.0
        self.hover_t = 0.0
        self.hover_stage = 0
        self.cache = LayerCache()
        self.bubble_rect = None              # where the last speech bubble was drawn (window coordinates)
        self.hide_info = None                # 躲猫猫: {"game", "t0"} while going to hide / hidden
        self.hit_img, self.hit_t = None, 0.0
        # the new model (real_poses): its own gait, current steps, blending, where its head was drawn
        self.ngait, self.pose_t = 0.0, 0.0
        self.nst = self.nst_pure = self.nblend_from = None
        self.nblend_t = 1.0
        self.n_head = None
        # at the keyboard (desk_duty.py): the current keystroke, the mouse reach, key labels floating up
        self.kb_tap = None
        self.kb_reach = None
        self.kb_mx, self.kb_click = 0.0, 9.0
        self.key_floats = []
        self.resize_to_scale()
        self.area = app.area_for_point(self.fx, self.fy - 10)

    # ---- identity / geometry ------------------------------------------------------
    @property
    def name(self):
        return self.app.names[self.kind]

    @property
    def sc(self):
        return self.app.sc

    def resize_to_scale(self):
        # (+14: room below the ground line for the duty keyboard, which stands in front of the cat)
        self.setFixedSize(max(int(CAT_W * self.sc), 230), TOP + int((CAT_H + 14) * self.sc))

    @property
    def ox(self):
        return (self.width() - CAT_W * self.sc) / 2

    @property
    def walk_v(self):
        return 34 * self.sc

    @property
    def run_v(self):
        return 175 * self.sc

    def floor_bounds(self):
        if self.platform is not None:
            m = 34 * self.sc
            p = self.platform
            return p["left"] + m, p["right"] - m, p["top"], p["top"]
        return self.app.floor_bounds_for(self.area, 46 * self.sc)

    def ground_y(self):
        """Floor height for this cat if it were not on a platform."""
        _, _, ymin, ymax = self.app.floor_bounds_for(self.area, 46 * self.sc)
        return ymax if self.app.mode == "edge" else clamp(self.fy, ymin, ymax)

    def same_area(self, o):
        return self.area == o.area and (self.platform or {}).get("id") == (o.platform or {}).get("id")

    def dist_to(self, o):
        return math.hypot(o.fx - self.fx, o.fy - self.fy)

    def face_to(self, x):
        if abs(x - self.fx) > 6 * self.sc:
            self.facing = 1 if x > self.fx else -1

    @property
    def newmodel(self):
        """The new model's machinery (real_poses: gait, steps, the desk) -- also under the 3D model's sprites."""
        return self.app.cfg["look"].get("model", "new") in ("new", "real")

    @property
    def realmodel(self):
        """第三版 (真猫): the Blender sprites (real3d), when they are there."""
        return self.app.cfg["look"].get("model", "new") == "real" and R3.available(self.kind)

    def head_widget_pos(self):
        q, sc = self.q, self.sc
        if self.newmodel and self.n_head is not None:
            return QPointF(self.n_head.x(), self.n_head.y() - 16 * sc)
        hx = 75 + (q["hx"] - 75) * self.face_draw
        return QPointF(self.ox + hx * sc, TOP + (q["hy"] - 16) * sc)

    def head_screen(self):
        h = self.head_widget_pos()
        return self.x() + h.x(), self.y() + h.y() + 16 * self.sc

    def body_screen_rect(self):
        sc = self.sc
        return QRectF(self.x() + self.ox + 24 * sc, self.y() + TOP + 6 * sc, 102 * sc, 88 * sc)

    def hit_test(self, gx, gy):
        """Is the screen point on the cat as it looks right now (its drawn pixels or its bubble)? The window
        is much bigger than the cat; only these points take clicks, the rest passes through."""
        lx, ly = int(gx - self.x()), int(gy - self.y())
        if not (0 <= lx < self.width() and 0 <= ly < self.height()):
            return False
        b = self.bubble_rect
        if b is not None and (self.bubble or self.badge) and b.adjusted(-4, -4, 4, 6).contains(lx, ly):
            return True
        now = time.monotonic()
        if self.hit_img is None or now - self.hit_t > 0.12 or self.hit_img.size() != self.size():
            from PySide6.QtGui import QImage
            img = QImage(self.size(), QImage.Format_ARGB32_Premultiplied)
            img.fill(0)
            p = QPainter(img)
            self.render_into(p, hit=True)
            p.end()
            self.hit_img, self.hit_t = img, now
        img = self.hit_img
        w, h = img.width(), img.height()
        for dx, dy in ((0, 0), (-6, 0), (6, 0), (0, -6), (0, 6), (-4, -4), (4, -4), (-4, 4), (4, 4)):
            x, y = lx + dx, ly + dy
            if 0 <= x < w and 0 <= y < h and (img.pixel(x, y) >> 24) > 70:
                return True
        return False

    def max_alt(self):
        """Highest the cat may be lifted / thrown so its window (bubble included) stays on screen."""
        return max(0.0, self.fy - (self.area.top() + TOP + GROUND * self.sc))

    def place(self):
        x = int(round(self.fx - self.width() / 2))
        y = int(round(self.fy - TOP - GROUND * self.sc - min(self.alt, self.max_alt())))
        if (x, y) != (self.x(), self.y()):
            self.move(x, y)

    def refresh_area(self):
        if self.state in ("dragged", "boxed", "box_jump", "hiding") or self.platform is not None:
            return
        old_floor = self.app.floor_bounds_for(self.area, 46 * self.sc)[3]
        new_area = self.app.area_for_point(self.fx, self.fy - 10)
        if new_area != self.area:
            self.area = new_area
            xmin, xmax, ymin, ymax = self.app.floor_bounds_for(self.area, 46 * self.sc)
            if self.app.mode == "edge" and not self.airborne and ymax != old_floor:
                if ymax > self.fy:
                    self.alt += ymax - self.fy
                    self.airborne = True
                self.fy = ymax
        if not self.airborne:
            xmin, xmax, ymin, ymax = self.floor_bounds()
            self.fx = clamp(self.fx, xmin, xmax)
            self.fy = clamp(self.fy, ymin, ymax)

    def random_spot(self, lo=120, hi=520):
        if self.app.working and self.platform is None:
            return self.app.work.spot(self)          # 工作模式: near its corner, now and then the middle
        xmin, xmax, ymin, ymax = self.floor_bounds()
        for _ in range(8):
            a = random.uniform(0, 2 * PI)
            d = random.uniform(lo, hi) * self.sc
            x, y = self.fx + math.cos(a) * d, self.fy + math.sin(a) * d * 0.7
            if xmin <= x <= xmax and ymin <= y <= ymax:
                return x, y
        return random.uniform(xmin, xmax), random.uniform(ymin, ymax)

    def step_toward(self, tx, ty, speed, dt, face=True):
        xmin, xmax, ymin, ymax = self.floor_bounds()
        tx, ty = clamp(tx, xmin, xmax), clamp(ty, ymin, ymax)
        dx, dy = tx - self.fx, ty - self.fy
        d = math.hypot(dx, dy)
        if d < 1e-6:
            return 0.0
        mult = 1.0
        if face and abs(dx) > 0.6:
            # slow down while turning around, instead of moonwalking at full speed
            align = self.face_draw * (1 if dx > 0 else -1)
            if align < 0.98:
                mult = 0.22 + 0.78 * max(0.0, align)
        step = min(d, speed * dt * mult)
        self.fx += dx / d * step
        self.fy += dy / d * step
        self.moved += step
        if face and abs(dx) > 0.6 and (abs(dx) > 3 * self.sc or d > 3 * self.sc):
            self.facing = 1 if dx > 0 else -1
        a = self.area
        if not a.left() <= self.fx <= a.right():
            self.refresh_area()
        return d - step

    # ---- speech, sound & effects -----------------------------------------------------
    def line(self, key, **fmt):
        entry = LINES[key]
        pool = entry.get("any", []) + entry.get(self.kind, [])
        fresh = [s for s in pool if s not in self.recent] or pool
        if not self.app.title_ready():
            fresh = [s for s in fresh if "{u}" not in s] or fresh
        s = random.choice(fresh)
        self.recent = (self.recent + [s])[-10:]
        fmt.setdefault("o", self.app.other(self).name)
        fmt.setdefault("u", self.app.title_for(self))
        try:
            s = s.format(**fmt)
        except (KeyError, IndexError):
            pass
        return self.app.address(self, key, s)

    def say(self, text, dur=None, delay=0.0, sticky=False):
        """sticky: a message from a friend -- it stays while the mouse is over the cat and other chatter waits."""
        if self.app.house is not None:
            self.app.house.forward_say(self.kind, text, dur, delay)
            return
        if dur is None:
            dur = clamp(1.3 + 0.12 * len(text), 1.6, 4.5)
        now = time.monotonic()
        if delay > 0:
            self.pending.append((now + delay, text, dur, sticky))
            return
        b = self.bubble
        if b is not None and b.get("sticky") and not sticky and b["until"] > now:
            if len(self.pending) < 6:
                self.pending.append((b["until"] + 0.3, text, dur, False))
            return
        self.bubble = {"text": text, "t0": now, "until": now + dur, "sticky": sticky}
        if ("喵" in text or "咪" in text) and random.random() < self.app.meow_chance():
            self.app.play_sound("mew" if len(text) <= 2 else "meow", self)

    def spawn(self, kind, n=1):
        if self.app.house is not None:
            self.app.house.forward_spawn(self.kind, kind, n)
            return
        if self.app.power["fps"] <= 8 and kind != "z" and n > 1:
            n = 1
        h = self.head_widget_pos()
        for _ in range(n):
            pt = {"kind": kind, "x": h.x() + random.uniform(-8, 8), "y": h.y() - 4,
                  "vx": random.uniform(-14, 14), "vy": random.uniform(-48, -30), "life": 0.0,
                  "max": 1.3, "size": random.uniform(0.8, 1.15)}
            if kind == "z":
                pt.update(x=h.x() + 10 * self.facing, y=h.y() + 4, vx=10 * self.facing, vy=-20, max=2.2)
            elif kind == "drop":
                pt.update(x=h.x() - 14 * self.facing, y=h.y() + 6, vx=-8 * self.facing, vy=-6, max=0.9)
            elif kind == "sparkle":
                pt.update(x=h.x() + random.uniform(-26, 26), y=h.y() + random.uniform(-6, 20),
                          vy=-12, max=0.8)
            elif kind in ("q", "ex"):
                pt.update(x=h.x() + 14 * self.facing, y=h.y(), vx=0, vy=-16, max=1.1)
            self.particles.append(pt)

    # ---- state machine -------------------------------------------------------------------
    def set_state(self, st, dur=3.0, **data):
        self.state, self.timer, self.st_t, self.data = st, dur, 0.0, data

    def is_free(self):
        return (self.state in FREE and not self.airborne and self.partner is None
                and self.reserved_by is None)

    def release_partner(self):
        o, self.partner = self.partner, None
        if o is not None and o.partner is self:
            o.partner = None
            if o.state in SOCIAL:
                o.pending.clear()
                o.set_state("idle", random.uniform(1.5, 3))

    def interrupt(self):
        self.release_partner()
        if self.state in ("stalk", "wiggle", "pounce"):
            o = self.data.get("o")
            if o is not None and o.reserved_by is self:
                o.reserved_by = None
        if self.state in ("hunt", "hunt_wiggle", "hunt_pounce"):
            cr = self.data.get("cr")
            if cr is not None and getattr(cr, "hunter", None) is self:
                cr.hunter = None
        if self.state == "chat":
            self.pending.clear()
        if self.state in ("boxed", "box_jump"):
            self.leave_box(force=True)
        self.hide_info = None

    def idle(self, lo=2.0, hi=5.0):
        self.set_state("idle", random.uniform(lo, hi))

    def decide(self):
        app = self.app
        s = self.stats
        o = app.other(self)
        now = time.monotonic()
        act = app.power["activity"]
        night = app.night_now()
        quiet = app.quiet
        working = app.working
        desk = getattr(app, "desk", None)
        if desk is not None and desk.wants(self):                         # 键盘值班: back to the keyboard
            return self.set_state("duty_go", 40)
        if s["energy"] < 22 and random.random() < 0.7:
            return self.go_sleep()
        if working and self.platform is not None:
            return self.leave_platform()
        if working and app.work.far_from_home(self) and random.random() < 0.6:
            return self.set_state("walk", 14, to=app.work.spot(self))     # back to its corner
        if s["hunger"] > 75 and random.random() < 0.55 and not quiet:
            if app.cfg["seek"] and random.random() < 0.5 and self.platform is None:
                return self.seek_user("beg")
            self.set_state("beg", 5)
            self.say(self.line("hungry"))
            return
        if self.platform is not None:
            name = weighted([("idle", 25), ("loaf", 20), ("groom", 10), ("walk", 15 * act),
                             ("sleep", 10 if s["energy"] < 60 or night else 2), ("leave", 14)])
            if name == "leave":
                return self.leave_platform()
        else:
            sleep_w = (9 if s["energy"] < 55 else 1) * (3 if night else 1) * (2 if act < 0.5 else 1)
            opts = [("idle", 22), ("loaf", 8 * (1.5 if night else 1) * (2 if act < 0.5 else 1)),
                    ("walk", 26 * act), ("groom", 8), ("stand", 5), ("stretch", 4), ("yawn", 2),
                    ("run", (5 if s["energy"] > 40 else 0) * act * (0.3 if quiet else 1)),
                    ("sleep", sleep_w * (2 if quiet else 1)), ("belly", 2 if s["mood"] > 70 else 0)]
            ok = (self.same_area(o) and now > app.social_cool and o.partner is None
                  and o.reserved_by is None and not o.airborne and not quiet)
            if ok and o.state == "sleep":
                opts.append(("snuggle", 25 if s["energy"] < 75 else 6))
            elif ok and o.state == "eat":
                opts.append(("share", 30))
            elif ok and o.is_free():
                energetic = s["energy"] > 40 and o.stats["energy"] > 40
                opts += [(k, w * act) for k, w in (
                    ("greet", 4), ("chat", 8), ("nuzzle", 4), ("groom", 3), ("follow", 3),
                    ("spar", 3 if energetic else 0), ("chase", 4 if energetic else 0),
                    ("stalk", 3 if o.state in ("idle", "loaf", "groom", "stand") else 0))]
            ball = app.yarn
            if ball is not None and ball.area == self.area and s["energy"] > 30:
                opts.append(("yarn", (8 if not quiet else 1) * act))
            box = app.box
            if box is not None and box.area == self.area:
                opts.append(("box", 6 if box.occupant is None else (3 if box.occupant is not o else 0)))
            hw = HIDE_WEIGHT.get(app.cfg.get("hideseek", {}).get("freq", "sometimes"), 0)
            if hw and not working and not quiet and not night and o.state not in ("hiding", "hide_go") \
                    and s["energy"] > 35:
                opts.append(("hide", hw))
            if working:
                opts = [(k, 0 if k in ("run", "hide") else w) for k, w in opts]
            if app.cfg["toys"]["windows"] and app.platforms and s["energy"] > 25 and not working:
                opts.append(("climb", 6 * act))
            name = weighted(opts)
        if name == "idle":
            self.idle(3, 8)
        elif name == "loaf":
            self.set_state("loaf", random.uniform(6, 14))
        elif name == "walk":
            self.set_state("walk", 12, to=self.random_spot())
        elif name == "groom":
            self.set_state("groom", random.uniform(2.5, 5))
        elif name == "stand":
            self.set_state("stand", random.uniform(1.5, 3.5))
        elif name == "stretch":
            self.set_state("stretch", 2.2)
        elif name == "yawn":
            self.set_state("yawn", 1.5)
        elif name == "run":
            self.set_state("run", 6, to=self.random_spot(300, 800))
        elif name == "sleep":
            self.go_sleep()
            if night and random.random() < 0.4:
                self.say(self.line("night_sleepy"))
        elif name == "belly":
            self.set_state("belly", random.uniform(3, 5))
            self.say(self.line("belly"))
        elif name in ("greet", "chat", "nuzzle", "groom", "spar", "snuggle", "share"):
            self.begin_social(o, name)
        elif name == "follow":
            self.start_follow(o)
        elif name == "chase":
            self.start_chase(o)
        elif name == "stalk":
            self.start_stalk(o)
        elif name == "yarn":
            self.start_toy()
        elif name == "box":
            self.go_box()
        elif name == "climb":
            if not self.start_climb():
                self.idle()
        elif name == "hide":
            if not self.start_hide(False):
                self.idle()

    def go_sleep(self, dur=None):
        self.interrupt()
        self.set_state("sleep", dur or random.uniform(25, 60) * (1.6 if self.app.night_now() else 1))

    # ---- social ---------------------------------------------------------------------------
    def begin_social(self, o, kind):
        self.interrupt()
        if kind in LINKED:
            o.interrupt()
            self.partner, o.partner = o, self
            o.set_state("wait", 16, o=self)
            o.face_to(self.fx)
        self.set_state("approach", 15, o=o, kind=kind)

    def social_spot(self, o, kind):
        gap = GAP[kind] * self.sc
        side = -o.facing if kind in ("snuggle", "share") else (1 if self.fx >= o.fx else -1)
        xmin, xmax, _, _ = self.floor_bounds()
        x = o.fx + side * gap
        if not xmin <= x <= xmax:
            x = o.fx - side * gap
        return x, o.fy

    def start_interaction(self, kind):
        o = self.data["o"]
        now = time.monotonic()
        if kind == "snuggle":
            if o.state != "sleep":
                return self.idle()
            self.facing = o.facing
            self.go_sleep(random.uniform(30, 60))
            self.say(self.line("snuggle"))
            self.spawn("heart")
            self.app.social_cool = now + random.uniform(15, 30)
            return
        if kind == "share":
            if o.state != "eat":
                return self.idle()
            self.face_to(o.fx)
            self.set_state("watch_eat", 12, o=o)
            self.say(self.line("share_ask"))
            o.say(o.line("share_ok"), delay=1.3)
            return
        if o.partner is not self or o.state != "wait":
            self.partner = None
            return self.idle()
        self.face_to(o.fx)
        o.face_to(self.fx)
        if kind == "greet":
            self.set_state("greet", 3.2, o=o, lead=True, then="chat" if random.random() < 0.35 else None)
            o.set_state("greet", 3.5, o=self)
            self.app.play_sound("trill", self)
            self.say(self.line("greet_a"))
            o.say(o.line("greet_b"), delay=0.8)
            self.spawn("note")
            o.spawn("heart")
        elif kind == "chat":
            tag = self.app.weather_tag()
            pool = [c for c in CHATS if "weather" not in c] + [c for c in CHATS if c.get("weather") == tag] * 4
            script = random.choice(pool)
            t = 0.2
            for i, ln in enumerate(script["lines"]):
                spk, lis = (self, o) if i % 2 == 0 else (o, self)
                text = ln.format(o=lis.name, u=self.app.title_for(spk))
                d = clamp(1.3 + 0.13 * len(text), 1.8, 3.6)
                spk.say(text, d, delay=t)
                t += d * 0.85 + 0.25
            self.set_state("chat", t + 0.5, o=o, lead=True, then=script.get("then"))
            o.set_state("chat", t + 1.0, o=self)
        elif kind == "nuzzle":
            self.set_state("nuzzle", 3.2, o=o, lead=True)
            o.set_state("nuzzle", 3.5, o=self)
            self.say("蹭蹭～")
            o.say("蹭蹭～", delay=0.7)
            self.spawn("heart", 2)
        elif kind == "groom":
            self.set_state("groom_other", 4.2, o=o, lead=True)
            o.set_state("groomed", 4.5, o=self)
            self.say(random.choice(["别动哦～", "帮你舔舔", "毛乱啦"]))
            o.say(random.choice(["好舒服～", "呼噜呼噜", "再舔舔"]), delay=1.2)
            self.app.play_sound("purr", self)
        elif kind == "spar":
            self.set_state("spar", 4.0, o=o, lead=True, then="chase" if random.random() < 0.4 else None)
            o.set_state("spar", 4.3, o=self)
            self.say(self.line("spar"))
            o.say(o.line("spar"), delay=0.6)

    def finish_social(self):
        o = self.data.get("o")
        then = self.data.get("then") if self.data.get("lead") else None
        self.release_partner()
        self.app.social_cool = time.monotonic() + random.uniform(12, 30)
        self.idle()
        if not then or o is None or o.state not in ("idle",) or not self.same_area(o):
            return
        if then in ("chat", "nuzzle", "groom", "spar"):
            self.begin_social(o, then)
        elif then == "chase":
            self.start_chase(o)
        elif then == "sleep":
            self.go_sleep()
            o.facing = self.facing
            o.go_sleep()
        elif then == "seek":
            self.seek_user("visit", silent=True)
            o.seek_user("visit", silent=True)

    def start_chase(self, o):
        self.interrupt()
        o.interrupt()
        self.partner, o.partner = o, self
        until = time.monotonic() + random.uniform(7, 12)
        self.set_state("chase", 25, o=o, lead=True, wait=0.6, until=until)
        o.set_state("flee", 25, o=self, until=until)
        self.say(self.line("chase_start"))
        o.say("！", 1.0)

    def start_follow(self, o):
        self.interrupt()
        o.interrupt()
        self.partner, o.partner = o, self
        o.set_state("lead", 11, o=self, to=None)
        self.set_state("follow", 10, o=o, lead=True)
        self.say(self.line("follow"))
        o.say(o.line("lead"), delay=1.0)

    def start_stalk(self, o):
        self.interrupt()
        o.reserved_by = self
        side = 1 if self.fx >= o.fx else -1
        self.set_state("stalk", 14, o=o, side=side)

    def startled_by(self, attacker):
        self.interrupt()
        self.reserved_by = None
        self.partner, attacker.partner = attacker, self
        self.set_state("startled", 0.9, o=attacker)
        side = 1 if self.fx >= attacker.fx else -1
        self.facing = -side
        self.jump(300, side * 70 * self.sc)
        self.say(self.line("startle"))
        self.spawn("ex")
        self.app.play_sound("hiss", self)
        attacker.set_state("wait", 2.0, o=self)
        attacker.say(attacker.line("stalk_hit"), delay=0.3)

    # ---- toys, box, platforms, critters ------------------------------------------------------
    def start_toy(self):
        if self.app.yarn is None:
            return self.idle()
        self.interrupt()
        self.set_state("toy", 16, n=0, goal=random.randint(3, 6), swat_until=-1, cool=0.0)
        if random.random() < 0.5:
            self.say(self.line("yarn"))

    def go_box(self):
        box = self.app.box
        if box is None:
            return self.idle()
        self.interrupt()
        if box.occupant is not None and box.occupant is not self:
            self.set_state("box_envy", 9, to=None)
            return
        self.set_state("to_box", 14)

    def leave_box(self, force=False):
        box = self.app.box
        if box is not None and box.occupant is self:
            box.occupant = None
            self.app.restack(force=True)
        if self.state in ("boxed", "box_jump") and not force:
            side = random.choice((-1, 1))
            self.set_state("idle", 2)
            self.jump(380, side * 140 * self.sc)
            self.facing = side

    def start_climb(self):
        sc = self.sc
        best = None
        for plat in self.app.platforms:
            h = self.fy - plat["top"]
            if h < 90 * sc or h > 430 * sc:
                continue
            a = self.area
            if not (a.left() <= plat["left"] + 60 and plat["right"] - 60 <= a.right()) and \
                    not a.left() <= (plat["left"] + plat["right"]) / 2 <= a.right():
                continue
            tx = clamp(self.fx, plat["left"] + 50 * sc, plat["right"] - 50 * sc)
            cost = abs(tx - self.fx) + h * 0.5
            if best is None or cost < best[0]:
                best = (cost, plat, tx)
        if best is None or best[0] > 1400 * sc:
            return False
        self.interrupt()
        self.set_state("climb", 15, plat=best[1], tx=best[2])
        return True

    def leave_platform(self, fall=False):
        plat, self.platform = self.platform, None
        if plat is None:
            return
        top = plat["top"]
        self.area = self.app.area_for_point(self.fx, top + 40 * self.sc)
        _, _, ymin, ymax = self.app.floor_bounds_for(self.area, 46 * self.sc)
        ground = ymax if self.app.mode == "edge" else clamp(top + random.uniform(120, 260) * self.sc, ymin, ymax)
        self.alt = max(0.0, ground - top)
        self.fy = ground
        self.airborne = True
        if fall:
            self.valt = 0.0
            self.vx = 0.0
            self.set_state("fall", 1e9)
            self.say(self.line("perch_fall"))
        else:
            side = random.choice((-1, 1))
            self.facing = side
            self.valt = 180 * self.sc
            self.vx = side * 90 * self.sc
            self.vfy = 0.0
            self.set_state("fall", 1e9)

    def platform_changed(self, plats):
        """Called after every window scan while perched: ride along, or fall if it's gone."""
        if self.platform is None:
            return
        pid = self.platform["wid"]
        cand = [p for p in plats if p["wid"] == pid and p["left"] - 5 <= self.fx <= p["right"] + 5]
        if not cand:
            return self.leave_platform(fall=True)
        new = min(cand, key=lambda p: abs(p["top"] - self.platform["top"]))
        dy = new["top"] - self.platform["top"]
        if abs(dy) > 120 * self.sc:
            return self.leave_platform(fall=True)
        dl, dr = new["left"] - self.platform["left"], new["right"] - self.platform["right"]
        if abs(dl - dr) < 3:
            self.fx += dl
        self.platform = new
        self.fy = new["top"]
        m = 34 * self.sc
        if not new["left"] + m <= self.fx <= new["right"] - m:
            self.fx = clamp(self.fx, new["left"] + m, new["right"] - m)

    def start_hunt(self, cr):
        self.interrupt()
        cr.hunter = self
        self.set_state("hunt", 22, cr=cr)
        if cr.kind == "butterfly":
            self.say(self.line("butterfly"))
        else:
            self.spawn("ex")

    def watch_bird(self, cr):
        self.interrupt()
        cr.watched = True
        self.set_state("watch_bird", 6, cr=cr)
        self.say(self.line("bird"))

    # ---- user-facing interactions ---------------------------------------------------------------
    def seek_user(self, reason="visit", silent=False, text=None, after=None, tid=None, durs=None):
        if self.app.working and reason != "reminder" and self.app.house is None:
            # 工作模式: stay in the corner and say it there (only timed reminders still come running)
            if text:
                parts = [text] + list(after or [])
                ds = list(durs or []) + [max(6.0, min(16.0, 3.0 + 0.22 * len(x))) for x in parts[len(durs or []):]]
                t = 0.0
                for line, d in zip(parts, ds):
                    self.say(line, d, t, sticky=True)
                    t += d + 0.3
                self.face_to(QCursor.pos().x())
            return
        if self.app.house is not None:
            self.app.house.forward_seek(self.kind, reason, text, after, tid)
            return
        if self.state in ("dragged", "fall"):
            return
        self.seek_tid = tid
        self.interrupt()
        if self.state == "sleep" and not silent and reason not in ("msg", "reminder"):
            self.say(self.line("wake"))
        if self.platform is not None:
            self.leave_platform()
        self.set_state("seek", 16, reason=reason, silent=silent, text=text, after=after or [], durs=durs)
        if reason in ("msg", "reminder", "todo") and text:
            self.say(text, 3.0, sticky=bool(durs))

    def seek_spot(self):
        cur = QCursor.pos()
        sc = self.sc
        side = 1 if cur.x() >= self.fx else -1
        tx = cur.x() - side * 34 * sc
        ty = cur.y() + 78 * sc if self.app.mode == "full" else self.app.floor_bounds_for(self.area, 46 * sc)[3]
        return tx, ty, cur

    def pet(self):
        if self.state in ("dragged", "fall", "pounce", "hunt_pounce", "climb_jump", "box_jump"):
            return
        if self.app.update_clicked(self):                       # "新版本 … 点我更新"
            return
        hub = getattr(self.app, "linkhub", None)
        if hub is not None and hub.cat_clicked(self):        # a friend's message waiting / "reply?" prompt
            return
        now = time.monotonic()
        if self.state == "hiding" or (self.state == "boxed" and self.data.get("hide")):
            self.come_out(True)                                 # found it!
            return
        if now < self.annoyed_until:
            return
        self.clicks = [t for t in self.clicks if now - t < 4] + [now]
        if self.state in ("present", "seek") and self.data.get("reason") == "todo" and len(self.clicks) == 1:
            self.app.todo_show(getattr(self, "seek_tid", None))
        if self.state == "sleep":
            self.set_state("yawn", 1.5)
            self.say(self.line("wake"))
            return
        n = len(self.clicks)
        if n >= 9:
            self.clicks = []
            self.annoyed_until = now + 2.5
            self.interrupt()
            self.stats["mood"] = max(0.0, self.stats["mood"] - 4)
            away = -1 if QCursor.pos().x() > self.fx else 1
            self.set_state("annoyed", 1.8, to=(self.fx + away * 260 * self.sc, self.fy))
            self.say(self.line("annoyed"))
            self.spawn("drop")
            return
        self.stats["mood"] = min(100.0, self.stats["mood"] + 5)
        self.app.add_aff(self, 1)
        self.spawn("heart", 1 if self.state in ("pet", "belly") else 2)
        if n == 1:
            self.app.play_sound("purr", self)
        if self.state in ("eat", "watch_eat", "boxed"):
            return
        if self.state == "belly":
            self.timer = max(self.timer, 2.5)
            return
        if n >= 5 and self.stats["mood"] > 55 and self.app.level(self) >= 2 and random.random() < 0.6:
            self.interrupt()
            self.set_state("belly", 4.0)
            self.say(self.line("belly"))
            return
        if self.state != "pet":
            if self.state == "present":
                self.say(random.choice(["嘿嘿～", "就知道你会摸我", "呼噜～"]))
            else:
                self.say(self.line("pet"))
            self.interrupt()
        self.set_state("pet", 1.8)

    def feed(self, kind=None):
        """A meal (干粮 / 湿粮 / 罐头…) or, for a treat kind, a snack. Each cat has favourites."""
        from .house_cats import FOODS, TREATS, LINES as CARE, TREAT_LIMIT, taste
        if self.state in ("dragged", "fall"):
            return
        if kind in TREATS:
            return self.give_treat(kind)
        kind = kind if kind in FOODS else self.app.default_food()
        self.interrupt()
        if self.platform is not None:
            self.leave_platform()
            return
        if self.stats["hunger"] < 15:
            self.idle(2, 3)
            self.say(self.line("not_hungry"))
            return
        like = taste(self, kind)
        if like == "meh" and random.random() < 0.6:
            self.set_state("eat", 2.5, amount=0.35, kind=kind, like=like)   # a few bites, then walks off
            self.say(random.choice(CARE["meh"]))
        else:
            self.set_state("eat", 6 if like != "love" else 7, amount=1.0, kind=kind, like=like)
            self.say(random.choice(CARE["love"]) if like == "love" else self.line("eat_start"))
        self.app.play_sound("eat", self)
        self.app.add_aff(self, 3 if like == "love" else 2)

    def treats_today(self):
        rec = self.app.cfg.setdefault("treats", {}).get(self.kind)
        today = time.strftime("%Y-%m-%d")
        return rec[1] if isinstance(rec, list) and len(rec) == 2 and rec[0] == today else 0

    def give_treat(self, kind):
        from .house_cats import LINES as CARE, TREAT_LIMIT, taste
        self.interrupt()
        if self.platform is not None:
            self.leave_platform()
        n = self.treats_today()
        if n >= TREAT_LIMIT:
            self.set_state("annoyed", 1.6, to=(self.fx, self.fy))
            self.say(random.choice(CARE["treat_tired"]))
            return
        self.app.cfg["treats"][self.kind] = [time.strftime("%Y-%m-%d"), n + 1]
        love = taste(self, kind) == "love"
        s = self.stats
        s["mood"] = min(100.0, s["mood"] + (12 if love else 7))
        s["hunger"] = max(0.0, s["hunger"] - 6)
        self.app.add_aff(self, 2 if love else 1)
        self.set_state("eat", 3.5 if kind != "stick" else 5.0, amount=0.0, kind=kind, like="love" if love else "ok",
                       treat=True)
        self.say(random.choice(CARE["treat_love" if love else "treat_ok"]))
        self.spawn("heart", 3 if love else 1)
        self.app.play_sound("eat", self)

    def toggle_sleep(self):
        if self.state == "sleep":
            self.set_state("yawn", 1.5)
            self.say("醒啦～")
        else:
            self.go_sleep()

    def go_run(self):
        self.interrupt()
        if self.platform is not None:
            return self.leave_platform()
        self.set_state("run", 6, to=self.random_spot(400, 900))

    def come_to(self, tx, ty):
        self.interrupt()
        if self.state == "sleep":
            self.say("来了来了…")
        if self.platform is not None:
            self.leave_platform()
        self.set_state("goto", 15, to=(tx, ty))

    def play(self, until=None, line=True, kind=None):
        """Chase the mouse / laser / wand. until=None: keep playing (in bouts) until the toy is put away."""
        self.interrupt()
        if self.platform is not None:
            self.leave_platform()
        dur = 1e9 if until is None else max(0.5, until - time.monotonic())
        self.set_state("play", dur, cooldown=random.uniform(0.2, 0.8),
                       bout=random.uniform(18, 40) if until is None else 1e9)
        if line and random.random() < 0.6:
            self.say(self.line(kind or "play"))

    # ---- mouse ---------------------------------------------------------------------------------------
    def mousePressEvent(self, e):
        if e.button() == Qt.LeftButton:
            g = e.globalPosition()
            self.press = {"x0": g.x(), "y0": g.y(), "drag": False, "hist": []}
        elif e.button() == Qt.RightButton:
            self.app.show_menu(self, e.globalPosition().toPoint())

    def mouseDoubleClickEvent(self, e):
        self.mousePressEvent(e)

    def mouseMoveEvent(self, e):
        if self.press is None or not (e.buttons() & Qt.LeftButton):
            return
        g = e.globalPosition()
        self.drag_to(g.x(), g.y())

    def drag_to(self, gx, gy):
        d = self.press
        if not d["drag"]:
            if abs(gx - d["x0"]) + abs(gy - d["y0"]) < 6:
                return
            d["drag"] = True
            self.interrupt()
            stalker, self.reserved_by = self.reserved_by, None
            if stalker is not None:
                stalker.interrupt()
                stalker.idle()
            self.platform = None
            self.airborne = False
            self.set_state("dragged", 1e9)
            self.setCursor(Qt.ClosedHandCursor)
            self.say(self.line("dragged"))
            self.raise_()
        sc = self.sc
        self.area = self.app.area_for_point(gx, gy)
        xmin, xmax, ymin, ymax = self.floor_bounds()
        paw_y = gy + (GROUND - 10) * sc
        self.fx = gx
        self.fy = clamp(paw_y, ymin, ymax)
        self.alt = min(self.fy - paw_y, self.max_alt())
        now = time.monotonic()
        d["hist"] = (d["hist"] + [(now, gx, gy)])[-6:]
        h = d["hist"]
        if len(h) >= 2 and h[-1][0] - h[0][0] > 1e-3:
            self.drag_vx = (h[-1][1] - h[0][1]) / (h[-1][0] - h[0][0])
        self.place()

    def mouseReleaseEvent(self, e):
        if e.button() == Qt.LeftButton:
            self.release_drag()

    def release_drag(self):
        d, self.press = self.press, None
        self.setCursor(Qt.OpenHandCursor)
        if d is None:
            return
        if not d["drag"]:
            self.pet()
            return
        sc = self.sc
        vx = vy = 0.0
        h = d["hist"]
        if len(h) >= 2 and h[-1][0] - h[0][0] > 1e-3:
            dt = h[-1][0] - h[0][0]
            vx = (h[-1][1] - h[0][1]) / dt
            vy = (h[-1][2] - h[0][2]) / dt
        if time.monotonic() - (h[-1][0] if h else 0) > 0.12:
            vx = vy = 0.0
        lim = 1600 * sc
        self.vx = clamp(vx, -lim, lim)
        if self.app.mode == "full":
            self.vfy = clamp(vy * 0.3, -500 * sc, 500 * sc)
            self.valt = max(170 * sc, clamp(-vy * 0.6, -lim, lim))
        else:
            self.vfy = 0.0
            self.valt = clamp(-vy, -lim, lim)
        self.alt = max(0.0, self.alt)
        if abs(self.vx) > 40:
            self.facing = 1 if self.vx > 0 else -1
        self.drag_vx = 0.0
        self.airborne = True
        self.set_state("fall", 1e9)
        desk = getattr(self.app, "desk", None)
        if desk is not None and desk.active() and desk.duty_cat() is self:
            desk.move_to(self, self.fx)                  # put the cat on duty somewhere else: the desk moves too
        # dropped onto a window top? perch there
        if self.app.cfg["toys"]["windows"]:
            paw_y = self.fy - self.alt
            for plat in self.app.platforms:
                if plat["left"] + 30 * sc <= self.fx <= plat["right"] - 30 * sc and \
                        plat["top"] - 12 * sc <= paw_y <= plat["top"] + 30 * sc and abs(vx) + abs(vy) < 900 * sc:
                    self.airborne = False
                    self.alt = self.valt = self.vx = self.vfy = 0.0
                    self.platform = plat
                    self.fy = plat["top"]
                    self.set_state("land", 0.9)
                    self.say(self.line("perch"))
                    break

    # ---- physics ------------------------------------------------------------------------------------
    def jump(self, power, vx=0.0, vfy=0.0):
        self.airborne = True
        self.valt = power * self.sc
        self.vx = vx
        self.vfy = vfy if self.app.mode == "full" else 0.0

    def physics(self, dt, bounce=False):
        sc = self.sc
        xmin, xmax, ymin, ymax = self.floor_bounds()
        self.fx += self.vx * dt
        self.fy += self.vfy * dt
        if not xmin <= self.fx <= xmax:
            self.fx = clamp(self.fx, xmin, xmax)
            self.vx *= -0.5
            if abs(self.vx) > 1:
                self.facing = 1 if self.vx > 0 else -1
        if not ymin <= self.fy <= ymax:
            self.fy = clamp(self.fy, ymin, ymax)
            self.vfy = 0.0
        self.alt += self.valt * dt
        self.valt -= 1500 * sc * dt
        top = self.max_alt()
        if self.alt > top:                      # bonk on the top edge of the screen and drop back
            self.alt = top
            if self.valt > 0:
                self.valt = -self.valt * 0.25
                if self.state in ("fall", "dragged") and random.random() < 0.5:
                    self.say(random.choice(["哎哟！", "撞到头了…", "喵！"]), 1.0)
        if self.alt <= 0:
            self.alt = 0.0
            if bounce and self.valt < -700 * sc:
                self.valt = -self.valt * 0.33
                self.vx *= 0.6
                self.vfy *= 0.5
                self.say("喵呜！", 1.0)
            else:
                self.valt = self.vx = self.vfy = 0.0
                self.airborne = False
                return True
        return False

    # ---- per-tick logic --------------------------------------------------------------------------------
    def update_logic(self, dt):
        now = time.monotonic()
        s = self.stats
        st = self.state
        s["hunger"] = min(100.0, s["hunger"] + dt * HUNGER_RATE)
        if st == "sleep":
            s["energy"] = min(100.0, s["energy"] + dt * 0.6)
        else:
            busy = st in ("run", "chase", "flee", "play", "annoyed", "spar", "toy", "hunt")
            night = 1.6 if self.app.night_now() else 1.0
            s["energy"] = max(0.0, s["energy"] - dt * (0.03 * night + (0.15 if busy else 0)))
        s["mood"] += ((35 if s["hunger"] > 80 else 55) - s["mood"]) * dt * 0.002
        if self.pending:
            due = [x for x in self.pending if x[0] <= now]
            self.pending = [x for x in self.pending if x[0] > now]
            b = self.bubble
            if due and b and b.get("sticky") and b["until"] > now:
                # still reading the friend's message (mouse on it): what comes next waits
                self.pending += [(b["until"] + 0.3,) + tuple(x[1:]) for x in due]
                due = []
            for x in due:
                self.say(x[1], x[2], 0.0, x[3] if len(x) > 3 else False)
        b = self.bubble
        if b and b["until"] < now + 0.3 and b.get("sticky") and self.isVisible() and \
                self.geometry().contains(QCursor.pos()):
            b["until"] = now + 0.6                  # the mouse is on it: keep reading
        if self.bubble and self.bubble["until"] < now:
            self.bubble = None
        self.st_t += dt
        self.timer -= dt
        if st != "dragged":
            if self.press is not None and self.press.get("drag"):
                self.press = None
            if self.alt < 0:
                self.alt = 0.0
        if self.airborne and st not in SELF_PHYSICS:
            landed = self.physics(dt, bounce=True)
            self.set_pose("land" if landed else "jump")
            return
        handler = getattr(self, "st_" + st, None)
        pose = handler(dt) if handler else self.st_idle(dt)
        if pose:
            self.set_pose(pose)

    def timeout(self):
        if self.timer <= 0:
            self.decide()
            return True
        return False

    # solo states
    def st_idle(self, dt):
        if random.random() < dt * 0.12:
            o = self.app.other(self)
            if self.same_area(o) and random.random() < 0.6:
                self.face_to(o.fx)
            else:
                self.face_to(QCursor.pos().x())
        self.timeout()
        return "sit"

    def st_loaf(self, dt):
        self.timeout()
        return "loaf"

    def st_stand(self, dt):
        if not self.data.get("turned") and self.st_t > 1.0 and random.random() < dt:
            self.data["turned"] = True
            self.facing *= -1
        self.timeout()
        return "stand"

    def st_walk(self, dt):
        rem = self.step_toward(*self.data["to"], self.walk_v * self.data.get("k", 1.0), dt)
        if rem < 2:
            r = random.random()
            if r < 0.25:
                self.set_state("walk", 12, to=self.random_spot())
            elif r < 0.45:
                self.set_state("stand", random.uniform(1.5, 3))
            else:
                self.idle(2, 6)
                if self.platform is not None and random.random() < 0.3:
                    self.say(self.line("perch"))
        else:
            self.timeout()
        return "walk"

    # 键盘值班 (desk_duty.py)
    def st_duty_go(self, dt):
        desk = self.app.desk
        if not desk.active():
            self.idle(1, 3)
            return "sit"
        x, y = desk.station(self)
        rem = self.step_toward(x, y, self.walk_v * (1.6 if abs(x - self.fx) > 400 * self.sc else 1.0), dt)
        if rem < 2:
            self.set_state("duty", 1e9)
            return "kb_rest"
        if self.timer <= 0:                                # still not there: keep going
            self.timer = 40
        return "walk"

    def st_duty(self, dt):
        desk = self.app.desk
        if not desk.active() or desk.duty_cat() is not self:
            self.idle(1, 3)
            return "sit"
        x, y = desk.station(self)
        if abs(x - self.fx) > 6 * self.sc or abs(y - self.fy) > 6 * self.sc:
            self.set_state("duty_go", 40)
            return "walk"
        return desk.pose_for(self)

    def st_duty_relieve(self, dt):
        """Coming to take over: walk up beside the desk, then press foreheads with the cat on duty."""
        desk = self.app.desk
        o = desk.duty_cat()
        if not desk.active() or o is self or o.state != "duty":
            self.idle(1, 3)
            return "sit"
        x, y = desk.station(self)
        side = 1 if self.fx >= x else -1
        rem = self.step_toward(x + side * 57 * self.sc, y, self.walk_v * 1.3, dt)
        if rem < 2:
            self.face_to(x)
            o.interrupt()
            o.facing = side
            o.set_state("duty_push", 2.6, o=self)
            self.set_state("duty_push", 2.6, o=o, takeover=True)
            self.say(random.choice(["换班啦～", "到我啦！", "你去歇会儿～", "交给我吧！"]))
            return "headpush"
        if self.timer <= 0:
            self.idle(1, 3)
        return "walk"

    def st_duty_push(self, dt):
        o = self.data.get("o")
        if o is not None:
            self.face_to(o.fx)
        if self.timer <= 0:
            if self.data.get("takeover"):
                self.app.desk.set_duty(self)
                self.set_state("duty_go", 40)
                return "walk"
            self.say(random.choice(["下班咯～", "辛苦啦～", "去溜达溜达～"]), delay=0.4)
            self.set_state("walk", 12, to=self.random_spot(200, 500))
            return "walk"
        return "headpush"

    def st_run(self, dt):
        rem = self.step_toward(*self.data["to"], self.run_v, dt)
        if rem < 3 or self.timer <= 0:
            self.idle(2, 4)
            if random.random() < 0.4:
                self.say("呼～", 1.2)
        return "run"

    def st_annoyed(self, dt):
        self.step_toward(*self.data["to"], self.run_v, dt)
        if self.timer <= 0:
            self.idle(2, 4)
            self.say("哼！", 1.2)
            self.spawn("drop")
        return "annoyed"

    def st_groom(self, dt):
        self.timeout()
        return "groom"

    def st_yawn(self, dt):
        if self.timer <= 0:
            self.idle(2, 4)
        return "yawn"

    def st_stretch(self, dt):
        if self.timer <= 0:
            if random.random() < 0.5:
                self.set_state("walk", 12, to=self.random_spot())
            else:
                self.idle(2, 4)
        return "stretch"

    def st_belly(self, dt):
        self.fx_t += dt
        if self.fx_t > 1.2:
            self.fx_t = 0
            if random.random() < 0.5:
                self.spawn("heart")
        if self.timer <= 0:
            self.idle(2, 4)
        return "belly"

    def st_beg(self, dt):
        self.timeout()
        return "beg"

    def st_pant(self, dt):
        self.fx_t += dt
        if self.fx_t > 1.5:
            self.fx_t = 0
            self.spawn("drop")
        if self.timer <= 0:
            self.idle()
        return "pant"

    def st_sleep(self, dt):
        self.fx_t += dt
        if self.fx_t > 1.4:
            self.fx_t = 0
            self.spawn("z")
        if self.timer <= 0:
            if self.stats["energy"] < 45 or (self.app.quiet and random.random() < 0.5):
                self.timer = random.uniform(10, 20)
            else:
                self.set_state("yawn", 1.5)
        return "sleep"

    def st_eat(self, dt):
        s = self.stats
        amount = self.data.get("amount", 1.0)
        s["hunger"] = max(0.0, s["hunger"] - dt * 20 * amount)
        if self.timer <= 0:
            like = self.data.get("like", "ok")
            if self.data.get("treat"):
                self.set_state("happy", 1.5)
                return "eat"
            if amount < 0.5:                                     # didn't like it much
                s["mood"] = max(0.0, s["mood"] - 3)
                self.set_state("walk", 6, to=self.random_spot(80, 220))
                return "eat"
            s["hunger"] = min(s["hunger"], 5.0)
            s["mood"] = min(100.0, s["mood"] + (14 if like == "love" else 8))
            self.set_state("happy", 2.0)
            self.say(self.line("eat_done"))
            self.spawn("heart", 4 if like == "love" else 2)
            self.spawn("sparkle", 3)
        return "eat"

    def st_pet(self, dt):
        self.fx_t += dt
        if self.fx_t > 0.8:
            self.fx_t = 0
            self.spawn("heart")
        if self.timer <= 0:
            self.idle()
        return "happy"

    def st_happy(self, dt):
        if self.timer <= 0:
            self.idle()
        return "happy"

    def st_land(self, dt):
        if self.timer <= 0:
            self.idle()
        return "land"

    def st_alarm(self, dt):
        if self.timer <= 0:
            self.idle()
        return "arch"

    def st_dragged(self, dt):
        target = clamp(self.drag_vx * 0.035, -38.0, 38.0)
        self.swing_v += ((target - self.swing) * 70 - self.swing_v * 7) * dt
        self.swing += self.swing_v * dt
        self.drag_vx *= 0.85
        return "dangle"

    def st_fall(self, dt):
        if self.physics(dt, bounce=True):
            self.swing = self.swing_v = 0.0
            self.set_state("land", 0.9)
            self.say(self.line("land"))
            self.app.play_sound("mew")
            return "land"
        return "jump" if abs(self.vx) > 150 * self.sc else "dangle"

    def st_goto(self, dt):
        tx, ty = self.data["to"]
        d = math.hypot(tx - self.fx, ty - self.fy)
        fast = d > 160 * self.sc
        rem = self.step_toward(tx, ty, self.run_v if fast else self.walk_v * 1.7, dt)
        if rem < 4:
            self.face_to(QCursor.pos().x())
            self.idle(3, 6)
            self.say(random.choice(["喵？", "来啦～", "叫我？"]))
            return "sit"
        self.timeout()
        return "run" if fast else "walk"

    def st_play(self, dt):
        sc = self.sc
        if self.airborne:
            self.physics(dt)
            return "jump"
        if self.st_t > self.data.get("bout", 1e9) or (self.timer > 1e8 and self.stats["energy"] < 10):
            # long play session: take a breather, the director brings the cat back later
            tired = self.stats["energy"] < 35
            self.play_rest_until = time.monotonic() + random.uniform(6, 14) * (2 if tired else 1)
            self.set_state("loaf" if tired else "happy", random.uniform(4, 8) if tired else 1.6)
            if random.random() < 0.6:
                self.say(self.line("tired" if tired else "play_rest"))
            self.app.add_aff(self, 1)
            return "loaf" if tired else "happy"
        if self.timer <= 0:
            self.set_state("happy", 2)
            self.stats["mood"] = min(100.0, self.stats["mood"] + 12)
            self.say(self.line("play_done"))
            self.spawn("sparkle", 3)
            self.app.add_aff(self, 3)
            return "happy"
        target = self.app.toy_target()
        if target is None:
            cur = QCursor.pos()
            target = (cur.x(), cur.y())
        tx = target[0]
        ty = target[1] + 70 * sc if self.app.mode == "full" else self.floor_bounds()[3]
        d = math.hypot(tx - self.fx, ty - self.fy)
        self.data["cooldown"] = self.data.get("cooldown", 0) - dt
        if d > 50 * sc:
            fast = d > 160 * sc
            self.step_toward(tx, ty, (190 if fast else 85) * sc, dt)
            return "run" if fast else "walk"
        self.face_to(target[0])
        near_floor = self.app.mode == "full" or self.area.bottom() - target[1] < 300 * sc
        if self.data["cooldown"] <= 0 and near_floor:
            self.data["cooldown"] = random.uniform(0.9, 1.8)
            self.jump(470, (target[0] - self.fx) * 2.2)
            if random.random() < 0.3:
                self.say(random.choice(["抓！", "喵！", "嘿！"]), 0.8)
            return "jump"
        return "crouch"

    def st_seek(self, dt):
        sc = self.sc
        tx, ty, cur = self.seek_spot()
        d = math.hypot(tx - self.fx, ty - self.fy)
        fast = d > 320 * sc
        rem = self.step_toward(tx, ty, self.run_v if fast else self.walk_v * 1.8, dt)
        if rem < 6:
            self.face_to(cur.x())
            reason, text = self.data.get("reason"), self.data.get("text")
            key = {"beg": "beg", "remind": "remind", "return": "return", "user_idle": "user_idle",
                   "reminder": "remind"}.get(reason, "seek")
            durs = self.data.get("durs")
            if durs:
                # a friend's message: long bubbles, one after another, held while the mouse is on the cat
                t = 0.0
                for line, d in zip([text] + list(self.data.get("after") or []), durs):
                    self.say(line, d, t, sticky=True)
                    t += d + 0.3
                if reason == "msg":
                    self.spawn("mail")
                self.set_state("present", t + 2.0, reason=reason)
                return "sit"
            if text:
                self.say(text, 5.0)
            elif not self.data.get("silent"):
                self.say(self.line(key))
            if reason == "msg":
                self.spawn("mail")
            for i, line in enumerate(self.data.get("after") or []):
                self.say(line, 4.0, 3.2 + 4.2 * i)
            if self.data.get("after"):
                self.set_state("present", 7.5 + 4.2 * len(self.data["after"]), reason=reason)
                return "sit"
            self.set_state("present", 7.5 if text else 6.5, reason=reason)
            return "beg" if reason == "beg" else "sit"
        if self.timer <= 0:
            self.idle()
        return "run" if fast else "walk"

    def st_present(self, dt):
        cur = QCursor.pos()
        if self.bubble and self.bubble.get("sticky") and self.geometry().contains(cur):
            self.timer = max(self.timer, 1.5)        # reading a friend's message: stay put
        self.face_to(cur.x())
        reason = self.data.get("reason")
        hx, hy = self.head_screen()
        if (self.st_t > 1.0 and abs(cur.x() - hx) < 110 * self.sc and -140 * self.sc < cur.y() - hy < 30 * self.sc
                and random.random() < dt * 0.6):
            self.data["swat_until"] = self.st_t + 0.9
            if random.random() < 0.5:
                self.say(random.choice(["抓！", "嘿！", "喵！"]), 0.8)
        if self.timer <= 0:
            if reason == "user_idle":
                self.go_sleep()
                return "sleep"
            if reason in ("visit", "beg") and random.random() < 0.8:
                self.say(self.line("ignored"))
            self.set_state("walk", 12, to=self.random_spot(200, 500))
            return "walk"
        if self.st_t < self.data.get("swat_until", -1):
            return "swat"
        return "beg" if reason == "beg" else "sit"

    # toys / box / platform / critter states
    def st_toy(self, dt):
        ball = self.app.yarn
        sc = self.sc
        if ball is None or not ball.alive:
            self.idle()
            return "sit"
        if self.airborne:
            self.physics(dt)
            return "jump"
        self.data["cool"] -= dt
        side = 1 if ball.fx >= self.fx else -1
        tx, ty = ball.fx - side * 26 * sc, ball.fy
        d = math.hypot(ball.fx - self.fx, ball.fy - self.fy)
        if d < 48 * sc and ball.alt < 26 * sc and self.data["cool"] <= 0:
            self.face_to(ball.fx)
            power = random.uniform(240, 460) * sc
            ball.kick(self.facing * power, random.uniform(120, 330) * sc, random.uniform(-90, 90) * sc)
            self.data["swat_until"] = self.st_t + 0.35
            self.data["cool"] = 0.5
            self.data["n"] += 1
            if random.random() < 0.3:
                self.say(self.line("yarn"))
            if random.random() < 0.15:
                self.jump(260, self.facing * 60 * sc)
        if self.data["n"] >= self.data["goal"] or self.timer <= 0:
            self.set_state("happy", 1.8)
            self.app.add_aff(self, 2)
            return "happy"
        if self.st_t < self.data["swat_until"]:
            return "swat"
        far = d > 150 * sc
        self.step_toward(tx, ty, self.run_v if far else self.walk_v * 2.2, dt)
        return "run" if far else "walk"

    def st_to_box(self, dt):
        box = self.app.box
        if box is None:
            self.idle()
            return "sit"
        if box.occupant is not None and box.occupant is not self:
            self.set_state("box_envy", 9, to=None)
            return "sit"
        sc = self.sc
        side = 1 if self.fx >= box.fx else -1
        tx, ty = box.fx + side * 95 * sc, box.fy
        rem = self.step_toward(tx, ty, self.walk_v * 1.8, dt)
        if rem < 4:
            self.face_to(box.fx)
            T = 2 * 420 * sc / (1500 * sc)
            self.jump(420, (box.fx - self.fx) / T, (box.fy - self.fy) / T)
            box.occupant = self
            self.set_state("box_jump", 3)
            self.app.restack(force=True)
            return "jump"
        if self.timer <= 0:
            self.idle()
        return "walk"

    def st_box_jump(self, dt):
        box = self.app.box
        if box is None:
            self.physics(dt)
            if not self.airborne:
                self.idle()
            return "jump"
        if self.physics(dt):
            self.fx, self.fy = box.fx, box.fy
            if self.hide_info is not None:                     # hide and seek: tucked down in the box
                self.set_state("boxed", random.uniform(180, 300), hide=True)
                self.hidden_now()
                return "loaf"
            self.set_state("boxed", random.uniform(18, 50))
            self.say(self.line("box_in"))
            return "sit"
        return "jump"

    def st_boxed(self, dt):
        box = self.app.box
        if box is None or box.occupant is not self:
            self.idle()
            return "sit"
        self.fx, self.fy = box.fx, box.fy
        self.area = box.area
        if self.data.get("hide"):
            if self.timer <= 0:
                self.come_out(False)
                return "sit"
            return "sit" if self.peeking() else "loaf"
        if random.random() < dt * 0.25:
            self.facing *= -1
        if self.timer <= 0:
            self.leave_box()
        return "loaf" if self.st_t > 8 and int(self.st_t / 8) % 2 else "sit"

    # ---- 躲猫猫 on the desktop: in the cardboard box or squeezed against the screen edge ----------------
    def start_hide(self, game=False):
        if self.state in ("dragged", "fall", "boxed", "box_jump", "hiding", "hide_go") or self.airborne:
            return False
        if self.platform is not None:
            self.leave_platform()
            return False
        self.interrupt()
        app = self.app
        self.hide_info = {"game": game, "t0": time.monotonic()}
        if game:
            self.say(random.choice(["我去躲啦，不许偷看！", "数到十哦～", "嘿嘿，找不到我的"]), 2.2)
        box = app.box
        if box is not None and box.occupant is None and box.area == self.area and random.random() < 0.5:
            self.set_state("to_box", 16)
            return True
        xmin, xmax, ymin, ymax = app.floor_bounds_for(self.area, 46 * self.sc)
        cur = QCursor.pos()
        side = -1 if abs(cur.x() - xmin) > abs(cur.x() - xmax) else 1      # the edge away from the mouse
        self.set_state("hide_go", 30, side=side, to=(xmin if side < 0 else xmax, ymax))
        return True

    def st_hide_go(self, dt):
        rem = self.step_toward(*self.data["to"], self.run_v * 0.75, dt)
        if rem < 3:
            self.set_state("hiding", random.uniform(180, 300), side=self.data["side"], base=self.fx)
            self.hidden_now()
            return "loaf"
        if self.timer <= 0:
            self.hide_info = None
            self.idle()
        return "run"

    def hidden_now(self):
        info = self.hide_info or {}
        if info.get("game"):
            o = self.app.other(self)
            if o is not None and o.isVisible():
                o.say("%s藏好啦，快去找它～" % self.name, 3.0, 0.4)

    def peeking(self):
        """Now and then a peek out of the hiding place (more often after a minute of a game)."""
        info = self.hide_info or {}
        t = self.st_t
        every = 7.0 if (info.get("game") and t > 60) else 12.0
        return t > 2.0 and (t - 2.0) % every < 1.4

    def st_hiding(self, dt):
        d, sc = self.data, self.sc
        side = d["side"]
        peek = self.peeking()
        target = d["base"] + side * (32 if peek else 80) * sc       # mostly off the screen edge
        self.fx += (target - self.fx) * min(1.0, dt * (5 if peek else 3))
        self.facing = -side
        if self.timer <= 0:
            self.come_out(False)
        return "sit" if peek else "loaf"

    def come_out(self, found):
        """Out of the hiding place: found (you clicked it) or bored of waiting."""
        info = self.hide_info or {}
        self.hide_info = None
        game = info.get("game")
        if self.state in ("boxed", "box_jump"):
            self.leave_box()
        elif self.state == "hiding":
            side = self.data["side"]
            xmin, xmax, ymin, ymax = self.floor_bounds()
            self.set_state("walk", 5, to=(min(max(self.data["base"] - side * 70 * self.sc, xmin), xmax), self.fy),
                           k=1.4)
        s = self.stats
        if found:
            secs = time.monotonic() - info.get("t0", time.monotonic())
            s["mood"] = min(100.0, s["mood"] + (12 if game else 8))
            self.app.add_aff(self, 3 if game else 2)
            self.say(random.choice(["被你发现啦！", "喵！你怎么知道我在这", "嘿嘿，被抓到了", "喵呜～找到我了"])
                     + (("（%d 秒）" % secs) if game else ""), 2.6)
            self.spawn("heart", 3)
            self.app.play_sound("meow", self)
        else:
            self.say(random.choice(["都没人来找我……", "（伸了个懒腰）", "喵～睡了一觉才出来"]), 2.4)

    def st_box_envy(self, dt):
        box = self.app.box
        if box is None or box.occupant is None:
            if box is not None:
                self.set_state("to_box", 10)
            else:
                self.idle()
            return "sit"
        occ = box.occupant
        sc = self.sc
        side = 1 if self.fx >= box.fx else -1
        rem = self.step_toward(box.fx + side * 105 * sc, box.fy, self.walk_v * 1.6, dt)
        if rem < 4:
            self.face_to(box.fx)
            if not self.data.get("asked"):
                self.data["asked"] = True
                self.say(self.line("box_envy"))
                if random.random() < 0.45:
                    occ.say(occ.line("box_yield"), delay=1.2)
                    self.data["yield_at"] = self.st_t + 2.4
                else:
                    occ.say(occ.line("box_no"), delay=1.2)
            if self.data.get("yield_at") and self.st_t > self.data["yield_at"]:
                occ.leave_box()
                self.set_state("to_box", 10)
                return "sit"
            if self.timer <= 0:
                self.idle()
            return "beg"
        return "walk"

    def st_climb(self, dt):
        plat, sc = self.data["plat"], self.sc
        live = [p for p in self.app.platforms if p["wid"] == plat["wid"]]
        if not live:
            self.idle()
            return "sit"
        plat = min(live, key=lambda p: abs(p["top"] - plat["top"]))
        self.data["plat"] = plat
        tx = clamp(self.data["tx"], plat["left"] + 50 * sc, plat["right"] - 50 * sc)
        rem = self.step_toward(tx, self.fy, self.walk_v * 1.8, dt)
        if rem < 3:
            h = self.fy - plat["top"]
            if h < 40 * sc or h > 460 * sc:
                self.idle()
                return "sit"
            g = 1500 * sc
            v = math.sqrt(2 * g * (h + 28 * sc))
            self.airborne = True
            self.valt = v
            self.vx = self.facing * 20 * sc
            self.vfy = 0.0
            self.set_state("climb_jump", 3, plat=plat, h=h)
            return "jump"
        if self.timer <= 0:
            self.idle()
        return "walk"

    def st_climb_jump(self, dt):
        sc = self.sc
        h, plat = self.data["h"], self.data["plat"]
        self.fx += self.vx * dt
        self.alt += self.valt * dt
        self.valt -= 1500 * sc * dt
        if self.valt < 0 and self.alt <= h and self.alt > 0:
            self.platform = plat
            self.fy = plat["top"]
            self.alt = self.valt = self.vx = 0.0
            self.airborne = False
            self.set_state("land", 0.6)
            if random.random() < 0.6:
                self.say(self.line("perch"), delay=0.5)
            return "land"
        if self.alt <= 0:
            self.alt = self.valt = self.vx = 0.0
            self.airborne = False
            self.idle()
            return "land"
        return "jump"

    def st_hunt(self, dt):
        cr = self.data["cr"]
        sc = self.sc
        if not cr.alive or not cr.catchable():
            self.idle(2, 3)
            if cr.alive:
                self.say(self.line("bug_miss"))
            return "sit"
        tx, ty = cr.floor_target()
        d = math.hypot(tx - self.fx, ty - self.fy)
        if d > 300 * sc:
            self.step_toward(tx, ty, self.walk_v * 1.8, dt)
            pose = "walk"
        elif d > 120 * sc:
            self.step_toward(tx, ty, self.walk_v * 0.6, dt)
            pose = "crouch"
        else:
            self.face_to(cr.x_)
            self.set_state("hunt_wiggle", random.uniform(0.7, 1.3), cr=cr)
            return "crouch"
        if self.timer <= 0:
            cr.hunter = None
            self.idle()
        return pose

    def st_hunt_wiggle(self, dt):
        cr = self.data["cr"]
        self.face_to(cr.x_)
        if not cr.alive:
            self.idle()
            return "sit"
        if self.timer <= 0:
            tx, ty = cr.floor_target()
            g, power = 1500 * self.sc, 440
            T = 2 * power * self.sc / g
            self.jump(power, (tx - self.fx) / T, (ty - self.fy) / T)
            self.set_state("hunt_pounce", 3, cr=cr)
            return "jump"
        return "crouch"

    def st_hunt_pounce(self, dt):
        cr = self.data["cr"]
        if self.physics(dt):
            cr.hunter = None
            near = cr.alive and math.hypot(cr.x_ - self.fx, cr.y_ - (self.fy - 40 * self.sc)) < 90 * self.sc
            if near and cr.catchable() and cr.caught():
                self.set_state("happy", 2.2)
                self.say(self.line("bug_caught"))
                self.spawn("sparkle", 3)
                self.stats["mood"] = min(100.0, self.stats["mood"] + 6)
            else:
                if cr.alive and cr.state != "leave":
                    cr.flee()
                self.idle(2, 3)
                self.say(self.line("bug_miss"))
            return "land"
        return "jump"

    def st_watch_bird(self, dt):
        cr = self.data["cr"]
        if not cr.alive or self.timer <= 0:
            self.idle()
            return "sit"
        self.face_to(cr.x_)
        if random.random() < dt * 0.12:
            self.app.play_sound("chirp", self)
        if random.random() < dt * 0.3 and abs(cr.x_ - self.fx) < 120 * self.sc:
            self.jump(380, 0)
        return "crouch" if self.st_t % 3 < 1.5 else "sit"

    # social states
    def partner_ok(self):
        o = self.data.get("o")
        return o is not None and o.partner is self and self.partner is o

    def st_wait(self, dt):
        o = self.data.get("o")
        if o is None or o.partner is not self:
            self.partner = None
            self.idle()
            return "sit"
        self.face_to(o.fx)
        if self.timer <= 0:
            self.release_partner()
            self.idle()
        return "sit"

    def st_approach(self, dt):
        o, kind = self.data["o"], self.data["kind"]
        if kind in LINKED and not self.partner_ok():
            self.partner = None
            self.idle()
            return "sit"
        if kind in ("snuggle", "share") and o.state != ("sleep" if kind == "snuggle" else "eat"):
            self.idle()
            return "sit"
        tx, ty = self.social_spot(o, kind)
        d = math.hypot(tx - self.fx, ty - self.fy)
        fast = d > 300 * self.sc
        rem = self.step_toward(tx, ty, self.run_v if fast else self.walk_v * 1.4, dt)
        if rem < 3:
            self.start_interaction(kind)
            return None
        if self.timer <= 0:
            self.release_partner()
            self.idle()
        return "run" if fast else "walk"

    def social_tick(self, pose):
        o = self.data.get("o")
        if o is not None:
            self.face_to(o.fx)
        if self.timer <= 0:
            if self.data.get("lead"):
                self.finish_social()
            else:
                self.partner = None
                self.idle()
        return pose

    def st_greet(self, dt):
        return self.social_tick("greet" if self.st_t < 1.5 else "happy")

    def st_chat(self, dt):
        return self.social_tick("sit")

    def st_nuzzle(self, dt):
        self.fx_t += dt
        if self.fx_t > 0.9:
            self.fx_t = 0
            self.spawn("heart")
        return self.social_tick("nuzzle")

    def st_groom_other(self, dt):
        return self.social_tick("groom_other")

    def st_groomed(self, dt):
        self.fx_t += dt
        if self.fx_t > 1.0:
            self.fx_t = 0
            self.spawn("heart")
        return self.social_tick("happy")

    def st_spar(self, dt):
        if self.airborne:
            self.physics(dt)
            return "jump"
        mine = (int(self.st_t / 0.55) % 2 == 0) == bool(self.data.get("lead"))
        if mine and random.random() < dt * 0.7:
            self.jump(220, self.facing * 25 * self.sc)
        return self.social_tick("swat" if mine else "crouch")

    def st_startled(self, dt):
        if self.airborne:
            self.physics(dt)
        if self.timer <= 0 and not self.airborne:
            o = self.data.get("o")
            self.partner = None
            if o is not None and o.partner is self:
                o.partner = None
                self.start_chase(o)
            else:
                self.idle()
        return "arch"

    def st_stalk(self, dt):
        o = self.data["o"]
        if o.reserved_by is not self or o.state not in STALKABLE or not self.same_area(o):
            if o.reserved_by is self:
                o.reserved_by = None
            self.idle()
            return "sit"
        side = self.data["side"]
        rem = self.step_toward(o.fx + side * 150 * self.sc, o.fy, self.walk_v * 0.55, dt, face=False)
        self.face_to(o.fx)
        if rem < 4:
            self.set_state("wiggle", 1.4, o=o)
        elif self.timer <= 0:
            o.reserved_by = None
            self.idle()
        return "crouch"

    def st_wiggle(self, dt):
        o = self.data["o"]
        self.face_to(o.fx)
        if o.reserved_by is not self:
            self.idle()
            return "sit"
        if self.timer <= 0:
            g = 1500 * self.sc
            power = 430
            T = 2 * power * self.sc / g
            side = 1 if self.fx >= o.fx else -1
            self.jump(power, (o.fx + side * 30 * self.sc - self.fx) / T, (o.fy - self.fy) / T)
            self.set_state("pounce", 3, o=o)
            return "jump"
        return "crouch"

    def st_pounce(self, dt):
        o = self.data["o"]
        if self.physics(dt):
            if o.reserved_by is self and self.dist_to(o) < 110 * self.sc and o.state not in ("dragged", "fall"):
                o.startled_by(self)
            else:
                if o.reserved_by is self:
                    o.reserved_by = None
                self.idle()
                self.say("咦？", 1.2)
                self.spawn("q")
            return "land"
        return "jump"

    def st_chase(self, dt):
        o = self.data["o"]
        sc = self.sc
        if not self.partner_ok():
            self.partner = None
            self.idle()
            return "sit"
        if self.airborne:
            self.physics(dt)
            return "jump"
        if self.data.get("wait", 0) > 0:
            self.data["wait"] -= dt
            self.face_to(o.fx)
            return "crouch"
        self.step_toward(o.fx, o.fy, 185 * sc, dt)
        now = time.monotonic()
        if self.dist_to(o) < 58 * sc and not o.airborne:
            if now < self.data["until"] and random.random() < 0.65:
                self.say(self.line("caught"))
                until = self.data["until"]
                self.set_state("flee", 25, o=o, until=until)
                o.set_state("chase", 25, o=self, lead=True, wait=0.8, until=until)
            else:
                for c in (self, o):
                    c.partner = None
                    c.idle(3, 5)
                self.face_to(o.fx)
                o.face_to(self.fx)
                self.say(self.line("tired"))
                o.say(o.line("tired"), delay=0.6)
                self.spawn("drop")
                o.spawn("drop")
                self.app.social_cool = now + random.uniform(15, 30)
            return "run"
        if now > self.data["until"] + 5:
            self.release_partner()
            self.idle()
        return "run"

    def st_flee(self, dt):
        o = self.data["o"]
        sc = self.sc
        if not self.partner_ok():
            self.partner = None
            self.idle()
            return "sit"
        if self.airborne:
            self.physics(dt)
            return "jump"
        dx, dy = self.fx - o.fx, self.fy - o.fy
        if self.app.mode == "edge":
            dy = 0.0
        want = math.atan2(dy, dx if abs(dx) > 1e-3 else random.choice((-1, 1)))
        ang = self.data.get("ang", want)
        diff = (want - ang + PI) % (2 * PI) - PI
        ang += clamp(diff, -4 * dt, 4 * dt) + (0.6 * math.sin(self.st_t * 2) * dt if self.app.mode == "full" else 0)
        if self.app.mode == "edge":
            ang = 0.0 if math.cos(ang) >= 0 else PI
        self.data["ang"] = ang
        ux, uy = math.cos(ang), math.sin(ang)
        xmin, xmax, ymin, ymax = self.floor_bounds()
        ahead_x, ahead_y = self.fx + ux * 50 * sc, self.fy + uy * 50 * sc
        hit_x = not xmin <= ahead_x <= xmax
        hit_y = self.app.mode == "full" and not ymin <= ahead_y <= ymax
        if hit_x or hit_y:
            if hit_x:
                ang = PI - ang
            if hit_y:
                ang = -ang
            self.data["ang"] = ang
            self.jump(500, math.cos(ang) * 190 * sc, math.sin(ang) * 120 * sc)
            self.face_to(self.fx + math.cos(ang))
            return "jump"
        if random.random() < dt * 0.2:
            self.jump(360, ux * 160 * sc, uy * 100 * sc)
            return "jump"
        self.step_toward(ahead_x, ahead_y, 168 * sc, dt)
        return "run"

    def st_lead(self, dt):
        o = self.data.get("o")
        to = self.data.get("to")
        if to is None or math.hypot(to[0] - self.fx, to[1] - self.fy) < 4:
            self.data["to"] = to = self.random_spot(150, 450)
        self.step_toward(*to, self.walk_v * 1.05, dt)
        if self.timer <= 0 or o is None or o.partner is not self:
            self.partner = None
            self.idle()
        return "walk"

    def st_follow(self, dt):
        o = self.data["o"]
        if not self.partner_ok():
            self.partner = None
            self.idle()
            return "sit"
        tx, ty = o.fx - o.facing * 88 * self.sc, o.fy
        d = math.hypot(tx - self.fx, ty - self.fy)
        if self.timer <= 0:
            self.finish_social()
            return "sit"
        if d > 4:
            speed = min(d * 2.5, self.walk_v * 1.7)
            self.step_toward(tx, ty, speed, dt)
            if speed > 8 * self.sc:
                return "walk"
        self.face_to(o.fx)
        return "sit"

    def st_watch_eat(self, dt):
        o = self.data["o"]
        self.face_to(o.fx)
        if o.state != "eat" or self.timer <= 0:
            if self.stats["hunger"] > 25:
                self.set_state("eat", 5)
                self.say("谢谢～")
                o.say("慢慢吃～", delay=0.8)
            else:
                self.idle()
        return "beg"

    # ---- animation -----------------------------------------------------------------------------------------
    def set_pose(self, name):
        if name != self.pose_name:
            self.blend_from = self.q
            self.blend_t = 0.0
            self.pose_name = name
            self.pose_t = 0.0
            self.nblend_from, self.nblend_t = self.nst_pure, 0.0

    def update_anim(self, dt):
        self.anim_t += dt
        now = time.monotonic()
        sc = self.sc
        stride = STRIDE_RUN if self.pose_name in RUN_POSES else STRIDE_WALK
        self.gait = (self.gait + self.moved / (stride * sc)) % 1000.0
        moved = self.moved
        vx_world = (self.fx - self.prev_fx) / dt if dt > 0 else 0.0
        self.prev_fx = self.fx
        self.moved = 0.0
        self.update_turn(dt, self.anim_t)

        q = POSES[RP.NEW_ONLY_FALLBACK.get(self.pose_name, self.pose_name)](self.anim_t, self)
        q["acc_h"], q["acc_b"] = self.acc_h, self.acc_b
        fb, fh = self.app.body_shape(self.kind)
        if fb != 1.0:
            for k in ("brx", "bry", "cr", "hprx", "hpry"):
                q[k] *= fb
        if fh != 1.0:
            q["hs"] *= fh
        if q["eyes"] in ("open", "big", "half"):
            if now > self.next_blink:
                self.blink_until = now + 0.13
                self.next_blink = now + random.uniform(2.0, 6.0)
            if now < self.blink_until:
                q["eyes"] = "closed"
            hp = self.head_widget_pos()
            cur = QCursor.pos()
            dx = cur.x() - (self.x() + hp.x())
            dy = cur.y() - (self.y() + hp.y() + 16 * sc)
            n = math.hypot(dx, dy) or 1.0
            k = min(1.0, n / 150)
            q["lookx"] = dx / n * k * self.head_dir
            q["looky"] = dy / n * k
            if self.pose_name in SIT_POSES or self.pose_name in ("stand", "loaf"):
                q["hrot"] += clamp(q["looky"] * 7, -7, 7)
        if now > self.next_ear:
            self.ear_t = 0.0
            self.next_ear = now + random.uniform(3, 9)
        if self.ear_t < 0.3:
            self.ear_t += dt
            q["ear"] = q["ear"] + 0.35 * math.sin(PI * min(1.0, self.ear_t / 0.3))
        b = self.bubble
        if b and now - b["t0"] < 1.0 and q["mouth"] == "w" and q["eyes"] not in ("sleep",):
            q["mouth"] = "open" if int((now - b["t0"]) * 8) % 2 == 0 else "w"
        local_v = vx_world * self.facing / sc
        tgt = (clamp(-local_v * 0.035, -8, 8), clamp(-self.valt / sc * 0.012, -6, 6) if self.airborne else 0.0)
        for i in (0, 1):
            self.tail_v[i] += ((tgt[i] - self.tail_o[i]) * 55 - self.tail_v[i] * 7) * dt
            self.tail_o[i] += self.tail_v[i] * dt
        T = q["tail"]
        T[4] += self.tail_o[0] * 0.5
        T[5] += self.tail_o[1] * 0.5
        T[6] += self.tail_o[0]
        T[7] += self.tail_o[1]
        if self.blend_t < 1.0 and self.blend_from is not None:
            dur = BLEND_DUR.get(self.pose_name, 0.22)
            self.blend_t = min(1.0, self.blend_t + dt / dur)
            tt = self.blend_t * self.blend_t * (3 - 2 * self.blend_t)
            q = blend(self.blend_from, q, tt)
        self.q = q
        if self.newmodel:
            self.update_new(dt, moved, now)
        for pt in self.particles:
            pt["life"] += dt
            pt["x"] += pt["vx"] * dt
            pt["y"] += pt["vy"] * dt
            if pt["kind"] in ("heart", "note"):
                pt["x"] += math.sin(pt["life"] * 6) * 0.4
        self.particles = [pt for pt in self.particles if pt["life"] < pt["max"]]

    def update_new(self, dt, moved, now):
        """The new model's frame: its action for the current pose (gait by distance, as the old model), the live
        touches (blink, looking at the pointer, ear twitch, talking, the tail's lag spring) and the blend from
        the previous action."""
        sc = self.sc
        self.pose_t += dt
        name = RP.OLD_TO_NEW.get(self.pose_name, "sit")
        dist = RP.POSE_DIST.get(name, RP.WALK_DIST)
        self.ngait = (self.ngait + moved / (dist * NEW_SC * sc)) % 1000.0
        for f in self.key_floats:
            f["age"] += dt
        self.key_floats = [f for f in self.key_floats if f["age"] < 0.9]
        try:
            st = RP.steps(name, self.anim_t, self)
        except Exception as ex:                       # never let a drawing problem stop the cat
            print("new model error:", name, repr(ex))
            st = RP.steps("sit", self.anim_t, None)
        live = {"tail": (self.tail_o[0], self.tail_o[1])}
        if now < self.blink_until:
            live["blink"] = True
        hp = self.head_widget_pos()
        cur = QCursor.pos()
        dx = cur.x() - (self.x() + hp.x())
        dy = cur.y() - (self.y() + hp.y() + 16 * sc)
        n = math.hypot(dx, dy) or 1.0
        k = min(1.0, n / 150)
        if name not in ("type", "mouse", "kb_rest"):          # at the keyboard it watches the screen
            live["look"] = (dx / n * k * self.vis, dy / n * k)
        if self.ear_t < 0.3:
            live["ear"] = math.sin(PI * min(1.0, self.ear_t / 0.3))
        b = self.bubble
        if b and now - b["t0"] < 1.0 and int((now - b["t0"]) * 8) % 2 == 0:
            live["talk"] = True
        st = RP.live_overlay(st, live)
        self.nst_pure = st
        if self.nblend_t < 1.0 and self.nblend_from:
            self.nblend_t = min(1.0, self.nblend_t + dt / RP.BLEND_DUR.get(name, 0.22))
            st = RP.blend_steps(self.nblend_from, st, ease(self.nblend_t))
        self.nst = st

    def draw_new(self, p):
        """Draw the new model: origin on the ground under the cat, model units scaled to the cat's size; turning
        around narrows and cross-fades the drawing (render(facing)); hats go on the head where it was drawn."""
        sc = self.sc
        st = self.nst or RP.steps("sit", self.anim_t, None)
        fb, fh = self.app.body_shape(self.kind)
        k = sc * NEW_SC
        p.save()
        p.translate(self.ox + 75 * sc, TOP + GROUND * sc)
        p.scale(k * (0.86 + 0.14 * fb), k * (0.96 + 0.04 * fh))
        facing = self.face_draw if self.turn is not None else float(self.vis)
        AR.HEAD_LOG.clear()
        try:
            RP.render(p, art.NEW_COLORS[self.kind], self.kind, RP.OLD_TO_NEW.get(self.pose_name, "sit"),
                      self.anim_t, None, self, st=st, facing=facing)
        except Exception as ex:
            print("new model draw error:", repr(ex))
        heads = list(AR.HEAD_LOG)
        p.restore()
        if heads:
            tr, r = heads[0]
            self.n_head = tr.map(QPointF(0, 0))
            if self.acc_h:
                p.save()
                p.setTransform(tr)
                p.scale(r / 17.0, r / 17.0)
                try:
                    art.draw_head_acc(p, self.acc_h, 0.0, 2.0)
                except Exception:
                    pass
                p.restore()
        self.draw_key_floats(p, k)

    def draw_real(self, p):
        """Draw the 3D model's sprite (real3d): the same place and scale as the new model, hats on its head."""
        sc = self.sc
        st = self.nst or RP.steps("sit", self.anim_t, None)
        props = st[0][1].get("_props") if st else None
        k = sc * NEW_SC
        facing = self.face_draw if self.turn is not None else float(self.vis)
        ox, oy = self.ox + 75 * sc, TOP + GROUND * sc
        p.save()
        p.translate(ox, oy)
        p.setRenderHint(QPainter.SmoothPixmapTransform)
        try:
            res = R3.draw(p, self, self.kind, RP.OLD_TO_NEW.get(self.pose_name, "sit"), k, facing,
                          self.app.body_shape(self.kind), props)
        except Exception as ex:
            print("3D model draw error:", repr(ex))
            res = None
        p.restore()
        if res is None:
            self.draw_new(p)
            return
        head, r, fx = res
        self.n_head = QPointF(ox + head.x(), oy + head.y())
        if self.acc_h:
            p.save()
            p.translate(self.n_head)
            p.scale(k * (1 if fx >= 0 else -1), k)
            p.scale(r / 17.0, r / 17.0)
            try:
                art.draw_head_acc(p, self.acc_h, 0.0, 2.0)
            except Exception:
                pass
            p.restore()
        self.draw_key_floats(p, k)

    def draw_key_floats(self, p, k):
        sc = self.sc
        for f in self.key_floats:                     # key labels floating up off the keyboard
            a = 1.0 - f["age"] / 0.9
            x = self.ox + 75 * sc + f["x"] * k * self.vis
            y = TOP + GROUND * sc - 30 * k - f["age"] * 40 * sc
            p.save()
            p.setOpacity(max(0.0, a))
            fnt = self.app.bubble_font
            p.setFont(fnt)
            fm = QFontMetricsF(fnt)
            w = max(18.0, fm.horizontalAdvance(f["text"]) + 10)
            h = fm.height() + 4
            rect = QRectF(x - w / 2, y - h, w, h)
            p.setPen(QPen(QColor("#9a8f84"), 1.0))
            p.setBrush(QColor("#fffaf2"))
            p.drawRoundedRect(rect, 5, 5)
            p.setPen(QColor("#5a4636"))
            p.drawText(rect, Qt.AlignCenter, f["text"])
            p.restore()

    def update_turn(self, dt, now):
        """Turning around: the head leads, the body follows, both ease in and out.
        Rapid back-and-forth requests are filtered (short debounce + cooldown)."""
        tr = self.turn
        if tr is None:
            if self.facing == self.vis:
                self.want_t = None
            else:
                if self.want_t is None:
                    self.want_t = now
                instant = self.state == "dragged" or self.pose_name in ("eat",) or self.q.get("rot")
                if instant:
                    self.vis = self.head_dir = self.facing
                elif now - self.want_t >= 0.05 and now >= self.turn_cool:
                    pose = self.pose_name
                    dur = 0.24 if pose in TURN_FAST else (0.5 if pose in TURN_SLOW else 0.36)
                    self.turn = tr = {"t": 0.0, "dur": dur, "frm": self.vis, "to": self.facing}
        if tr is not None:
            if self.facing == tr["frm"]:                  # changed its mind halfway: turn back
                tr["frm"], tr["to"] = tr["to"], tr["frm"]
                tr["t"] = 1.0 - tr["t"]
            tr["t"] += dt / tr["dur"]
            if tr["t"] >= 1.0:
                self.vis = tr["to"]
                self.turn = tr = None
                self.turn_cool = now + 0.15
                self.want_t = None
        if tr is None:
            self.face_draw = float(self.vis)
            self.head_dir = self.vis
        else:
            cb, ch = self.turn_angles(tr["t"])
            self.face_draw = tr["frm"] * cb
            self.head_dir = tr["frm"] if ch >= 0 else tr["to"]

    @staticmethod
    def turn_angles(t):
        """cos of the body / head rotation angles at turn progress t (head leads)."""
        return math.cos(PI * ease((t - 0.12) / 0.88)), math.cos(PI * ease(t / 0.72))

    def is_calm(self):
        return (self.pose_name in CALM_POSES and self.blend_t >= 1 and not self.particles
                and self.press is None and self.turn is None
                and not (self.bubble and time.monotonic() - self.bubble["t0"] < 1.0))

    # ---- painting -----------------------------------------------------------------------------------------------
    def paintEvent(self, e):
        p = QPainter(self)
        self.render_into(p)
        p.end()

    def render_into(self, p, hit=False):
        p.setRenderHint(QPainter.Antialiasing)
        p.setRenderHint(QPainter.TextAntialiasing)
        sc = self.sc
        work = getattr(self.app, "work", None)
        if not hit and work is not None and work.is_armed(self):    # 工作模式: it takes clicks now -- a warm glow at its feet
            gx, gy = self.ox + 75 * sc, TOP + (GROUND - 8) * sc + self.alt
            g = QRadialGradient(QPointF(gx, gy), 64 * sc)
            g.setColorAt(0, QColor(255, 170, 80, 170))
            g.setColorAt(0.55, QColor(255, 180, 95, 90))
            g.setColorAt(1, QColor(255, 190, 110, 0))
            p.save()
            p.translate(gx, gy)
            p.scale(1, 0.38)
            p.translate(-gx, -gy)
            p.setPen(Qt.NoPen)
            p.setBrush(g)
            p.drawEllipse(QPointF(gx, gy), 64 * sc, 64 * sc)
            p.restore()
        if not hit and self.alt < 10 * sc and self.state not in ("dragged", "boxed") and self.app.cfg["look"]["shadow"]:
            sx = self.ox + 75 * sc
            sy = TOP + (GROUND + 0.5) * sc + self.alt
            w = 36 * sc * (0.85 if self.pose_name in SIT_POSES else 1.0)
            g = QRadialGradient(QPointF(sx, sy), w)
            g.setColorAt(0, QColor(0, 0, 0, 55))
            g.setColorAt(1, QColor(0, 0, 0, 0))
            p.save()
            p.translate(sx, sy)
            p.scale(1, 0.13)
            p.translate(-sx, -sy)
            p.setPen(Qt.NoPen)
            p.setBrush(g)
            p.drawEllipse(QPointF(sx, sy), w, w)
            p.restore()
        F = sc * self.devicePixelRatioF() * self.app.power["ss"]
        if self.realmodel:
            self.draw_real(p)
        elif self.newmodel:
            self.draw_new(p)
        elif self.turn is None:
            p.save()
            p.translate(self.ox, TOP)
            p.scale(sc, sc)
            p.translate(75, 0)
            p.scale(self.vis, 1)
            p.translate(-75, 0)
            draw_cat(p, self.q, self.kind, self.cache, F)
            p.restore()
        else:
            self.draw_turning(p, F)
        if hit:
            return
        if self.app.night_now():
            art.night_tint(p, QRectF(0, TOP * 0.6, self.width(), self.height()))
        for pt in self.particles:
            draw_particle(p, pt, self.app.font)
        if self.bubble:
            self.draw_bubble(p, self.bubble["text"], self.bubble)
        elif self.badge:
            self.draw_bubble(p, self.badge, None, badge=True)

    def draw_turning(self, p, F):
        """Mid-turn: the body narrows (never to a sliver) while its old and new orientation
        cross-fade; the head slides across the body and swivels a little ahead of it."""
        tr, q, sc = self.turn, self.q, self.sc
        t, frm, to = tr["t"], tr["frm"], tr["to"]
        cb, ch = self.turn_angles(t)
        bob = math.sin(PI * clamp(t, 0.0, 1.0))
        wb = 0.44 + 0.56 * abs(cb)
        sy = 1.0 - 0.035 * bob

        def base(pp):
            pp.translate(self.ox, TOP + 1.4 * bob * sc)
            pp.scale(sc, sc)
            pp.translate(75, GROUND)
            pp.scale(1, sy)
            pp.translate(-75, -GROUND)

        def body(pp, sign):
            pp.save()
            base(pp)
            pp.translate(75, 0)
            pp.scale(sign * wb, 1)
            pp.translate(-75, 0)
            draw_cat(pp, q, self.kind, self.cache, F, head=False)
            pp.restore()

        kb = ease((0.13 - cb) / 0.26)                    # 0 = old orientation, 1 = new
        if kb <= 0.002:
            body(p, frm)
        elif kb >= 0.998:
            body(p, to)
        else:
            body(p, frm)
            dpr = self.devicePixelRatioF()
            tmp = QPixmap(int(self.width() * dpr), int(self.height() * dpr))
            tmp.setDevicePixelRatio(dpr)
            tmp.fill(Qt.transparent)
            pp = QPainter(tmp)
            pp.setRenderHint(QPainter.Antialiasing)
            pp.setRenderHint(QPainter.SmoothPixmapTransform)
            body(pp, to)
            pp.end()
            p.save()
            p.setOpacity(kb)
            p.drawPixmap(0, 0, tmp)
            p.restore()

        hx = 75 + (q["hx"] - 75) * frm * cb           # head rides along the turning body
        wh = 0.74 + 0.26 * abs(ch)
        kh = ease((0.1 - ch) / 0.2)
        hq = dict(q, hx=0.0, hy=0.0)
        C = art.COLORS[self.kind]

        def head(sign, alpha):
            p.save()
            p.setOpacity(alpha)
            base(p)
            p.translate(hx, q["hy"])
            p.scale(sign * wh, 1)
            draw_head(p, hq, C, self.kind, self.cache, F)
            p.restore()

        if kh <= 0.002:
            head(frm, 1.0)
        elif kh >= 0.998:
            head(to, 1.0)
        else:
            head(frm, 1.0)
            head(to, kh)

    def draw_bubble(self, p, text, b, badge=False):
        now = time.monotonic()
        f = self.app.bubble_font
        style = self.app.bubble_style()
        fm = QFontMetricsF(f)
        th = fm.height()
        limit = self.width() - 26
        max_lines = max(1, int((TOP - 22) // th))
        lines = self.wrap_text(fm, text, limit, max_lines)
        tw = max(fm.horizontalAdvance(ln) for ln in lines)
        w, h = tw + 20, th * len(lines) + 10
        hx = self.head_widget_pos().x()
        x0 = max(3.0, min(self.width() - w - 3, hx - w / 2))
        y0 = max(2.0, TOP - 12 - h)
        k, fade = 1.0, 1.0
        if b is not None:
            k = min(1.0, (now - b["t0"]) / 0.14)
            k = 1 - (1 - k) ** 3
            fade = min(1.0, (b["until"] - now) / 0.25)
        p.save()
        p.setOpacity(max(0.0, fade) * (0.88 if badge else 1.0))
        tx = max(x0 + 12, min(x0 + w - 12, hx))
        p.translate(tx, y0 + h)
        p.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k)
        p.translate(-tx, -(y0 + h))
        rect = QRectF(x0, y0, w, h)
        self.bubble_rect = rect
        p.setPen(Qt.NoPen)
        p.setBrush(QColor(60, 40, 30, 35))
        rad = min(h / 2, th / 2 + 5)
        p.drawRoundedRect(rect.translated(0, 2), rad, rad)
        if badge:
            p.setPen(QPen(QColor(style["border"]), 1.2))
            p.setBrush(QColor(style["bg"]))
            p.drawRoundedRect(rect, rad, rad)
        else:
            tail = QPainterPath(QPointF(tx - 6, y0 + h - 1.5))
            tail.quadTo(QPointF(tx - 1, y0 + h + 3), QPointF(tx - 2, y0 + h + 8))
            tail.quadTo(QPointF(tx + 3, y0 + h + 3), QPointF(tx + 7, y0 + h - 1.5))
            p.drawPath(tail.translated(0, 2))
            p.setPen(QPen(QColor(style["border"]), 1.2))
            p.setBrush(QColor(style["bg"]))
            p.drawRoundedRect(rect, rad, rad)
            p.drawPath(tail)
            p.setPen(Qt.NoPen)
            p.drawRect(QRectF(tx - 5.2, y0 + h - 3, 11.4, 2.6))
        p.setFont(f)
        p.setPen(QColor("#c0533a" if badge and style["bg"] != "#2f2b3a" else style["text"]))
        p.drawText(rect, Qt.AlignCenter, "\n".join(lines))
        p.restore()

    @staticmethod
    def wrap_text(fm, text, limit, max_lines):
        """Greedy wrap (works for Chinese, which has no spaces); the last line is elided."""
        if fm.horizontalAdvance(text) <= limit or max_lines <= 1:
            return [fm.elidedText(text, Qt.ElideRight, limit)]
        lines, cur = [], ""
        for i, ch in enumerate(text):
            if fm.horizontalAdvance(cur + ch) > limit and cur:
                lines.append(cur)
                cur = ch
                if len(lines) == max_lines - 1:
                    lines.append(fm.elidedText(text[i:], Qt.ElideRight, limit))
                    return lines
            else:
                cur += ch
        lines.append(cur)
        return lines

    def acc_text(self):
        names = [ACC_LABEL[a] for a in (self.acc_h, self.acc_b) if a]
        return "、".join(names) if names else "无"
