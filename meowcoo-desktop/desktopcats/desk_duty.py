# -*- coding: utf-8 -*-
"""键盘值班: with the new cat model, one cat sits at a little keyboard on the screen's floor and types along when
you type, reaches for its mouse when you move yours, and dozes off when you stop. The other cat is free. Every so
often the free one comes over, they press foreheads and swap. Drop the cat on duty somewhere else to move the desk.

Settings (cfg["desk"]): on, sync (follow the real keyboard / mouse), labels (key names float up; on by default),
swap (minutes between shift changes, 0 = never), frac (where the desk stands across the screen), duty (who's on)."""

import random
import time

from PySide6.QtGui import QCursor, QGuiApplication

from . import real_poses as RP
from .input_sync import InputSync

TYPE_HOLD = 2.5           # keeps the typing pose this long after the last key
MOUSE_HOLD = 0.7          # reaches for the mouse while the pointer moved this recently (and no typing)
DOZE_AFTER = 120.0        # nothing typed or moved for this long: it dozes at the keyboard
DUTY_STATES = ("duty_go", "duty", "duty_relieve", "duty_push")
SWAP_LINES = ["换班啦～", "到我啦！", "你去歇会儿～", "交给我吧！"]
OFF_LINES = ["下班咯～", "累了，去溜达～", "辛苦啦～"]


class DutyDesk:
    def __init__(self, app):
        self.app = app
        self.input = InputSync()
        now = time.monotonic()
        self.last_key = self.last_mouse = -99.0
        self.last_input = now
        self.cur = QCursor.pos()
        self.mx = 0.0
        self.n = 0
        self.side = 1
        self.next_swap = now + self.swap_s()
        self.was_active = False
        self.polling = False

    # ---- settings ------------------------------------------------------------------------------------------------
    @property
    def cfg(self):
        return self.app.cfg["desk"]

    def swap_s(self):
        m = self.cfg.get("swap", 20)
        return m * 60.0 if m else 1e12

    def active(self):
        app = self.app
        return (self.cfg.get("on", True) and app.cfg["look"].get("model", "new") in ("new", "real") and len(app.cats) == 2
                and app.house is None and not app.is_hidden())

    def duty_cat(self):
        kind = self.cfg.get("duty") or self.app.cats[0].kind
        try:
            return self.app.cat_by_kind(kind)
        except StopIteration:
            return self.app.cats[0]

    def wants(self, c):
        """Should this cat (deciding what to do next) go to / stay at the keyboard?"""
        if not self.active() or c is not self.duty_cat():
            return False
        if c.stats["hunger"] > 80 and random.random() < 0.3:         # a snack first, then back to work
            return False
        return True

    # ---- the desk's place ---------------------------------------------------------------------------------------
    def area(self):
        return QGuiApplication.primaryScreen().availableGeometry()

    def station(self, c):
        xmin, xmax, ymin, ymax = self.app.floor_bounds_for(self.area(), 60 * c.sc)
        frac = min(0.97, max(0.03, float(self.cfg.get("frac", 0.78))))
        return xmin + frac * (xmax - xmin), ymax

    def move_to(self, c, x):
        """The cat on duty was dropped at x: the desk goes there."""
        xmin, xmax, _, _ = self.app.floor_bounds_for(self.area(), 60 * c.sc)
        if xmax > xmin:
            self.cfg["frac"] = round(min(0.97, max(0.03, (x - xmin) / (xmax - xmin))), 4)
            self.app.save()

    # ---- what the cat on duty looks like right now ---------------------------------------------------------------
    def pose_for(self, c):
        now = time.monotonic()
        if now - self.last_key < TYPE_HOLD:
            return "type"
        if (c.kb_reach or 0.0) > 0.04:
            return "mouse"
        if now - self.last_input > DOZE_AFTER or c.stats["energy"] < 15:
            return "kb_doze"
        return "kb_rest"

    # ---- per frame --------------------------------------------------------------------------------------------------
    def tick(self, dt):
        act = self.active()
        if not act:
            if self.was_active:
                self.was_active = False
                for c in self.app.cats:
                    if c.state in DUTY_STATES:
                        c.interrupt()
                        c.idle(1, 3)
            return
        self.was_active = True
        c = self.duty_cat()
        now = time.monotonic()
        seated = c.state == "duty"
        if seated and self.cfg.get("sync", True) and self.input.available:
            if not self.polling:
                self.input.reset()
                self.polling = True
            try:
                events = self.input.poll(bool(self.cfg.get("labels", True)))
            except Exception as ex:
                print("input sync error:", repr(ex))
                events = []
            for kind, label in events:
                if kind == "key":
                    self.key(c, label, now)
                else:
                    c.kb_click = 0.0
                    self.last_input = now
        else:
            self.polling = False
        # the pointer: Qt knows where it is on every system
        cur = QCursor.pos()
        dx = cur.x() - self.cur.x()
        moved = abs(dx) + abs(cur.y() - self.cur.y())
        self.cur = cur
        if moved > 2 and self.cfg.get("sync", True):
            self.last_mouse = now
            self.last_input = now
            self.mx = max(-14.0, min(14.0, self.mx + dx * 0.25))
        self.mx *= max(0.0, 1.0 - dt * 3.0)
        want = 1.0 if (seated and now - self.last_mouse < MOUSE_HOLD and now - self.last_key > 0.8) else 0.0
        r = c.kb_reach or 0.0
        r += (want - r) * min(1.0, dt * (7.0 if want > r else 4.0))
        c.kb_reach = r if r > 0.01 or want else None
        c.kb_mx = self.mx * c.vis
        c.kb_click += dt
        if c.kb_tap is not None:
            n, age, x = c.kb_tap
            c.kb_tap = (n, age + dt, x)
        self.handover(c, now)

    def key(self, c, label, now):
        self.n += 1
        self.side = -self.side
        spots = [s for s in RP.KEY_SPOTS if (s[0] < 0) == (self.side < 0)]
        x = random.choice(spots)[0]
        c.kb_tap = (self.n, 0.0, x)
        self.last_key = self.last_input = now
        if label and self.cfg.get("labels", True):
            c.key_floats.append({"text": label, "age": 0.0, "x": x})
            del c.key_floats[:-6]

    # ---- the shift change ---------------------------------------------------------------------------------------
    def handover(self, c, now):
        if now < self.next_swap:
            return
        o = self.app.other(c)
        ok = (c.state == "duty" and o.is_free() and o.state not in ("sleep",) and o.platform is None
              and o.area == c.area and o.stats["energy"] > 25 and not self.app.quiet)
        if not ok:
            self.next_swap = now + 90
            return
        self.next_swap = now + self.swap_s()
        o.interrupt()
        o.set_state("duty_relieve", 40)

    def swap_now(self):
        """From the menu: the other cat comes to take over right away."""
        self.next_swap = 0.0

    def set_duty(self, c):
        self.cfg["duty"] = c.kind
        self.app.save()
