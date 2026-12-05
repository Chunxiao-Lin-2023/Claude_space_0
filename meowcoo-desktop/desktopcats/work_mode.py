# -*- coding: utf-8 -*-
"""💼 工作模式: the cats keep you company without getting in the way.

- Each cat has a home corner (猫猫 bottom-left, 咕咕 bottom-right); they wander near it and only now and then
  stroll towards the middle and back.
- The mouse coming close makes a cat amble out of the way (never while you drag or play with it).
- Clicks go through the cats to the window underneath. Rest the mouse on a cat for a second: it lights up and
  can be clicked, dragged and right-clicked as usual; move away and it goes back to letting clicks through.
- Quieter: no seeking you out, no critters, fewer runs; messages are told in the corner (a bubble + 💌),
  only timed reminders still come running."""

import math
import random
import time

from PySide6.QtCore import Qt
from PySide6.QtGui import QCursor

ARM_AFTER = 0.9            # seconds of resting the mouse on a cat before it can be clicked
DISARM_AFTER = 0.8         # seconds away from it before clicks go through again
AVOID_R = 125              # px (at scale 1): the mouse this close makes a cat move
EXCURSION_EVERY = (12 * 60, 30 * 60)


class WorkMode:
    def __init__(self, app):
        self.app = app
        self.armed = {}            # cat -> True while it takes clicks
        self.hover_t = {}          # cat -> seconds the mouse has rested on it
        self.away_t = {}           # cat -> seconds the mouse has been away (while armed)
        self.avoid_cool = {}       # cat -> monotonic time before it may dodge again
        self.next_trip = {}        # cat -> monotonic time of its next trip to the middle
        self.passthrough = {}      # cat -> the click-through state last applied

    @property
    def on(self):
        app = self.app
        return bool(app.cfg.get("work", {}).get("on")) and app.house is None

    # ---- where to be ------------------------------------------------------------------------------------
    def corner_side(self, c):
        return -1 if c is self.app.cats[0] else 1

    def home_x(self, c):
        xmin, xmax, _, _ = c.app.floor_bounds_for(c.area, 46 * c.sc)
        return xmin if self.corner_side(c) < 0 else xmax

    def spot(self, c):
        """Where a walking cat heads in work mode."""
        xmin, xmax, ymin, ymax = c.floor_bounds()
        if c.platform is not None:
            return random.uniform(xmin, xmax), ymax
        now = time.monotonic()
        nt = self.next_trip.setdefault(c, now + random.uniform(*EXCURSION_EVERY))
        side = self.corner_side(c)
        reach = 190 * c.sc
        if now >= nt:                                  # a little trip towards the middle, then home again
            self.next_trip[c] = now + random.uniform(*EXCURSION_EVERY)
            mid = (xmin + xmax) / 2
            x = random.uniform(mid - (xmax - xmin) * 0.18, mid + (xmax - xmin) * 0.18)
            y = ymax if ymin == ymax else random.uniform(ymin + (ymax - ymin) * 0.55, ymax)
            return x, y
        home = xmin if side < 0 else xmax
        x = home - side * random.uniform(0, reach)
        y = ymax if ymin == ymax else random.uniform(ymax - min(140 * c.sc, ymax - ymin), ymax)
        return min(max(x, xmin), xmax), y

    def far_from_home(self, c):
        xmin, xmax, _, _ = c.floor_bounds()
        return abs(c.fx - (xmin if self.corner_side(c) < 0 else xmax)) > 260 * c.sc

    # ---- every frame -------------------------------------------------------------------------------------
    def tick(self, dt):
        app = self.app
        on = self.on
        cur = QCursor.pos()
        now = time.monotonic()
        for c in app.cats:
            held = c.press is not None or c.state == "dragged"
            near = c.geometry().adjusted(-8, -8, 8, 8).contains(cur)
            inside = near and c.hit_test(cur.x(), cur.y())
            if not on:
                # clicks only where the cat (or its bubble) is drawn; everywhere else in its window they pass through
                self.armed.pop(c, None)
                self.set_passthrough(c, not (inside or held))
                continue
            if self.armed.get(c):
                if inside or c.state == "dragged" or (c.press is not None):
                    self.away_t[c] = 0.0
                else:
                    self.away_t[c] = self.away_t.get(c, 0.0) + dt
                    if self.away_t[c] > DISARM_AFTER:
                        self.armed[c] = False
                        c.update()
            else:
                self.hover_t[c] = self.hover_t.get(c, 0.0) + dt if inside else 0.0
                if self.hover_t[c] > ARM_AFTER:
                    self.armed[c] = True
                    self.away_t[c] = 0.0
                    c.update()
            self.set_passthrough(c, not (held or (self.armed.get(c) and inside) or
                                        (self.armed.get(c) and self.away_t.get(c, 0.0) < 0.25)))
            self.dodge(c, cur, now)

    def dodge(self, c, cur, now):
        """The mouse is coming close: amble out of its way (towards home if that is away from it)."""
        app = self.app
        if self.armed.get(c) or app.play_mode is not None or c.state not in (
                "idle", "loaf", "stand", "groom", "walk", "stretch", "yawn", "belly"):
            return
        if c.platform is not None or c.airborne or c.partner is not None:
            return
        if now < self.avoid_cool.get(c, 0.0):
            return
        hx, hy = c.fx, c.fy - 40 * c.sc
        d = math.hypot(cur.x() - hx, cur.y() - hy)
        if d > AVOID_R * c.sc:
            return
        if app.cursor_idle > 2.5 and d > AVOID_R * c.sc * 0.55:
            return                                     # the mouse is just resting nearby: no need to fuss
        xmin, xmax, ymin, ymax = c.floor_bounds()
        away = 1 if c.fx >= cur.x() else -1
        tx = c.fx + away * random.uniform(170, 240) * c.sc
        if tx < xmin + 20 or tx > xmax - 20:           # cornered: go round to the other side
            tx = c.fx - away * random.uniform(170, 240) * c.sc
        tx = min(max(tx, xmin), xmax)
        ty = ymax if ymin == ymax else min(max(c.fy + random.uniform(-30, 50) * c.sc, ymin), ymax)
        c.interrupt()
        c.set_state("walk", 6, to=(tx, ty), k=1.8)
        self.avoid_cool[c] = now + 2.5

    def set_passthrough(self, c, on):
        if self.passthrough.get(c) == on:
            return
        self.passthrough[c] = on
        h = c.windowHandle()
        if h is None:
            return
        try:
            h.setFlag(Qt.WindowTransparentForInput, on)
        except Exception:
            pass

    def is_armed(self, c):
        return self.on and bool(self.armed.get(c))

    def reset(self):
        self.armed.clear()
        self.hover_t.clear()
