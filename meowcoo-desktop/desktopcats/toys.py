# -*- coding: utf-8 -*-
"""Toys and critters, each in its own small frameless translucent window."""

import math
import random
import time

from PySide6.QtCore import Qt, QPointF, QRectF
from PySide6.QtGui import QColor, QCursor, QPainter, QRadialGradient
from PySide6.QtWidgets import QWidget

from . import art
from .system import mac_window_setup


class Floaty(QWidget):
    def __init__(self, app, w, h, clickthrough=False):
        # WindowDoesNotAcceptFocus: a cat never takes the keyboard from the app you are typing in
        flags = Qt.FramelessWindowHint | Qt.Tool | Qt.NoDropShadowWindowHint | Qt.WindowDoesNotAcceptFocus
        if app.cfg["topmost"]:
            flags |= Qt.WindowStaysOnTopHint
        if clickthrough:
            flags |= Qt.WindowTransparentForInput
        super().__init__(None, flags)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.setAttribute(Qt.WA_MacAlwaysShowToolWindow)
        self.app = app
        self.alive = True
        self.setFixedSize(int(w), int(h))

    def appear(self):
        if not self.app.is_hidden():
            self.show()
            mac_window_setup(self)

    def dispose(self):
        self.alive = False
        self.hide()
        self.deleteLater()

    def update_toy(self, dt):
        pass

    def resize_to_scale(self):
        pass

    def z_key(self):
        return 1e9


def _shadow(p, cx, cy, w, alpha=50):
    g = QRadialGradient(QPointF(cx, cy), w)
    g.setColorAt(0, QColor(0, 0, 0, alpha))
    g.setColorAt(1, QColor(0, 0, 0, 0))
    p.save()
    p.translate(cx, cy)
    p.scale(1, 0.18)
    p.translate(-cx, -cy)
    p.setPen(Qt.NoPen)
    p.setBrush(g)
    p.drawEllipse(QPointF(cx, cy), w, w)
    p.restore()


class Grounded(Floaty):
    """Something standing on the cats' floor (yarn ball, box) - can be dragged and thrown."""
    throwable = True

    def __init__(self, app, fx, fy, w, h, clickthrough=False):
        super().__init__(app, w, h, clickthrough)
        self.fx, self.fy = float(fx), float(fy)
        self.alt = self.vx = self.vfy = self.valt = 0.0
        self.area = app.area_for_point(fx, fy - 10)
        self.press = None
        if not clickthrough:
            self.setCursor(Qt.OpenHandCursor)

    @property
    def sc(self):
        return self.app.sc

    def floor_line(self):
        return self.height() - 4 * self.sc

    def bounds(self):
        return self.app.floor_bounds_for(self.area, self.width() * 0.3)

    def max_alt(self):
        return max(0.0, self.fy - self.floor_line() - self.area.top())

    def place(self):
        x = int(round(self.fx - self.width() / 2))
        y = int(round(self.fy - self.floor_line() - min(self.alt, self.max_alt())))
        if (x, y) != (self.x(), self.y()):
            self.move(x, y)

    def physics(self, dt, bounce=0.45, friction=1.6):
        sc = self.sc
        if self.press and self.press.get("drag"):
            return
        self.area = self.app.area_for_point(self.fx, self.fy - 10)
        xmin, xmax, ymin, ymax = self.bounds()
        self.fx += self.vx * dt
        self.fy += self.vfy * dt
        if not xmin <= self.fx <= xmax:
            self.fx = min(max(self.fx, xmin), xmax)
            self.vx *= -0.7
        if self.app.mode == "edge":
            self.fy = ymax
        elif not ymin <= self.fy <= ymax:
            self.fy = min(max(self.fy, ymin), ymax)
            self.vfy *= -0.5
        if self.alt > 0 or self.valt > 0:
            self.alt += self.valt * dt
            self.valt -= 1500 * sc * dt
            top = self.max_alt()
            if self.alt > top:                  # bounce off the top edge of the screen
                self.alt = top
                self.valt = -abs(self.valt) * bounce
            if self.alt <= 0:
                self.alt = 0.0
                self.valt = -self.valt * bounce if self.valt < -160 * sc else 0.0
        if self.alt <= 0:
            k = max(0.0, 1 - friction * dt)
            self.vx *= k
            self.vfy *= k
            if abs(self.vx) < 3:
                self.vx = 0.0
            if abs(self.vfy) < 3:
                self.vfy = 0.0

    # ---- mouse: drag & throw ---------------------------------------------------
    def mousePressEvent(self, e):
        if e.button() == Qt.LeftButton:
            g = e.globalPosition()
            self.press = {"x0": g.x(), "y0": g.y(), "drag": False, "hist": []}
        elif e.button() == Qt.RightButton:
            self.app.show_toy_menu(self, e.globalPosition().toPoint())

    def mouseMoveEvent(self, e):
        d = self.press
        if d is None or not (e.buttons() & Qt.LeftButton):
            return
        g = e.globalPosition()
        if not d["drag"] and abs(g.x() - d["x0"]) + abs(g.y() - d["y0"]) < 5:
            return
        if not d["drag"]:
            d["drag"] = True
            self.setCursor(Qt.ClosedHandCursor)
        self.area = self.app.area_for_point(g.x(), g.y())
        xmin, xmax, ymin, ymax = self.bounds()
        foot = g.y() + self.grab_drop()
        self.fx = g.x()
        self.fy = min(max(foot, ymin), ymax)
        self.alt = min(max(0.0, self.fy - foot), self.max_alt())
        d["hist"] = (d["hist"] + [(time.monotonic(), g.x(), g.y())])[-6:]
        self.vx = self.vfy = self.valt = 0.0
        self.place()
        self.on_dragged()

    def grab_drop(self):
        return 10 * self.sc

    def mouseReleaseEvent(self, e):
        if e.button() != Qt.LeftButton or self.press is None:
            return
        d, self.press = self.press, None
        self.setCursor(Qt.OpenHandCursor)
        if not d["drag"]:
            self.clicked()
            return
        h = d["hist"]
        if self.throwable and len(h) >= 2 and h[-1][0] - h[0][0] > 1e-3 and time.monotonic() - h[-1][0] < 0.12:
            dt = h[-1][0] - h[0][0]
            lim = 1500 * self.sc
            self.vx = max(-lim, min(lim, (h[-1][1] - h[0][1]) / dt))
            vy = (h[-1][2] - h[0][2]) / dt
            self.valt = max(0.0, min(lim, -vy))
            if self.app.mode == "full":
                self.vfy = max(-400 * self.sc, min(400 * self.sc, vy * 0.3))
        self.on_released()

    def clicked(self):
        pass

    def on_dragged(self):
        pass

    def on_released(self):
        pass

    def z_key(self):
        return self.fy + 0.1


class YarnBall(Grounded):
    COLORS = ["#f08bb4", "#7fb8f0", "#f3c75b", "#9ad08c"]

    def __init__(self, app, fx, fy):
        sc = app.sc
        self.r = 11 * sc
        super().__init__(app, fx, fy, self.r * 2 + 64 * sc, self.r * 2 + 30 * sc)
        self.angle = 0.0
        self.trail = 1
        self.color = random.choice(self.COLORS)

    def resize_to_scale(self):
        sc = self.sc
        self.r = 11 * sc
        self.setFixedSize(int(self.r * 2 + 64 * sc), int(self.r * 2 + 30 * sc))

    def grab_drop(self):
        return self.r

    @property
    def speed(self):
        return math.hypot(self.vx, self.vfy) + abs(self.valt) * 0.5

    def kick(self, vx, valt, vfy=0.0):
        self.vx, self.valt = vx, valt
        self.vfy = vfy if self.app.mode == "full" else 0.0
        if valt > 0 and self.alt <= 0:
            self.alt = 0.1

    def clicked(self):
        self.kick(random.choice((-1, 1)) * random.uniform(150, 300) * self.sc, random.uniform(120, 260) * self.sc)

    def update_toy(self, dt):
        self.physics(dt, bounce=0.5, friction=1.1)
        self.angle += self.vx * dt / max(1.0, self.r)
        if abs(self.vx) > 5:
            self.trail = 1 if self.vx > 0 else -1
        self.place()
        if self.speed > 1 or not hasattr(self, "_drawn"):
            self._drawn = True
            self.update()

    def paintEvent(self, e):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        cx, fl = self.width() / 2, self.floor_line()
        if self.alt < 30 * self.sc:
            _shadow(p, cx, fl + self.alt, self.r * 1.2, int(50 * (1 - self.alt / (30 * self.sc))))
        art.draw_yarn(p, cx, fl - self.r, self.r, self.angle, self.color, self.trail)
        if self.app.night_now():
            art.night_tint(p, QRectF(self.rect()), 0.8)
        p.end()


class BoxPart(Floaty):
    def __init__(self, app, box, which):
        super().__init__(app, 10, 10, clickthrough=(which == "back"))
        self.box, self.which = box, which
        if which == "front":
            self.setCursor(Qt.OpenHandCursor)

    def paintEvent(self, e):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        b = self.box
        sc = b.sc
        if self.which == "front":
            _shadow(p, self.width() / 2, b.floor_px(), art.BOX_W * sc * 0.62, 45)
        p.scale(sc, sc)
        x0 = (self.width() / sc - art.BOX_W) / 2
        floor = b.floor_px() / sc
        rim = floor - art.BOX_RIM
        if self.which == "back":
            art.draw_box_back(p, x0, rim, floor)
        else:
            art.draw_box_front(p, x0, rim, floor)
        p.resetTransform()
        if self.app.night_now():
            art.night_tint(p, QRectF(self.rect()), 0.8)
        p.end()

    def mousePressEvent(self, e):
        self.box.mouse_press(e)

    def mouseMoveEvent(self, e):
        self.box.mouse_move(e)

    def mouseReleaseEvent(self, e):
        self.box.mouse_release(e)


class Box:
    """A cardboard box made of two windows: the back (behind cats) and the front (in front)."""

    def __init__(self, app, fx, fy):
        self.app = app
        self.fx, self.fy = float(fx), float(fy)
        self.area = app.area_for_point(fx, fy - 10)
        self.occupant = None
        self.press = None
        self.alive = True
        self.back = BoxPart(app, self, "back")
        self.front = BoxPart(app, self, "front")
        self.resize_to_scale()

    @property
    def sc(self):
        return self.app.sc

    def resize_to_scale(self):
        sc = self.sc
        w, h = int((art.BOX_W + 50) * sc), int(80 * sc)
        for part in (self.back, self.front):
            part.setFixedSize(w, h)

    def floor_px(self):
        return self.front.height() - 6 * self.sc

    def place(self):
        x = int(round(self.fx - self.front.width() / 2))
        y = int(round(self.fy - self.floor_px()))
        for part in (self.back, self.front):
            if (x, y) != (part.x(), part.y()):
                part.move(x, y)

    def appear(self):
        self.back.appear()
        self.front.appear()

    def dispose(self):
        self.alive = False
        if self.occupant is not None:
            self.occupant.leave_box(force=True)
        self.back.dispose()
        self.front.dispose()

    def hide(self):
        self.back.hide()
        self.front.hide()

    def update_toy(self, dt):
        if not (self.press and self.press.get("drag")):
            self.area = self.app.area_for_point(self.fx, self.fy - 10)
            xmin, xmax, ymin, ymax = self.app.floor_bounds_for(self.area, art.BOX_W * self.sc * 0.55)
            self.fx = min(max(self.fx, xmin), xmax)
            self.fy = ymax if self.app.mode == "edge" else min(max(self.fy, ymin), ymax)
        self.place()

    def mouse_press(self, e):
        if e.button() == Qt.LeftButton:
            g = e.globalPosition()
            self.press = {"x0": g.x(), "y0": g.y(), "dx": self.fx - g.x(), "dy": self.fy - g.y(), "drag": False}
        elif e.button() == Qt.RightButton:
            self.app.show_toy_menu(self, e.globalPosition().toPoint())

    def mouse_move(self, e):
        d = self.press
        if d is None or not (e.buttons() & Qt.LeftButton):
            return
        g = e.globalPosition()
        if not d["drag"] and abs(g.x() - d["x0"]) + abs(g.y() - d["y0"]) < 5:
            return
        d["drag"] = True
        self.area = self.app.area_for_point(g.x(), g.y())
        xmin, xmax, ymin, ymax = self.app.floor_bounds_for(self.area, art.BOX_W * self.sc * 0.55)
        self.fx = min(max(g.x() + d["dx"], xmin), xmax)
        self.fy = ymax if self.app.mode == "edge" else min(max(g.y() + d["dy"], ymin), ymax)
        self.place()

    def mouse_release(self, e):
        d, self.press = self.press, None
        if d is not None and not d["drag"] and self.occupant is not None:
            self.occupant.pet()


class LaserDot(Floaty):
    def __init__(self, app, until):
        super().__init__(app, 60, 60, clickthrough=True)
        cur = QCursor.pos()
        self.x_, self.y_ = float(cur.x()), float(cur.y())
        self.until = until
        self.t = 0.0
        self.way = None
        self.pause = 0.0

    @property
    def pos_(self):
        return self.x_, self.y_

    def update_toy(self, dt):
        self.t += dt
        if time.monotonic() > self.until:
            self.app.stop_laser()
            return
        cur = QCursor.pos()
        if self.app.cursor_idle < 1.5:
            k = min(1.0, dt * 14)
            self.x_ += (cur.x() - self.x_) * k
            self.y_ += (cur.y() - self.y_) * k
            self.way = None
        else:
            if self.pause > 0:
                self.pause -= dt
            else:
                if self.way is None or math.hypot(self.way[0] - self.x_, self.way[1] - self.y_) < 6:
                    self.way = self.app.laser_waypoint(self.x_, self.y_)
                    self.pause = random.choice((0, 0, 0.3, 0.8))
                    self.speed = random.choice((260, 380, 700))
                dx, dy = self.way[0] - self.x_, self.way[1] - self.y_
                d = math.hypot(dx, dy) or 1
                step = min(d, self.speed * dt)
                self.x_ += dx / d * step
                self.y_ += dy / d * step
        jx, jy = random.uniform(-0.8, 0.8), random.uniform(-0.8, 0.8)
        self.move(int(self.x_ + jx - 30), int(self.y_ + jy - 30))
        self.update()

    def paintEvent(self, e):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        art.draw_laser(p, 30, 30, self.t)
        p.end()


class Wand(Floaty):
    """A feather on a string hanging from the mouse pointer (pendulum physics)."""
    SIZE = 340

    def __init__(self, app):
        super().__init__(app, self.SIZE, self.SIZE, clickthrough=True)
        cur = QCursor.pos()
        self.fx_, self.fy_ = float(cur.x()), float(cur.y() + 90)
        self.vx_ = self.vy_ = 0.0
        self.t = 0.0
        self.ax, self.ay = float(cur.x()), float(cur.y())

    @property
    def pos_(self):
        return self.fx_, self.fy_ + 20 * self.app.sc

    def update_toy(self, dt):
        self.t += dt
        cur = QCursor.pos()
        self.ax, self.ay = float(cur.x()), float(cur.y())
        L = 95 * self.app.sc
        self.vy_ += 900 * dt
        self.vx_ *= (1 - 1.5 * dt)
        self.vy_ *= (1 - 1.5 * dt)
        nx, ny = self.fx_ + self.vx_ * dt, self.fy_ + self.vy_ * dt
        dx, dy = nx - self.ax, ny - self.ay
        d = math.hypot(dx, dy) or 1
        if d > L:
            nx, ny = self.ax + dx / d * L, self.ay + dy / d * L
        if dt > 0:
            self.vx_, self.vy_ = (nx - self.fx_) / dt, (ny - self.fy_) / dt
        self.fx_, self.fy_ = nx, ny
        self.move(int(self.ax - self.SIZE / 2), int(self.ay - self.SIZE / 2))
        self.update()

    def paintEvent(self, e):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        ox, oy = self.ax - self.SIZE / 2, self.ay - self.SIZE / 2
        art.draw_wand(p, self.ax - ox, self.ay - oy, self.fx_ - ox, self.fy_ - oy, self.t, self.app.sc)
        p.end()


class Critter(Floaty):
    """Butterfly, bird or ladybug passing through. Click-through; cats hunt them."""

    def __init__(self, app, kind, area):
        size = {"butterfly": 46, "bird": 54, "bug": 34}[kind] * app.sc
        super().__init__(app, size, size, clickthrough=True)
        self.kind, self.area = kind, area
        self.t = random.uniform(0, 10)
        self.state = "come"
        self.hunter = None
        self.watched = False
        sc = app.sc
        left = random.random() < 0.5
        x0 = area.left() - 30 if left else area.right() + 30
        self.dir = 1 if left else -1
        bottom = area.bottom()
        if kind == "bird":
            band = (bottom - 320 * sc, bottom - 150 * sc) if app.mode == "edge" else (area.top() + 80, bottom - 120 * sc)
            self.x_, self.y_ = x0, random.uniform(*band)
            self.vx_, self.vy_ = self.dir * random.uniform(170, 240), 0.0
            self.life = 99
        elif kind == "butterfly":
            self.x_, self.y_ = x0, bottom - random.uniform(80, 220) * sc
            self.vx_, self.vy_ = self.dir * 70.0, 0.0
            self.life = random.uniform(35, 60)
            self.way = None
        else:
            self.floor = bottom + 1 if app.mode == "edge" else random.uniform(area.top() + TOP_PAD * sc, bottom)
            self.x_, self.y_ = x0, self.floor
            self.vx_, self.vy_ = self.dir * 28.0, 0.0
            self.life = random.uniform(50, 80)
            self.stop = 0.0

    @property
    def pos_(self):
        return self.x_, self.y_

    def floor_target(self):
        """Where a cat should stand to reach this critter."""
        sc = self.app.sc
        bottom = self.area.bottom() + 1
        if self.kind == "bug":
            return self.x_, self.floor
        if self.app.mode == "edge":
            return self.x_, bottom
        return self.x_, min(bottom, self.y_ + 70 * sc)

    def catchable(self):
        return self.state in ("come", "wander") and self.alive

    def caught(self):
        if self.kind == "bug" and random.random() < 0.65:
            self.state = "gone"
            self.app.critter_caught(self)
            self.dispose()
            return True
        self.flee()
        return False

    def flee(self):
        """Fly up a little, then out through the nearer side edge (never through the top)."""
        self.state = "leave"
        a = self.area
        self.dir = -1 if self.x_ - a.left() < a.right() - self.x_ else 1
        self.vx_ = self.dir * random.uniform(120, 200)
        self.vy_ = -random.uniform(120, 200)
        self.exit_y = max(self.min_y(), self.y_ - random.uniform(80, 180) * self.app.sc)

    def min_y(self):
        return self.area.top() + self.height() / 2 + 6

    def update_toy(self, dt):
        self.t += dt
        a, sc = self.area, self.app.sc
        if self.state != "leave":
            self.life -= dt
            if self.life <= 0:
                self.flee()
        if self.state == "leave" and self.kind != "bird":
            # climb to the exit height, then level off and speed up sideways
            if self.y_ <= self.exit_y:
                self.vy_ += (0.0 - self.vy_) * min(1.0, dt * 4)
            self.vx_ += (self.dir * 260 - self.vx_) * min(1.0, dt * 1.2)
        if self.kind == "bird":
            self.x_ += self.vx_ * dt
            self.y_ += math.sin(self.t * 3) * 20 * dt
            if (self.dir > 0 and self.x_ > a.right() + 60) or (self.dir < 0 and self.x_ < a.left() - 60):
                self.dispose()
                return
        elif self.kind == "butterfly":
            if self.state == "come" and a.left() + 60 < self.x_ < a.right() - 60:
                self.state = "wander"
            if self.state == "wander":
                if self.way is None or math.hypot(self.way[0] - self.x_, self.way[1] - self.y_) < 20:
                    top = a.bottom() - 280 * sc if self.app.mode == "edge" else a.top() + 60
                    self.way = (random.uniform(a.left() + 80, a.right() - 80), random.uniform(top, a.bottom() - 50 * sc))
                dx, dy = self.way[0] - self.x_, self.way[1] - self.y_
                d = math.hypot(dx, dy) or 1
                self.vx_ += (dx / d * 70 - self.vx_) * dt * 1.5
                self.vy_ += (dy / d * 70 - self.vy_) * dt * 1.5
            self.x_ += self.vx_ * dt
            self.y_ += (self.vy_ + math.sin(self.t * 6) * 35) * dt
        else:
            if self.state == "leave":
                self.x_ += self.vx_ * dt
                self.y_ += self.vy_ * dt
            else:
                if self.state == "come" and a.left() + 40 < self.x_ < a.right() - 40:
                    self.state = "wander"
                if self.stop > 0:
                    self.stop -= dt
                else:
                    self.x_ += self.vx_ * dt
                    if random.random() < dt * 0.4:
                        self.stop = random.uniform(0.5, 2.0)
                        if random.random() < 0.4:
                            self.vx_ = -self.vx_
                    if self.state == "wander" and not a.left() + 30 < self.x_ < a.right() - 30:
                        self.vx_ = -self.vx_
                        self.x_ = min(max(self.x_, a.left() + 31), a.right() - 31)
        lo = self.min_y()
        if self.y_ < lo:
            self.y_ = lo
            self.vy_ = max(0.0, self.vy_)
        if self.state == "leave" and not a.left() - 80 < self.x_ < a.right() + 80:
            self.dispose()
            return
        if abs(self.vx_) > 1:
            self.dir = 1 if self.vx_ > 0 else -1
        lift = 7 * sc if (self.kind == "bug" and self.state != "leave") else 0
        self.move(int(self.x_ - self.width() / 2), int(self.y_ - self.height() / 2 - lift))
        self.update()

    def paintEvent(self, e):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        p.translate(self.width() / 2, self.height() / 2)
        p.scale(self.app.sc * 1.5 * self.dir, self.app.sc * 1.5)
        if self.kind == "butterfly":
            if not hasattr(self, "col"):
                self.col = random.choice(["#ff9a3c", "#6fb3ff", "#ffd34a", "#ff7fae"])
            art.draw_butterfly(p, self.t, self.col)
        elif self.kind == "bird":
            art.draw_bird(p, self.t)
        else:
            art.draw_bug(p, self.t, flying=self.state == "leave")
        p.end()


TOP_PAD = 120
