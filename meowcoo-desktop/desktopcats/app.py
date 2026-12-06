# -*- coding: utf-8 -*-
"""The application: main loop, director (chatter, visits, reminders, focus, events), toys, menus."""

import datetime
import math
import os
import random
import re
import socket
import sys
import time
from collections import deque

from PySide6.QtCore import Qt, QPoint, QTimer
from PySide6.QtGui import QAction, QCursor, QFont, QGuiApplication, QIcon, QPainter, QPixmap
from PySide6.QtWidgets import QInputDialog, QMenu, QSystemTrayIcon, QWidgetAction

from . import art, system
from .art import TOP, clamp
from .cat import Cat, FREE, QUIET_OK
from .desk_visit import LinkHub
from .config import (ACC_BODY, ACC_HEAD, ACC_LABEL, BUBBLE_FONT, BUBBLES, BODY_SHAPES, COAT_PRESETS,
                     DEFAULT_NAMES, IS_WIN, LOCK_PORT, MODES, MSG_APPS, POWER, SIZES, TALK_LEVELS, TITLE_FREQ,
                     USER_KEYS, level_of,
                     load_cfg, save_cfg, unlocked_acc)
from .sound import Sounds
from .toys import Box, Critter, LaserDot, Wand, YarnBall
from .ui import MENU_QSS, SettingsWindow, StatusRow


def pick_font():
    from PySide6.QtGui import QFontDatabase
    fams = set(QFontDatabase.families())
    for fam in ("Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "Hiragino Sans GB",
                "Noto Sans CJK SC", "Noto Sans SC", "Source Han Sans SC", "WenQuanYi Micro Hei"):
        if fam in fams:
            f = QFont(fam)
            break
    else:
        f = QFont()
    f.setPixelSize(13)
    f.setWeight(QFont.DemiBold)
    return f


def time_slot(now):
    hm = now.hour + now.minute / 60
    if 5 <= hm < 10:
        return "morning"
    if 11.5 <= hm < 13.5:
        return "noon"
    if 14 <= hm < 17:
        return "afternoon"
    if 17.5 <= hm < 21:
        return "evening"
    if hm >= 22:
        return "night"
    if hm < 4:
        return "late"
    return None


def tray_pixmap(size=64):
    pm = QPixmap(size, size)
    pm.fill(Qt.transparent)
    p = QPainter(pm)
    p.setRenderHint(QPainter.Antialiasing)
    p.scale(size / 64, size / 64)
    q = art.P(art.SIT, hx=0, hy=0, hrot=0, hs=1.0, eyes="happy", blush=1.0)
    p.translate(31, 36)
    p.scale(1.12, 1.12)
    art.draw_head(p, q, art.COLORS["calico"], "calico")
    p.end()
    return pm


HIDE_FREQ = {"often": "经常", "sometimes": "偶尔", "rare": "很少", "off": "不自己躲"}

class App:
    is_win = IS_WIN

    def __init__(self, qapp, host=None):
        self.qapp = qapp
        self.host = host                   # Host (cats + to-do in one process) or None
        self.todo_app = None               # the in-process DeskTodo, when it is running
        self.house = None                  # HouseWindow while the cats live in the house
        self.house_bg = None               # the house kept running hidden (its room stays open) while on the desktop
        self.cfg = load_cfg()
        self.apply_colors()
        self.font = pick_font()
        self.apply_font()
        self.icon = QIcon(tray_pixmap())
        self.q = system.new_queue()
        self.sounds = Sounds()
        self.apply_sound()
        self.on_battery = False
        self.power_index = None
        self.power = POWER[self.cfg["power"]]
        self.social_cool = time.monotonic() + 8
        self.hidden = False
        self.auto_hidden = False
        self.yarn = self.box = self.laser = self.wand = None
        self.critters = []
        self.platforms = []
        self.event_log = deque(maxlen=60)
        self.settings_win = None
        self.play_mode = None              # None | "mouse" | "laser" | "wand"
        self.weather = None
        self.weather_error = ""
        self.weather_said = {"morning": "", "rain_soon": 0.0, "now_tag": None, "temp": 0.0}
        self.holidays = []
        self.holiday_info = ""
        self.holiday_said = ""
        self.todo = None                   # list of DeskTodo tasks once read
        self.todo_path = ""
        self.todo_error = ""
        self.todo_nudged = {}
        self.todo_fired = set()
        self.todo_morning_day = ""
        self.todo_praise_t = 0.0
        self.msg_held = []
        self.msg_last = {}
        self.msg_count = 0
        self.focus = {"state": "off", "end": 0.0, "start": 0.0, "cycles": 0}
        self.ics_events, self.ics_fired, self.ics_error = [], set(), ""
        self.sys_state = {"warned_batt": False, "plugged": None, "online": None, "hot": 0, "hot_cool": 0.0}
        self.cpu_hist = deque(maxlen=4)
        self.tray = None
        self.order = None
        self.last_restack = 0.0
        self.update_info = None            # a downloaded update waiting (updater.py)
        self.update_snooze = 0.0
        system.mac_hide_dock_icon()

        scr = QGuiApplication.primaryScreen().availableGeometry()
        y0 = scr.bottom() + 1.0
        mid = scr.center().x()
        self.cats = []
        self.cats = [Cat(self, "calico", mid - 160, y0), Cat(self, "tabby", mid + 140, y0)]
        if self.mode == "full":
            for c in self.cats:
                c.fx, c.fy = c.random_spot(0, 300)
        self.restore_stats()
        self.apply_power()
        for c in self.cats:
            c.place()
            c.show()
            system.mac_window_setup(c)
        if self.cfg["acc"]["on"]:
            self.rotate_accessories(announce=False)
        else:
            for c in self.cats:
                self.apply_pins(c)
        self.apply_toys()

        slot = time_slot(datetime.datetime.now())
        self.last_slot = slot
        a, b = self.cats
        a.say(a.line(slot) if slot else "喵～", None, 0.5)
        b.say(random.choice(["咕咕！", "喵！", "我们来啦～"]), None, 1.6)

        self.last = time.monotonic()
        self.n = 0
        self.cur_last = QCursor.pos()
        self.cur_speed = 0.0
        self.cursor_idle = 0.0
        self.user_idle = 0.0
        self.idle_stage = 0
        self.active_t = 0.0
        now = time.monotonic()
        self.next_chat = now + random.uniform(20, 40)
        self.next_seek = now + random.uniform(120, 300)
        self.next_acc = now + self.cfg["acc"]["every"] * 60
        self.next_critter = now + random.uniform(40, 120)
        self.next_fs = self.next_plat = self.next_slow = 0.0
        self.next_outdoor = now + 20
        self.next_todo = now + random.uniform(8, 15) * 60
        self.fast_cool = 0.0

        self.flash = system.FlashHook(lambda proc, title: self.q.put(
            ("msg", {"app": system.classify_app(proc) or system.classify_app(title), "src": proc,
                     "texts": [], "via": "flash"})))
        self.bg = system.Background(self.q, lambda: self.cfg, lambda: self.power["poll"], system.LOCAL_TASKS)
        self.bg_net = system.Background(self.q, lambda: self.cfg, lambda: self.power["poll"], system.NET_TASKS)
        self.bg.start()
        self.bg_net.start()
        self.timer = QTimer()
        self.timer.setTimerType(Qt.PreciseTimer)
        self.timer.timeout.connect(self.tick)
        self.timer.start(int(1000 / self.power["fps"]))
        self.linkhub = LinkHub(self)
        from .work_mode import WorkMode
        self.work = WorkMode(self)
        from .desk_duty import DutyDesk
        self.desk = DutyDesk(self)                  # 键盘值班 (new model)
        self.make_tray()
        if self.cfg["house"].get("on"):
            self.open_house()
        if not self.cfg["house"].get("on") and self.cfg["house"].get("bg_run"):
            QTimer.singleShot(1500, self.start_house_bg)     # it was running in the background before the restart
        self.restore_hide()
        QTimer.singleShot(2500, self.announce_version)
        QTimer.singleShot(4000, system.refresh_autostart)

    # ==================================================================================
    # config helpers
    # ==================================================================================
    @property
    def mode(self):
        return self.cfg["mode"]

    @property
    def sc(self):
        v = self.cfg["size"]
        if isinstance(v, (int, float)):
            return clamp(float(v), 0.5, 2.2)
        return SIZES.get(v, 1.0)

    @property
    def names(self):
        return dict(DEFAULT_NAMES, **self.cfg.get("names", {}))

    # ---- how the cats call you ------------------------------------------------------------
    def titles(self, cat=None):
        u = self.cfg["user"]
        own = (u.get("per_cat") or {}).get(cat.kind, "").strip() if cat is not None else ""
        src = own or u.get("titles", "")
        out = [t.strip() for t in re.split(r"[,，、;；/\s]+", src) if t.strip()]
        return out or ["主人"]

    def title_for(self, cat=None):
        return random.choice(self.titles(cat))

    def title_ready(self):
        cool = TITLE_FREQ.get(self.cfg["user"].get("freq", 1), TITLE_FREQ[1])[2]
        return time.monotonic() - getattr(self, "title_said", -999) >= cool

    def address(self, cat, key, text):
        """Now and then put the title in front of / behind a line said to the user."""
        if key not in USER_KEYS:
            return text
        _, chance, cool = TITLE_FREQ.get(self.cfg["user"].get("freq", 1), TITLE_FREQ[1])
        now = time.monotonic()
        mine = self.titles(cat)
        if any(t in text for t in mine):
            self.title_said = now
            return text
        if now - getattr(self, "title_said", -999) < cool or random.random() > chance:
            return text
        self.title_said = now
        t = random.choice(mine)
        if random.random() < 0.65 or len(text) < 3:
            return "%s，%s" % (t, text)
        end = len(text)
        while end > 0 and text[end - 1] in "！？～…。!?~":
            end -= 1
        if end == 0:
            return "%s%s" % (t, text)
        return "%s，%s%s" % (text[:end], t, text[end:])

    @property
    def quiet(self):
        return self.focus_quiet or self.working

    @property
    def focus_quiet(self):
        return self.focus["state"] == "work" and self.cfg["focus"]["quiet"]

    @property
    def working(self):
        w = getattr(self, "work", None)
        return w is not None and w.on

    def get_cfg(self, path):
        node = self.cfg
        for k in path.split("."):
            node = node[k]
        return node

    def set_cfg(self, path, value, after=None):
        keys = path.split(".")
        node = self.cfg
        for k in keys[:-1]:
            node = node[k]
        node[keys[-1]] = value
        self.save()
        if after:
            after()

    def save(self):
        self.cfg["stats"] = {c.kind: c.stats for c in self.cats}
        self.cfg["saved_at"] = time.time()
        if getattr(self, "linkhub", None) is not None:
            self.linkhub.save_state()
        save_cfg(self.cfg)

    def restore_stats(self):
        st = self.cfg.get("stats", {})
        away = max(0.0, time.time() - (self.cfg.get("saved_at") or time.time()))
        for c in self.cats:
            if c.kind in st:
                c.stats.update({k: float(v) for k, v in st[c.kind].items() if k in c.stats})
            from .cat import HUNGER_RATE
            if c.stats["hunger"] < 60.0:           # while MeowCoo was closed: a bit hungry at most
                c.stats["hunger"] = min(60.0, c.stats["hunger"] + away * HUNGER_RATE)
            c.stats["energy"] = max(c.stats["energy"], min(85.0, c.stats["energy"] + away * 0.05))

    # ==================================================================================
    # geometry helpers
    # ==================================================================================
    def area_for_point(self, x, y):
        screens = QGuiApplication.screens()
        for s in screens:
            if s.geometry().contains(QPoint(int(x), int(y))):
                return s.availableGeometry()
        col = [s for s in screens if s.geometry().left() <= x <= s.geometry().right()]
        if col:
            s = min(col, key=lambda s: abs(s.geometry().center().y() - y))
            return s.availableGeometry()
        s = min(screens, key=lambda s: math.hypot(s.geometry().center().x() - x, s.geometry().center().y() - y))
        return s.availableGeometry()

    def floor_bounds_for(self, area, margin):
        left, right = area.left() + margin, area.right() - margin
        if self.cfg["multiscreen"] and len(QGuiApplication.screens()) > 1:
            for s in QGuiApplication.screens():
                g = s.availableGeometry()
                if g == area or g.bottom() < area.top() or g.top() > area.bottom():
                    continue
                if abs(g.right() + 1 - area.left()) <= 2:
                    left = g.left() + margin
                elif abs(g.left() - 1 - area.right()) <= 2:
                    right = g.right() - margin
        ymax = area.bottom() + 1.0
        ymin = ymax if self.mode == "edge" else area.top() + TOP + (art.GROUND + 4) * self.sc
        return left, right, ymin, ymax

    def other(self, c):
        return self.cats[1] if c is self.cats[0] else self.cats[0]

    def cat_by_kind(self, kind):
        return next(c for c in self.cats if c.kind == kind)

    def free_cats(self, states=QUIET_OK):
        return [c for c in self.cats if c.state in states and c.partner is None
                and c.reserved_by is None and not c.airborne]

    def night_now(self):
        if not self.cfg["night"]:
            return False
        now = datetime.datetime.now()
        w = self.weather
        if self.cfg.get("night_sun") and w and w["today"].get("sunset"):
            hm = now.strftime("%H:%M")
            rise, sset = w["today"]["sunrise"][11:16], w["today"]["sunset"][11:16]
            if rise and sset:
                return hm >= sset or hm < rise
        return now.hour >= 21 or now.hour < 6

    def is_hidden(self):
        return self.hidden or self.auto_hidden

    def all_windows(self):
        out = list(self.cats)
        for t in (self.yarn, self.laser, self.wand):
            if t is not None:
                out.append(t)
        if self.box is not None:
            out += [self.box.back, self.box.front]
        out += [c for c in self.critters if c.alive]
        hub = getattr(self, "linkhub", None)
        if hub is not None:
            out += hub.windows()
        return out

    # ==================================================================================
    # power, sound, affection
    # ==================================================================================
    def apply_power(self):
        idx = self.cfg["power"]
        if self.cfg["battery_save"] and self.on_battery:
            idx = min(idx, 1)
        if idx != self.power_index:
            old_ss = self.power["ss"]
            self.power_index = idx
            self.power = POWER[idx]
            if hasattr(self, "timer"):
                self.timer.setInterval(int(1000 / self.power["fps"]))
            if self.power["ss"] != old_ss:
                for c in self.cats:
                    c.cache.clear()
            if not self.power["critters"]:
                for cr in self.critters:
                    cr.dispose()
                self.critters = []

    def set_power(self, i):
        self.set_cfg("power", int(i), self.apply_power)

    def apply_sound(self):
        s = self.cfg["sound"]
        if s["on"]:
            self.sounds.configure(s["voice"], s["volume"])

    SOUND_EVENT = {"meow": "meow", "mew": "meow", "purr": "purr", "trill": "trill", "hiss": "hiss",
                   "eat": "eat", "chirp": "chirp", "chime": "chime", "clink": "house", "dishes": "house",
                   "door": "house", "snore": "house", "rain": "house", "tv": "house", "splash": "house",
                   "clap": "house", "pop": "house", "hit": "battle", "hit2": "battle", "whoosh": "battle",
                   "block": "battle", "boom": "battle", "oof": "battle", "rustle": "house"}

    def play_sound(self, name, cat=None, force=False):
        s = self.cfg["sound"]
        if not s["on"] and not force:
            return False
        if not force:
            if not s["events"].get(self.SOUND_EVENT.get(name, name), True):
                return False
            if name != "chime" and ((s["quiet_night"] and self.night_now())
                                    or (s["quiet_focus"] and self.quiet)):
                return False
        voice = s["voice"]
        if voice == "purr" and name in ("meow", "mew", "hiss", "chirp"):
            return False
        if voice == "soft" and name == "meow" and random.random() < 0.5:
            name = "trill"
        if voice == "chirpy" and name == "meow" and random.random() < 0.45:
            name = random.choice(("trill", "mew"))
        gap = {0: 9.0, 1: 4.5, 2: 2.0}.get(s["freq"], 4.5) if name in ("meow", "mew", "trill") else 1.2
        if self.SOUND_EVENT.get(name) == "battle":
            gap = {"whoosh": 0.12, "boom": 0.3, "oof": 1.0}.get(name, 0.08)
        elif name == "mew" and getattr(self, "house", None) is not None and \
                getattr(getattr(self.house, "world", None), "battle", None) is not None:
            gap = 1.2
        kind = cat.kind if cat is not None else "calico"
        return self.sounds.play(name, kind, 0.0 if force else gap)

    def battle_fps(self):
        """Frame rate while a fight is on screen: 40, or 20 in the lowest power mode."""
        return 20 if self.power_index == 0 else max(40, int(self.power["fps"]))

    def battle_timer(self):
        """Run the clock faster while a fight is on, back to the power setting afterwards."""
        h = self.house or self.house_bg
        bt = getattr(getattr(h, "world", None), "battle", None) if h is not None else None
        serving = h is not None and getattr(h, "net", None) is not None
        fps = self.battle_fps() if bt is not None and (serving or (not self.is_hidden() and h is self.house)) \
            else self.power["fps"]
        if h is self.house and h is not None and not self.is_hidden():
            try:
                if h.steering():
                    fps = max(fps, 30)            # (v26) steering a character: a steady 30 steps a second
            except Exception:
                pass
        iv = int(1000 / fps)
        if hasattr(self, "timer") and self.timer.interval() != iv:
            self.timer.setInterval(iv)

    def meow_chance(self):
        return {0: 0.25, 1: 0.5, 2: 0.85}.get(self.cfg["sound"]["freq"], 0.5)

    def test_sound(self, name):
        s = self.cfg["sound"]
        self.sounds.configure(s["voice"], s["volume"])
        if not self.sounds.ready():
            return False
        return self.play_sound(name, random.choice(self.cats), force=True)

    def level(self, cat):
        return level_of(self.cfg["affection"].get(cat.kind, 0))

    def add_aff(self, cat, n):
        before = self.level(cat)
        self.cfg["affection"][cat.kind] = self.cfg["affection"].get(cat.kind, 0) + n
        after = self.level(cat)
        if after > before:
            cat.say(cat.line("level_up"), None, 0.6)
            cat.spawn("sparkle", 3)
            cat.spawn("heart", 2)
            new = [ACC_LABEL[a] for a in unlocked_acc(after) if a not in unlocked_acc(before)]
            if new:
                cat.say(cat.line("unlock", items="、".join(new)), 3.2, 3.2)

    # ==================================================================================
    # main loop
    # ==================================================================================
    def tick(self):
        now = time.monotonic()
        dt = min(0.25, now - self.last)
        self.last = now
        self.n += 1
        try:
            self.drain_queue()
            self.track_cursor(dt)
            self.periodic(now, dt)
        except Exception as ex:
            print("periodic error:", repr(ex), file=sys.stderr)
        if self.house_bg is not None:
            try:
                self.house_bg.step(dt)
            except Exception as ex:
                print("background house error:", repr(ex), file=sys.stderr)
        if self.house is not None:
            # a shared room keeps running even while the cats are hidden (guests are in it)
            if not self.is_hidden() or getattr(self.house, "net", None) is not None:
                try:
                    self.house.step(dt)
                except Exception as ex:
                    print("house error:", repr(ex), file=sys.stderr)
            self.battle_timer()
            self.link_tick(dt)
            if self.n % int(self.power["fps"] * 60) == 0:
                self.save()
            return
        if self.house_bg is not None:
            self.battle_timer()
        if self.is_hidden():
            return
        try:
            self.director(dt, now)
        except Exception as ex:
            print("director error:", repr(ex), file=sys.stderr)
        try:
            self.work.tick(dt)
        except Exception as ex:
            print("work mode error:", repr(ex), file=sys.stderr)
        desk = getattr(self, "desk", None)
        if desk is not None:
            try:
                desk.tick(dt)
            except Exception as ex:
                print("desk duty error:", repr(ex), file=sys.stderr)
        for t in [self.yarn, self.box, self.laser, self.wand] + self.critters:
            if t is not None and t.alive:
                try:
                    t.update_toy(dt)
                except Exception as ex:
                    print("toy error:", repr(ex), file=sys.stderr)
        self.critters = [c for c in self.critters if c.alive]
        calm_div = self.power["calm"]
        for c in self.cats:
            try:
                if self.n % max(1, int(self.power["fps"])) == 0:
                    c.refresh_area()
                c.update_logic(dt)
                c.update_anim(dt)
            except Exception as ex:
                print("update error:", repr(ex), file=sys.stderr)
                c.interrupt()
                c.partner = c.reserved_by = None
                c.platform = None
                c.airborne, c.alt = False, 0.0
                c.set_state("idle", 2)
            c.place()
            if not c.is_calm() or self.n % calm_div == 0:
                c.update()
        self.link_tick(dt)
        self.restack()
        if self.n % int(self.power["fps"] * 60) == 0:
            self.save()

    def link_tick(self, dt):
        hub = getattr(self, "linkhub", None)
        if hub is not None:
            try:
                hub.tick(dt)
            except Exception as ex:
                print("link error:", repr(ex), file=sys.stderr)

    def restack(self, force=False):
        items = []
        box = self.box
        for c in self.cats:
            key = c.fy
            if box is not None and box.occupant is c:
                key = box.fy - 0.5
            elif c.platform is not None:
                key = c.fy + 0.05
            items.append((key, id(c), c))
        if box is not None:
            items += [(box.fy - 0.6, id(box.back), box.back), (box.fy - 0.4, id(box.front), box.front)]
        hub = getattr(self, "linkhub", None)
        for v in (hub.windows() if hub is not None else []):
            items.append((v.fy, id(v), v))
        if self.yarn is not None:
            items.append((self.yarn.fy + 0.1, id(self.yarn), self.yarn))
        for w in [self.laser, self.wand] + self.critters:
            if w is not None and w.alive:
                items.append((1e9, id(w), w))
        items.sort(key=lambda t: (t[0], t[1]))
        order = tuple(i for _, i, _ in items)
        now = time.monotonic()
        periodic = self.cfg["topmost"] and now - self.last_restack > 5
        if force or order != self.order or periodic:
            self.order = order
            self.last_restack = now
            for _, _, w in items:
                w.raise_()

    def drain_queue(self):
        for _ in range(50):
            try:
                kind, data = self.q.get_nowait()
            except Exception:
                return
            if kind == "msg":
                self.on_msg(data)
            elif kind == "sys":
                self.on_sys(data)
            elif kind == "cpu":
                self.on_cpu(data)
            elif kind == "ics":
                self.ics_events = data
                self.ics_error = ""
            elif kind == "ics_error":
                self.ics_error = data
            elif kind in ("todo", "todo_error") and self.todo_app is not None:
                pass                                   # live data from the to-do list wins over file reads
            elif kind == "todo":
                self.on_todo(data)
            elif kind == "todo_error":
                self.todo, self.todo_path, self.todo_error = None, data["path"], data["error"]
            elif kind == "weather":
                self.on_weather(data)
            elif kind == "weather_error":
                self.weather_error = data
            elif kind == "holidays":
                self.holidays = data["list"]
                self.holiday_info = data.get("error") or "已载入 %s 的节假日" % "、".join(data["countries"])
                self.check_holiday()

    def track_cursor(self, dt):
        cur = QCursor.pos()
        moved = math.hypot(cur.x() - self.cur_last.x(), cur.y() - self.cur_last.y())
        self.cur_last = cur
        self.cur_speed = self.cur_speed * 0.7 + (moved / dt if dt > 0 else 0) * 0.3
        if moved > 0.5:
            self.cursor_idle = 0.0
            if self.user_idle > 180 and self.cfg["seek"] and not self.is_hidden():
                for c in self.cats:
                    if c.state not in ("dragged", "fall", "boxed"):
                        c.seek_user("return", silent=(c is self.cats[1]))
                self.cats[1].say(self.cats[1].line("return"), None, 1.0)
            self.user_idle = 0.0
            self.idle_stage = 0
        else:
            self.cursor_idle += dt
            self.user_idle += dt
        if self.user_idle < 120:
            self.active_t += dt

    def periodic(self, now, dt):
        """Things that run even while the cats are hidden."""
        if self.hidden and self.n % 10 == 0:
            self.check_hide()
        poll = self.power["poll"]
        if now > self.next_fs:
            self.next_fs = now + 1.2 * poll
            hide = False
            ah = self.cfg["autohide"]
            if ah["fullscreen"] and system.fullscreen_active():
                hide = True
            apps = [a.strip().lower() for a in re.split(r"[,，;]+", ah["apps"]) if a.strip()]
            if apps and not hide:
                fg = system.foreground_app().lower()
                hide = bool(fg) and any(a in fg for a in apps)
            if hide != self.auto_hidden:
                self.auto_hidden = hide
                self.update_visibility()
        if self.cfg["toys"]["windows"] and now > self.next_plat:
            perched = any(c.platform is not None or c.state in ("climb", "climb_jump") for c in self.cats)
            self.next_plat = now + (0.25 if perched else 2.0) * poll
            # skip window tops so high that a cat sitting there would poke out of the screen
            need = TOP + (art.GROUND + 32) * self.sc
            self.platforms = [pl for pl in system.scan_platforms(int(150 * self.sc))
                              if pl["top"] - need >= self.area_for_point(
                                  (pl["left"] + pl["right"]) / 2, pl["top"] + 5).top()]
            for c in self.cats:
                if c.platform is not None:
                    c.platform_changed(self.platforms)
        self.focus_tick(now)
        if now > self.next_slow:
            self.next_slow = now + 2.0
            self.reminders_tick()
            self.update_badge(now)
        if self.todo is not None and self.n % max(1, int(self.power["fps"] * 2)) == 0:
            self.todo_tick(now)
        if now > self.next_outdoor:
            self.next_outdoor = now + 300
            self.check_holiday()
            self.weather_react()
        if self.cfg["acc"]["on"] and now > self.next_acc:
            self.next_acc = now + max(1, self.cfg["acc"]["every"]) * 60
            if not self.is_hidden():
                self.rotate_accessories()

    def update_visibility(self):
        hide = self.is_hidden()
        if self.house is not None:
            self.house.setVisible(not hide)
            hide = True
        for w in self.all_windows():
            if hide:
                w.hide()
            else:
                w.show()
                system.mac_window_setup(w)
        if not hide:
            self.last = time.monotonic()
            self.restack(force=True)

    # ==================================================================================
    # director: autonomous chatter, visits, hover, critters, yarn, reminders...
    # ==================================================================================
    def director(self, dt, now):
        cur = self.cur_last
        sc = self.sc
        buttons = QGuiApplication.mouseButtons()
        quiet = self.quiet
        if self.user_idle > 180 and self.idle_stage == 0:
            self.idle_stage = 1
            free = self.free_cats()
            if free and self.cfg["seek"] and not quiet:
                random.choice(free).seek_user("user_idle")
        if self.user_idle > 600 and self.idle_stage == 1:
            self.idle_stage = 2
            for c in self.free_cats(QUIET_OK + ("present",)):
                c.go_sleep(random.uniform(60, 120))

        for c in self.cats:
            if c.body_screen_rect().contains(cur.toPointF()) and not buttons and c.press is None:
                c.hover_t += dt
            else:
                c.hover_t, c.hover_stage = 0.0, 0
            if c.hover_stage == 0 and c.hover_t > 1.2 and c.state in FREE + ("present",) and c.partner is None:
                c.hover_stage = 1
                c.face_to(cur.x())
                c.say(c.line("hover"))
                c.spawn("q")
                if c.state in ("walk", "stand", "stretch"):
                    c.idle(3, 5)
            elif (c.hover_stage == 1 and c.hover_t > 5 and c.stats["mood"] > 45 and self.level(c) >= 2
                  and c.state in ("idle", "loaf", "present")):
                c.hover_stage = 2
                c.interrupt()
                c.set_state("belly", 4.5)
                c.say(c.line("belly"))

        if self.cur_speed > 2600 and now > self.fast_cool and not quiet:
            near = [c for c in self.free_cats(FREE) if math.hypot(c.fx - cur.x(), c.fy - cur.y()) < 420 * sc]
            if near and random.random() < 0.35:
                c = random.choice(near)
                c.play(now + 4, line=False)
                c.say(c.line("fast_mouse"))
                c.spawn("ex")
            self.fast_cool = now + 20

        if now > self.next_chat:
            lo_hi = {0: None, 1: (35, 80), 2: (12, 30)}.get(self.cfg["talk"])
            self.next_chat = now + (random.uniform(*lo_hi) if lo_hi else 60)
            if lo_hi and not quiet:
                self.chatter()

        if now > self.next_seek:
            span = {0: (420, 900), 1: (200, 480), 2: (100, 260)}.get(self.cfg["talk"], (200, 480))
            self.next_seek = now + random.uniform(*span)
            free = self.free_cats(FREE)
            if free and self.cfg["seek"] and self.user_idle < 60 and not quiet:
                random.choice(free).seek_user("visit")

        if self.n % max(1, int(self.power["fps"])) == 0:
            self.play_tick(now)

        if self.cfg["remind"] and self.active_t > self.cfg["remind_every"] * 60:
            free = self.free_cats(FREE + ("sleep",))
            if free and not quiet:
                self.active_t = 0.0
                random.choice(free).seek_user("remind")

        if self.n % int(self.power["fps"] * 30) == 0:
            slot = time_slot(datetime.datetime.now())
            if slot and slot != self.last_slot:
                free = self.free_cats()
                if free:
                    self.last_slot = slot
                    c = random.choice(free)
                    if self.cfg["seek"] and slot in ("late", "night", "noon") and not quiet:
                        c.seek_user("visit", silent=True)
                    text = c.line(slot)
                    mins = self.focus_today()
                    if slot == "evening" and mins:
                        text += " 今天专注了 %d 分钟～" % mins
                    c.say(text, None, 0.5)
            elif slot is None:
                self.last_slot = None

        # critters
        if self.cfg["toys"]["critters"] and self.power["critters"] and now > self.next_critter:
            self.next_critter = now + random.uniform(150, 420) * (1.5 if self.power_index <= 1 else 1)
            if len(self.critters) < 2 and not quiet:
                self.spawn_critter()
        if self.n % max(1, int(self.power["fps"] / 2)) == 0:
            for cr in self.critters:
                if not cr.alive or cr.hunter is not None:
                    continue
                if cr.kind == "bird":
                    if not cr.watched:
                        cands = [c for c in self.free_cats(FREE) if c.area == cr.area and abs(c.fx - cr.x_) < 500 * sc]
                        if cands:
                            min(cands, key=lambda c: abs(c.fx - cr.x_)).watch_bird(cr)
                    continue
                if not cr.catchable():
                    continue
                cands = [c for c in self.free_cats(FREE) if c.area == cr.area and c.platform is None
                         and math.hypot(c.fx - cr.x_, c.fy - cr.y_) < 800 * sc]
                if cands and random.random() < 0.5:
                    min(cands, key=lambda c: math.hypot(c.fx - cr.x_, c.fy - cr.y_)).start_hunt(cr)

        # a fast-rolling yarn ball tempts nearby cats
        ball = self.yarn
        if ball is not None and ball.speed > 140 * sc and random.random() < dt * 1.2:
            cands = [c for c in self.free_cats(FREE) if c.area == ball.area and c.platform is None
                     and math.hypot(c.fx - ball.fx, c.fy - ball.fy) < 500 * sc]
            if cands:
                random.choice(cands).start_toy()

    def chatter(self):
        free = [c for c in self.free_cats() if not c.bubble]
        if not free:
            return
        c = random.choice(free)
        o = self.other(c)
        s = c.stats
        if s["hunger"] > 70:
            key = "hungry"
        elif s["energy"] < 30:
            key = "sleepy"
        elif self.night_now() and random.random() < 0.3:
            key = "night_sleepy"
        elif o.state == "sleep" and random.random() < 0.5:
            key = "other_sleep"
        elif o.state == "eat":
            key = "other_eat"
        elif s["mood"] > 80 and random.random() < 0.3:
            key = "happy"
        elif (c.acc_h or c.acc_b) and random.random() < 0.12:
            c.say(c.line("acc_new", acc=ACC_LABEL[c.acc_h or c.acc_b]))
            return
        elif random.random() < 0.25:
            key = "other"
        else:
            key = "idle"
        c.say(c.line(key))
        if key in ("other", "other_sleep", "other_eat") and c.same_area(o):
            c.face_to(o.fx)

    # ==================================================================================
    # events from scripts / log watcher / system status
    # ==================================================================================
    def notify(self, title, msg):
        if self.tray is not None:
            self.tray.showMessage(title, msg, self.icon, 6000)

    # ---- message notifications ------------------------------------------------------------
    def msg_label(self, key):
        return MSG_APPS[key][0] if key in MSG_APPS else key

    def on_msg(self, ev):
        m = self.cfg["msg"]
        key = ev.get("app")
        if not m["on"] or key is None or key not in m["apps"]:
            return
        now = time.monotonic()
        via = ev.get("via")
        # a flashing taskbar button repeats; one toast + one flash for the same message count once
        if now - self.msg_last.get(key, -99) < (25 if via == "flash" else 4):
            return
        self.msg_last[key] = now
        self.msg_count += 1
        label = self.msg_label(key)
        texts = ev.get("texts") or []
        preview = ""
        if m["preview"] and texts:
            preview = "：" + " · ".join(texts[:2])
        self.event_log.append((time.time(), label, (" · ".join(texts[:2]) if m["preview"] else "") or "新消息"))
        if m["tray"]:
            self.notify(label, " · ".join(texts[:2]) if (m["preview"] and texts) else "有新消息")
        if (m["focus_hold"] and self.focus_quiet) or self.is_hidden():
            self.msg_held.append(label)
            return
        self.announce_msg(key, label, preview, ev.get("count"))

    def announce_msg(self, key, label, preview="", count=None):
        cats = [c for c in self.cats if c.state not in ("dragged", "fall")]
        if not cats:
            return
        c = random.choice([x for x in cats if x.state in FREE + ("sleep", "present", "loaf")] or cats)
        if count and count > 1:
            text = c.line("msg_many", app=label, n=count)
        else:
            text = c.line("msg", app=label)
        if preview:
            text = label + preview
        self.play_sound("chime", c)
        if self.cfg["msg"]["run"]:
            c.seek_user("msg", text=text)
        else:
            c.face_to(self.cur_last.x())
            c.say(text, 4.0)
        c.spawn("mail")

    def release_held_msgs(self):
        if not self.msg_held:
            return
        held, self.msg_held = self.msg_held, []
        apps = "、".join(sorted(set(held), key=held.index))
        c = random.choice(self.cats)
        self.play_sound("chime", c)
        c.seek_user("msg", text=c.line("msg_held", n=len(held), apps=apps))
        c.spawn("mail")

    def test_msg(self):
        self.announce_msg("teams", "Teams", "：（这是一条测试消息）" if self.cfg["msg"]["preview"] else "")

    def msg_state(self):
        m = self.cfg["msg"]
        if not m["on"]:
            return "未开启"
        if IS_WIN:
            parts = []
            parts.append("系统通知：%s" % ("已连接" if self.bg.toasts.available() and not self.bg.toasts.error
                                         else (self.bg.toasts.error or "找不到通知数据库")))
            parts.append("任务栏闪烁：%s" % ("已连接" if self.flash.ok else "不可用"))
            return "；".join(parts) + "；本次运行共收到 %d 条" % self.msg_count
        if system.IS_MAC:
            return "读取程序坞角标（Dock 上的红色数字）；本次运行共收到 %d 条" % self.msg_count
        return "当前系统暂不支持"

    def on_sys(self, data):
        st = self.sys_state
        if "battery" in data:
            bat = data["battery"]
            was = self.on_battery
            self.on_battery = bat is not None and not bat[1]
            if self.on_battery != was:
                self.apply_power()
            if bat is not None:
                pct, plugged = bat
                if st["plugged"] is False and plugged:
                    c = random.choice(self.cats)
                    c.say(c.line("charging"))
                    c.spawn("sparkle", 2)
                    st["warned_batt"] = False
                if not plugged and pct <= 20 and not st["warned_batt"]:
                    st["warned_batt"] = True
                    free = self.free_cats() or self.cats
                    c = random.choice(free)
                    c.say(c.line("battery_low", pct=pct), 3.5)
                    if c.state in FREE:
                        c.set_state("loaf", 10)
                if pct > 25:
                    st["warned_batt"] = False
                st["plugged"] = plugged
        if "online" in data:
            on = data["online"]
            if st["online"] is not None and on != st["online"]:
                c = random.choice(self.cats)
                c.say(c.line("net_up" if on else "net_down"))
                c.spawn("sparkle" if on else "q")
            st["online"] = on

    def on_cpu(self, v):
        st = self.sys_state
        self.cpu_hist.append(v)
        now = time.monotonic()
        if len(self.cpu_hist) >= 3 and min(list(self.cpu_hist)[-3:]) > 85 and not st["hot"] and now > st["hot_cool"]:
            st["hot"] = 1
            st["hot_cool"] = now + 600
            free = self.free_cats(FREE)
            if free and not self.quiet:
                c = random.choice(free)
                c.set_state("pant", 7)
                c.say(c.line("cpu_hot"))
        elif st["hot"] and v < 50:
            st["hot"] = 0
            free = self.free_cats(FREE)
            if free and not self.quiet:
                c = random.choice(free)
                c.say(c.line("cpu_cool"))

    def refresh_background(self, *tasks):
        self.bg.refresh(*tasks)
        self.bg_net.refresh(*tasks)

    def ics_state(self):
        if not self.cfg["ics"]:
            return "未设置"
        if self.ics_error:
            return "读取失败：%s" % self.ics_error
        return "接下来 36 小时内有 %d 个日程" % len(self.ics_events)

    # ==================================================================================
    # weather & holidays
    # ==================================================================================
    def temp_unit(self):
        u = self.cfg["weather"]["unit"]
        if u == "auto":
            from PySide6.QtCore import QLocale
            return "F" if QLocale().measurementSystem() == QLocale.ImperialUSSystem else "C"
        return u

    def fmt_temp(self, c):
        if c is None:
            return "?"
        if self.temp_unit() == "F":
            return "%d°F" % round(c * 9 / 5 + 32)
        return "%d°C" % round(c)

    def weather_text(self, short=False):
        w = self.weather
        if not self.cfg["weather"]["on"]:
            return ""
        if not w:
            return ("天气：%s" % self.weather_error) if self.weather_error and not short else ""
        desc = system.wmo(w["code"])[0]
        t = w["today"]
        if short:
            return "%s %s" % (desc, self.fmt_temp(w["temp"]))
        rain = "，降水概率 %d%%" % t["rain"] if t["rain"] else ""
        return "%s%s %s（%s~%s%s）" % (w["place"] + " " if w["place"] else "", desc, self.fmt_temp(w["temp"]),
                                     self.fmt_temp(t["lo"]), self.fmt_temp(t["hi"]), rain)

    def weather_tag(self):
        w = self.weather
        if not w or not self.cfg["weather"]["on"]:
            return None
        tag = system.wmo(w["code"])[1]
        t = w.get("temp")
        if tag in ("rain", "storm", "snow"):
            return "rain" if tag == "storm" else tag
        if t is not None and t >= 30:
            return "hot"
        if t is not None and t <= 3:
            return "cold"
        return "clear" if tag == "clear" else None

    def on_weather(self, w):
        old = self.weather
        self.weather = w
        self.weather_error = ""
        if self.tray is not None:
            self.tray.setToolTip("猫猫咕咕 · %s & %s\n%s" % (
                self.names["calico"], self.names["tabby"], self.weather_text()))
        if old is None or system.wmo(old["code"])[1] != system.wmo(w["code"])[1]:
            if self.cfg["acc"]["on"] and self.weather_outfit() is not None:
                self.rotate_accessories()
        self.weather_react()

    def weather_react(self):
        """Morning forecast, rain warnings, sudden rain/snow/heat. Runs on every weather update."""
        w, cfg = self.weather, self.cfg["weather"]
        if not w or not cfg["on"] or self.is_hidden() or self.quiet:
            return
        free = self.free_cats(FREE + ("sleep",)) or []
        if not free:
            return
        c = random.choice(free)
        said = self.weather_said
        today = datetime.date.today().isoformat()
        now = datetime.datetime.now()
        tag = system.wmo(w["code"])[1]
        if cfg["morning"] and said["morning"] != today and 6 <= now.hour < 12 and self.user_idle < 60:
            said["morning"] = today
            t = w["today"]
            rain = "，降水 %d%%" % t["rain"] if t["rain"] >= 30 else ""
            c.seek_user("visit", text=c.line("weather_morning", desc=system.wmo(t["code"])[0],
                                             lo=self.fmt_temp(t["lo"]), hi=self.fmt_temp(t["hi"]), rain=rain))
            return
        if cfg["rain"] and tag not in ("rain", "storm", "snow") and w["rain_soon"] >= 60 \
                and time.time() - said["rain_soon"] > 3 * 3600:
            said["rain_soon"] = time.time()
            c.seek_user("visit", text=c.line("rain_soon", p=w["rain_soon"]))
            c.spawn("drop")
            return
        if said["now_tag"] is not None and tag != said["now_tag"] and cfg["rain"]:
            if tag in ("rain", "storm"):
                c.say(c.line("rain_now"))
                c.spawn("drop")
            elif tag == "snow":
                c.say(c.line("snow_now"))
                c.spawn("sparkle", 2)
        said["now_tag"] = tag
        t = w.get("temp")
        if cfg["extreme"] and t is not None and time.time() - said["temp"] > 4 * 3600:
            if t >= 33:
                said["temp"] = time.time()
                c.say(c.line("hot", temp=self.fmt_temp(t)))
                if c.state in FREE:
                    c.set_state("pant", 6)
            elif t <= -5:
                said["temp"] = time.time()
                c.say(c.line("cold", temp=self.fmt_temp(t)))

    def holidays_on(self, day):
        iso = day.isoformat()
        names = []
        for h in self.holidays:
            if h["date"] == iso and h["name"] not in names:
                names.append(h["name"])
        return names

    def check_holiday(self):
        if not self.cfg["holiday"]["on"] or self.is_hidden():
            return
        now = datetime.datetime.now()
        today = now.date()
        key = today.isoformat()
        if self.holiday_said == key or now.hour < 7:
            return
        names = self.holidays_on(today)
        tomorrow = self.holidays_on(today + datetime.timedelta(days=1))
        if not names and not (tomorrow and now.hour >= 17):
            return
        free = self.free_cats(FREE + ("sleep",))
        if not free:
            return
        self.holiday_said = key
        c = random.choice(free)
        if names:
            c.seek_user("visit", text=c.line("holiday", name="、".join(names[:2])))
            c.spawn("sparkle", 3)
            if self.cfg["acc"]["on"] and self.festival_outfit():
                self.rotate_accessories()
        else:
            c.say(c.line("holiday_tomorrow", name="、".join(tomorrow[:2])), 4.0)

    def next_holiday_text(self):
        today = datetime.date.today().isoformat()
        nxt = sorted((h for h in self.holidays if h["date"] >= today), key=lambda h: h["date"])
        if not nxt:
            return self.holiday_info or ""
        h = nxt[0]
        days = (datetime.date.fromisoformat(h["date"]) - datetime.date.today()).days
        when = "今天" if days == 0 else "%d 天后" % days
        return "下一个节日：%s %s（%s，%s）" % (h["date"], h["name"], h["cc"], when)

    # ==================================================================================
    # DeskTodo (read-only)
    # ==================================================================================
    @staticmethod
    def todo_short(title, n=14):
        title = " ".join(title.split())
        return title if len(title) <= n else title[:n - 1] + "…"

    def todo_open(self):
        return [t for t in (self.todo or []) if not t["done"] and t["title"]]

    def todo_groups(self):
        """(overdue, today, later-with-date, undated) open tasks, each sorted sensibly."""
        today = datetime.date.today()
        over, tod, later, none = [], [], [], []
        for t in self.todo_open():
            d = t["due"]
            if d is None:
                none.append(t)
            elif d.date() < today or (t["has_time"] and d < datetime.datetime.now() - datetime.timedelta(minutes=30)):
                over.append(t)
            elif d.date() == today:
                tod.append(t)
            else:
                later.append(t)
        key = (lambda t: (-t["priority"], t["due"] or datetime.datetime.max))
        over.sort(key=key)
        tod.sort(key=lambda t: (not t["has_time"], t["due"], -t["priority"]))
        later.sort(key=lambda t: (t["due"], -t["priority"]))
        none.sort(key=lambda t: -t["priority"])
        return over, tod, later, none

    def on_todo(self, data):
        old = {t["id"]: t for t in (self.todo or [])} if self.todo is not None else None
        self.todo, self.todo_path, self.todo_error = data["tasks"], data["path"], ""
        if old is None or not self.cfg["todo"]["praise"]:
            return
        newly = [t for t in self.todo if t["done"] and t["id"] in old and not old[t["id"]]["done"]]
        if not newly or self.is_hidden() or time.monotonic() - self.todo_praise_t < 20:
            return
        self.todo_praise_t = time.monotonic()
        c = random.choice(self.free_cats(FREE + ("sleep", "present", "loaf")) or self.cats)
        over, tod, _, _ = self.todo_groups()
        if not over and not tod and any(t["due"] and t["due"].date() == datetime.date.today() for t in newly):
            text = c.line("todo_all_done")
        else:
            text = c.line("todo_done", t=self.todo_short(newly[-1]["title"]))
        c.face_to(self.cur_last.x())
        c.say(text, 3.5)
        c.spawn("sparkle", 3)
        c.spawn("heart", 2)
        if c.state in FREE:
            c.set_state("happy", 2.0)
        self.add_aff(c, 1)

    def todo_pick(self):
        """The task most worth a gentle nudge, rotating so the same one isn't repeated."""
        now = time.monotonic()
        over, tod, later, none = self.todo_groups()
        tomorrow = datetime.date.today() + datetime.timedelta(days=1)
        soon_hi = [t for t in later if t["priority"] >= 2 and t["due"].date() <= tomorrow]
        pools = [("todo_overdue", over), ("todo_today", tod), ("todo_high", soon_hi),
                 ("todo_high", [t for t in none if t["priority"] >= 2]), ("todo_nudge", none)]
        for key, pool in pools:
            fresh = [t for t in pool if now - self.todo_nudged.get(t["id"], -1e9) > 3 * 3600]
            if fresh:
                return key, fresh[0]
        return None, None

    def todo_nudge(self, force=False):
        key, t = self.todo_pick()
        if t is None:
            if force:
                c = random.choice(self.cats)
                c.say(c.line("todo_none") if self.todo is not None else (self.todo_error or "还没读到待办"), 3.0)
            return False
        self.todo_nudged[t["id"]] = time.monotonic()
        cats = [c for c in self.cats if c.state not in ("dragged", "fall")] or self.cats
        c = random.choice([x for x in cats if x.state in FREE + ("loaf", "present")] or cats)
        text = c.line(key, t=self.todo_short(t["title"]))
        c.seek_user("todo", text=text, tid=t["id"])
        return True

    def todo_tick(self, now):
        cfg = self.cfg["todo"]
        if not cfg["on"] or self.is_hidden():
            return
        dt_now = datetime.datetime.now()
        # timed tasks: come over a little before they are due
        if cfg["due"]:
            lead = datetime.timedelta(minutes=cfg["lead"])
            for t in self.todo_open():
                if not t["has_time"]:
                    continue
                k = (t["id"], t["due"])
                if k in self.todo_fired:
                    continue
                if t["due"] - lead <= dt_now < t["due"] + datetime.timedelta(minutes=20):
                    self.todo_fired.add(k)
                    mins = int((t["due"] - dt_now).total_seconds() // 60)
                    c = random.choice([x for x in self.cats if x.state not in ("dragged", "fall")] or self.cats)
                    name = self.todo_short(t["title"])
                    text = c.line("todo_soon", t=name, m=mins) if mins >= 1 else c.line("todo_now", t=name)
                    self.play_sound("chime", c)
                    c.seek_user("todo", text=text, tid=t["id"])
                    self.todo_nudged[t["id"]] = now
                    return
        if self.quiet:
            return
        # morning overview, the first time you are at the computer after 6:00
        day = dt_now.date().isoformat()
        if cfg["morning"] and self.todo_morning_day != day and 6 <= dt_now.hour < 13 and self.user_idle < 30:
            over, tod, _, _ = self.todo_groups()
            self.todo_morning_day = day
            if tod or over:
                free = self.free_cats(FREE + ("sleep", "loaf")) or self.cats
                c = random.choice(free)
                after = []
                if tod:
                    names = "、".join(self.todo_short(t["title"], 10) for t in tod[:3])
                    after.append(c.line("todo_morning_list", list=names))
                    if over:
                        after.append(c.line("todo_overdue_count", n=len(over)))
                first = c.line("todo_morning", n=len(tod)) if tod else c.line("todo_overdue_count", n=len(over))
                c.seek_user("todo", text=first, after=after)
                return
        # an occasional nudge
        if now > self.next_todo:
            self.next_todo = now + max(5, cfg["every"]) * 60 * random.uniform(0.75, 1.3)
            if self.user_idle < 90 and self.free_cats(FREE + ("loaf",)):
                self.todo_nudge()

    def todo_menu(self, m):
        live = self.todo_app is not None
        tm = self.styled_menu("待办", m)
        if self.todo is None:
            self.add(tm, self.todo_error or "正在读取…", lambda: None, enabled=False)
        else:
            over, tod, later, none = self.todo_groups()
            self.add(tm, "今天 %d 件%s" % (len(tod), "，过期 %d 件" % len(over) if over else ""), lambda: None,
                     enabled=False)
            shown = (over + tod + later + none)[:8]
            for t in shown:
                when = ""
                if t["due"] is not None:
                    d = t["due"]
                    if d.date() == datetime.date.today():
                        when = d.strftime("%H:%M") if t["has_time"] else "今天"
                    else:
                        when = d.strftime("%m-%d")
                    if t in over:
                        when = "过期 " + when
                mark = "★ " if t["priority"] >= 3 else ""
                self.add(tm, "%s%s%s" % (mark, self.todo_short(t["title"], 22), "   " + when if when else ""),
                         lambda tid=t["id"]: self.todo_show(tid))
            if live and shown:
                dm = self.styled_menu("完成…", tm)
                for t in shown:
                    self.add(dm, "✓ " + self.todo_short(t["title"], 24), lambda tid=t["id"]: self.todo_complete(tid))
                tm.addMenu(dm)
        tm.addSeparator()
        if live or self.host is not None:
            self.add(tm, "添加待办…", self.todo_quick_add)
        self.add(tm, "提醒我一件", lambda: self.todo_nudge(force=True))
        self.add(tm, "打开待办窗口", lambda: self.todo_show())
        if live:
            self.add(tm, "关闭待办窗口（程序）", self.todo_app.exit)
        self.add(tm, "让猫提醒待办", lambda: self.toggle("todo.on", lambda: self.refresh_background("todo")),
                 self.cfg["todo"]["on"])
        m.addMenu(tm)

    # ---- the in-process to-do list (when both run together) ----
    def attach_todo(self, todo):
        if self.todo_app is todo:
            return
        self.todo_app = todo
        self.bg.todo_paused = True                 # live data from now on, no need to poll the file
        todo.changed.connect(self.push_todo)
        self.push_todo()

    def detach_todo(self):
        self.todo_app = None
        self.bg.todo_paused = False
        self.refresh_background("todo")

    def push_todo(self):
        todo = self.todo_app
        if todo is None or todo.exiting:
            return
        from desktodo import store
        self.on_todo({"path": store.tasks_path(), "tasks": todo.snapshot()})

    def announce_version(self):
        """Right after an update: one cat says which version this is and when it was made."""
        from .config import VERSION, VERSION_DATE
        if self.cfg.get("seen_version") == VERSION:
            return
        self.cfg["seen_version"] = VERSION
        self.save()
        if not self.cats or self.is_hidden():
            return
        self.cats[0].say("现在是 %s 版（%s 更新）" % (VERSION, VERSION_DATE), 6.0, 0.5)

    # ---- in-app updates (the updater lives in the host: host.updater) ----------------------------------------------
    def updater(self):
        return getattr(self.host, "updater", None) if self.host is not None else None

    def update_ready(self, info):
        """A new version is downloaded and checked: a cat tells you; clicking it (or the badge) opens the 更新 window."""
        self.update_info = info
        self.update_snooze = 0.0
        v = info["version"]
        if self.house is not None:
            self.house.flash("⬆ 猫猫咕咕 %s 准备好啦：托盘菜单 → ⬆ 更新到 %s" % (v, v), 8)
            return
        if self.cats and not self.is_hidden():
            self.cats[0].say("新版本 %s 准备好啦～点我更新" % v, 8.0, 0.3, sticky=True)

    def update_badge(self, now):
        up = self.updater()
        want = None
        if self.update_info and up is not None and up.state == "ready" and now > self.update_snooze \
                and self.house is None:
            want = "⬆ 新版本 %s，点我更新" % self.update_info["version"]
        for i, c in enumerate(self.cats):
            if i == 0 and want and (c.badge is None or c.badge.startswith("⬆")):
                c.badge = want
            elif c.badge and c.badge.startswith("⬆") and (not want or i != 0):
                c.badge = None

    def update_clicked(self, cat):
        """Click on a cat that shows the update note: open the 更新 window."""
        if not self.update_info:
            return False
        b = cat.bubble
        if (cat.badge or "").startswith("⬆") or (b and b["text"].startswith("新版本 ")):
            cat.bubble = None
            self.host.show_update()
            return True
        return False

    def snooze_update(self, hours=3.0):
        self.update_snooze = time.monotonic() + hours * 3600
        self.update_badge(time.monotonic())

    def clear_update_note(self):
        self.update_info = None
        self.update_badge(time.monotonic())

    def room_state(self):
        """'host' when a two-player room of mine is open, 'guest' when I am in somebody's house, else None."""
        for h in (self.house, self.house_bg):
            net = getattr(h, "net", None) if h is not None else None
            if net is not None:
                return "guest" if net.is_client else "host"
        return None

    def before_update(self):
        """Quitting for an update: a room I host opens again by itself after the restart (same port and code)."""
        if self.room_state() == "host":
            self.cfg["house"]["reopen_room"] = True
        self.save()

    def shared_todo_event(self, kind, who, title, list_name):
        if not self.cats:
            return
        short = title if len(title) <= 18 else title[:17] + "…"
        if kind == "done":
            text = random.choice(("✅ %s把「%s」做完啦", "✅ %s搞定了「%s」~")) % (who, short)
        else:
            text = "📝 %s在「%s」里加了：%s" % (who, list_name, short)
        now = time.monotonic()
        wait = max(0.0, getattr(self, "shared_say_t", 0.0) - now)      # several at once: one after another
        self.shared_say_t = now + wait + 7.5
        c = random.choice(self.cats)
        c.say(text, 7.0, wait)
        if kind == "done" and wait == 0 and self.house is None:
            c.spawn("sparkle", 1)

    def todo_complete(self, tid):
        if self.todo_app is not None:
            self.todo_praise_t = 0.0
            self.todo_app.complete_id(tid)

    def todo_quick_add(self):
        if self.todo_app is None and self.host is not None:
            if not self.host.open_todo(show=False):
                return
        if self.todo_app is not None:
            self.todo_app.show_quick_add()

    def todo_show(self, tid=None):
        if self.host is not None:
            if self.todo_app is None and not self.host.open_todo(show=True):
                return False
            if self.todo_app is not None:
                if tid:
                    self.todo_app.reveal(tid)
                else:
                    self.todo_app.show_main()
                return True
        if system.todo_show_window():
            return True
        exe = self.cfg["todo"].get("exe", "").strip()
        if exe and os.path.exists(exe):
            try:
                if IS_WIN:
                    os.startfile(exe)
                else:
                    import subprocess
                    subprocess.Popen(["open", exe] if system.IS_MAC else [exe])
                return True
            except Exception:
                pass
        c = random.choice(self.cats)
        c.say(c.line("todo_open_fail"), 2.5)
        return False

    def todo_state(self):
        if not self.cfg["todo"]["on"]:
            return "未开启"
        if self.todo is None:
            return self.todo_error or "正在读取…"
        over, tod, later, none = self.todo_groups()
        how = "待办正在一起运行（实时同步）" if self.todo_app is not None else "读取文件：%s" % self.todo_path
        return "%s\n未完成 %d 件（今天 %d，过期 %d，以后 %d，无日期 %d）" % (
            how, len(over) + len(tod) + len(later) + len(none), len(tod), len(over), len(later), len(none))

    # ==================================================================================
    # focus (pomodoro)
    # ==================================================================================
    def focus_today(self):
        return int(self.cfg["focus_log"].get(datetime.date.today().isoformat(), 0))

    def _log_focus(self, minutes):
        if minutes < 1:
            return
        day = datetime.date.today().isoformat()
        self.cfg["focus_log"][day] = self.cfg["focus_log"].get(day, 0) + int(minutes)
        keep = sorted(self.cfg["focus_log"])[-60:]
        self.cfg["focus_log"] = {k: self.cfg["focus_log"][k] for k in keep}
        self.save()

    def focus_text(self):
        f = self.focus
        if f["state"] == "off":
            mins = self.focus_today()
            return "今日专注 %d 分钟" % mins if mins else ""
        left = max(0, int(f["end"] - time.monotonic()))
        label = {"work": "专注中", "short": "休息中", "long": "长休息"}[f["state"]]
        return "%s %02d:%02d" % (label, left // 60, left % 60)

    def focus_start(self, minutes=None):
        if self.focus["state"] == "work":
            self._log_focus((time.monotonic() - self.focus["start"]) / 60)
        m = minutes or self.cfg["focus"]["work"]
        now = time.monotonic()
        self.focus.update(state="work", end=now + m * 60, start=now)
        c = random.choice(self.cats)
        c.say(c.line("focus_start"), 2.5)
        for c in self.cats:
            if c.state in FREE + ("present", "seek", "play", "toy"):
                c.interrupt()
                c.set_state("loaf", random.uniform(20, 40))

    def focus_break(self, long=False):
        if self.focus["state"] == "work":
            self._log_focus((time.monotonic() - self.focus["start"]) / 60)
        m = self.cfg["focus"]["long" if long else "short"]
        self.focus.update(state="long" if long else "short", end=time.monotonic() + m * 60)
        for c in self.cats:
            c.badge = None
        self.release_held_msgs()

    def focus_stop(self):
        if self.focus["state"] == "work":
            self._log_focus((time.monotonic() - self.focus["start"]) / 60)
        self.focus.update(state="off")
        for c in self.cats:
            c.badge = None
        self.release_held_msgs()

    def focus_tick(self, now):
        f = self.focus
        if f["state"] == "off":
            return
        badge = self.focus_text() if self.cfg["focus"]["badge"] else None
        for c in self.cats:
            c.badge = badge if c is self.cats[0] else None
        if now < f["end"]:
            return
        if f["state"] == "work":
            self._log_focus((f["end"] - f["start"]) / 60)
            f["cycles"] += 1
            for c in self.cats:
                self.add_aff(c, 5)
            long = f["cycles"] % max(2, self.cfg["focus"]["every"]) == 0
            self.focus_break(long)
            self.notify("专注完成", "完成第 %d 个番茄，休息 %d 分钟吧～" % (
                f["cycles"], self.cfg["focus"]["long" if long else "short"]))
            self.play_sound("chime", self.cats[0])
            if not self.is_hidden():
                a, b = self.cats
                a.seek_user("remind", text=a.line("focus_end"))
                if b.state in FREE + ("loaf", "sleep"):
                    b.set_state("stretch", 2.2)
        else:
            if self.cfg["focus"]["auto_next"]:
                self.focus_start()
                self.notify("继续专注", "新一轮开始啦")
            else:
                self.focus_stop()
                self.notify("休息结束", "要开始下一轮吗？")
                if not self.is_hidden():
                    c = random.choice(self.cats)
                    c.seek_user("remind", text=c.line("break_end"))
                    c.say(c.line("next_round"), 3.5, 4.0)

    # ==================================================================================
    # reminders & calendar
    # ==================================================================================
    def add_reminder(self, text, repeat="once"):
        text = text.strip()
        now = datetime.datetime.now()
        m = re.match(r"^\+?(\d+)\s*(分钟后|分钟|min|m)?\s+(.+)$", text)
        if text.startswith("+") or (m and m.group(2)):
            if not m:
                return "格式：+10 喝水"
            when = now + datetime.timedelta(minutes=int(m.group(1)))
            body = m.group(3)
            repeat = "once"
        else:
            m = re.match(r"^(\d{1,2})\s*[:：点]\s*(\d{1,2})?\s*分?\s+(.+)$", text)
            if not m:
                return "格式：15:00 开会 / 9点 打卡 / +10 喝水"
            hh, mm = int(m.group(1)), int(m.group(2) or 0)
            if not (0 <= hh < 24 and 0 <= mm < 60):
                return "时间不对"
            when = now.replace(hour=hh, minute=mm, second=0, microsecond=0)
            if repeat == "once" and when <= now:
                when += datetime.timedelta(days=1)
            body = m.group(3)
        if not body.strip():
            return "请写提醒内容"
        self.cfg["reminders"].append({"time": when.strftime("%H:%M"), "text": body.strip()[:40],
                                      "repeat": repeat, "date": when.date().isoformat(), "last": ""})
        self.save()
        c = random.choice(self.cats)
        c.say("记住啦：%s %s" % (when.strftime("%H:%M"), body.strip()[:16]))
        return None

    def reminders_tick(self):
        now = datetime.datetime.now()
        today = now.date().isoformat()
        keep, changed = [], False
        for r in self.cfg["reminders"]:
            try:
                hh, mm = map(int, r["time"].split(":"))
            except Exception:
                changed = True
                continue
            due = now.replace(hour=hh, minute=mm, second=0, microsecond=0)
            rep = r.get("repeat", "once")
            today_ok = (rep == "daily" or (rep == "weekdays" and now.weekday() < 5)
                        or (rep == "once" and r.get("date") == today))
            if today_ok and due <= now < due + datetime.timedelta(minutes=10) and r.get("last") != today:
                r["last"] = today
                changed = True
                self.fire_reminder(r["text"])
                if rep == "once":
                    continue
            if rep == "once" and r.get("date", today) < today:
                changed = True
                continue
            keep.append(r)
        if changed:
            self.cfg["reminders"] = keep
            self.save()
        lead = datetime.timedelta(minutes=self.cfg["ics_lead"])
        for key, start, summary in self.ics_events:
            if key in self.ics_fired:
                continue
            if start - lead <= now < start + datetime.timedelta(minutes=5):
                self.ics_fired.add(key)
                mins = max(0, int((start - now).total_seconds() // 60))
                self.fire_reminder("%s %s" % (summary[:24], "还有 %d 分钟" % mins if mins else "开始啦"))

    def fire_reminder(self, text):
        self.event_log.append((time.time(), "提醒", text))
        self.notify("提醒", text)
        self.play_sound("chime", self.cats[0])
        if self.is_hidden():
            return
        cats = [c for c in self.cats if c.state not in ("dragged", "fall")]
        if cats:
            c = random.choice([x for x in cats if x.state in FREE + ("sleep",)] or cats)
            c.seek_user("reminder", text="提醒：" + text)

    # ==================================================================================
    # accessories & appearance
    # ==================================================================================
    def acc_pool(self, cat):
        a = self.cfg["acc"]
        items = list(ACC_LABEL) if a.get("all", True) else unlocked_acc(max(1, self.level(cat)))
        off = set(a.get("off", []))
        return [x for x in items if x not in off] or items

    def weather_outfit(self):
        """(head, body) suggested by the current weather, or None."""
        w = self.weather
        if not w or not self.cfg["acc"].get("weather", True) or not self.cfg["weather"]["on"]:
            return None
        tag = system.wmo(w["code"])[1]
        t = w.get("temp")
        if tag in ("rain", "storm"):
            return ("rainhat", "raincoat")
        if tag == "snow" or (t is not None and t <= 3):
            return (random.choice(("beanie", "earmuffs")), "scarf")
        if t is not None and t >= 30 and w.get("is_day"):
            return (random.choice(("glasses", "straw")), None)
        return None

    def festival_outfit(self):
        if not self.cfg["acc"].get("festival"):
            return None
        today = datetime.date.today()
        md = today.strftime("%m-%d")
        if "12-20" <= md <= "12-26":
            return ("santa", "scarf")
        names = " ".join(h["name"] + " " + (h.get("en") or "") for h in self.holidays
                         if h["date"] == today.isoformat())
        if any(k in names for k in ("春节", "Spring Festival", "元宵", "Lantern")):
            return ("bow", "scarf")
        if md == "10-31":
            return ("wizard", "cape")
        if any(k in names for k in ("New Year", "元旦")):
            return ("party", "bowtie")
        return None

    def apply_accessories(self):
        if self.cfg["acc"]["on"]:
            self.rotate_accessories()
            self.next_acc = time.monotonic() + self.cfg["acc"]["every"] * 60
        else:
            for c in self.cats:
                c.acc_h = c.acc_b = None
                self.apply_pins(c)
                c.cache.clear()

    def apply_pins(self, c):
        pin = self.cfg["acc"].get("pin", {}).get(c.kind, {})
        for slot, attr in (("h", "acc_h"), ("b", "acc_b")):
            v = pin.get(slot)
            if v == "none":
                setattr(c, attr, None)
            elif v and v in ACC_LABEL:
                setattr(c, attr, v)

    def rotate_accessories(self, announce=True):
        slot = self.cfg["acc"]["slot"]
        talker = random.choice(self.cats)
        special = self.festival_outfit() or self.weather_outfit()
        for c in self.cats:
            old = (c.acc_h, c.acc_b)
            if special:
                c.acc_h, c.acc_b = special
            else:
                items = self.acc_pool(c)
                heads = [a for a in items if a in ACC_HEAD and a != c.acc_h] or [a for a in items if a in ACC_HEAD]
                bodies = [a for a in items if a in ACC_BODY and a != c.acc_b] or [a for a in items if a in ACC_BODY]
                if slot == "head" and heads:
                    c.acc_h, c.acc_b = random.choice(heads), None
                elif slot == "body" and bodies:
                    c.acc_h, c.acc_b = None, random.choice(bodies)
                elif slot == "both":
                    c.acc_h = random.choice(heads) if heads else None
                    c.acc_b = random.choice(bodies) if bodies else None
                else:
                    pick = random.choice(heads + bodies)
                    c.acc_h, c.acc_b = (pick, None) if pick in ACC_HEAD else (None, pick)
            self.apply_pins(c)
            if announce and (c.acc_h, c.acc_b) != old:
                c.spawn("sparkle", 2)
                if c is talker and c.state not in ("sleep", "dragged") and not self.quiet and (c.acc_h or c.acc_b):
                    key = "weather_outfit" if special else "acc_new"
                    c.say(c.line(key, acc=ACC_LABEL[c.acc_h or c.acc_b]))

    def set_pin(self, kind, slot, value):
        self.cfg["acc"].setdefault("pin", {}).setdefault(kind, {})[slot] = value
        self.save()
        self.apply_accessories()

    def toggle_acc_item(self, name, on):
        off = set(self.cfg["acc"].get("off", []))
        if on:
            off.discard(name)
        else:
            off.add(name)
        self.cfg["acc"]["off"] = sorted(off)
        self.save()

    # ---- coat / eyes / body shape / bubbles ----------------------------------------------
    def apply_colors(self):
        look = self.cfg["look"]
        merged = {}
        for kind in ("calico", "tabby"):
            preset = COAT_PRESETS[kind].get(look["coat"].get(kind, ""), {})
            merged[kind] = dict(preset, **self.cfg["colors"].get(kind, {}))
            if look["eye"].get(kind):
                merged[kind]["eye"] = look["eye"][kind]
            if look["eye2"].get(kind):
                merged[kind]["eye2"] = look["eye2"][kind]
        art.apply_colors(merged)
        for c in getattr(self, "cats", []):
            c.cache.clear()
            c.update()
        if hasattr(self, "tray") and self.tray is not None:
            self.icon = QIcon(tray_pixmap())
            self.tray.setIcon(self.icon)

    def set_coat(self, kind, preset):
        self.cfg["look"]["coat"][kind] = preset
        for k in list(self.cfg["colors"].get(kind, {})):
            if k not in ("eye", "eye2"):
                del self.cfg["colors"][kind][k]
        self.save()
        self.apply_colors()

    def set_eye(self, kind, which, color):
        self.cfg["look"][which][kind] = color
        self.cfg["colors"].get(kind, {}).pop(which, None)
        self.save()
        self.apply_colors()

    def set_color(self, kind, key, value):
        cols = self.cfg["colors"].setdefault(kind, {})
        if key is None:
            cols.clear()
            self.cfg["look"]["coat"].pop(kind, None)
            self.cfg["look"]["eye"].pop(kind, None)
            self.cfg["look"]["eye2"].pop(kind, None)
        else:
            cols[key] = value
        self.save()
        self.apply_colors()

    def body_shape(self, kind):
        return BODY_SHAPES.get(self.cfg["look"]["shape"].get(kind, "标准"), (1.0, 1.0))

    def bubble_style(self):
        return BUBBLES.get(self.cfg["look"]["bubble"], BUBBLES["奶油"])

    def apply_font(self):
        self.bubble_font = QFont(self.font)
        self.bubble_font.setPixelSize(BUBBLE_FONT.get(self.cfg["look"]["font"], 13))
        for c in getattr(self, "cats", []):
            c.update()

    def rename_to(self, cat, name):
        name = name.strip()[:8]
        if name and name != cat.name:
            self.cfg.setdefault("names", {})[cat.kind] = name
            cat.say("我叫%s啦～" % name)
            self.save()
            if self.house is not None:
                self.house.refresh_look()

    def rename(self, cat):
        system.mac_activate()
        new, ok = QInputDialog.getText(None, "改名", "给%s起个新名字：" % cat.name, text=cat.name)
        if ok:
            self.rename_to(cat, new)

    # ==================================================================================
    # toys
    # ==================================================================================
    def apply_toys(self):
        t = self.cfg["toys"]
        a = self.cats[0]
        sc = self.sc
        if t["yarn"] and self.yarn is None:
            xmin, xmax, _, ymax = self.floor_bounds_for(a.area, 30 * sc)
            fy = ymax if self.mode == "edge" else a.fy
            self.yarn = YarnBall(self, clamp(a.fx + 140 * sc, xmin, xmax), fy)
            self.yarn.place()
            self.yarn.appear()
            self.yarn.kick(random.choice((-1, 1)) * 200 * sc, 200 * sc)
        elif not t["yarn"] and self.yarn is not None:
            self.yarn.dispose()
            self.yarn = None
        if t["box"] and self.box is None:
            b = self.cats[1]
            xmin, xmax, _, ymax = self.floor_bounds_for(b.area, 80 * sc)
            fy = ymax if self.mode == "edge" else b.fy
            self.box = Box(self, clamp(b.fx - 220 * sc, xmin, xmax), fy)
            self.box.place()
            self.box.appear()
        elif not t["box"] and self.box is not None:
            box, self.box = self.box, None
            occ = box.occupant
            box.occupant = None
            if occ is not None:
                occ.set_state("idle", 1)
                occ.jump(380, random.choice((-1, 1)) * 140 * sc)
            box.dispose()
        if not t["critters"]:
            for cr in self.critters:
                cr.dispose()
            self.critters = []
        if not t["windows"]:
            for c in self.cats:
                if c.platform is not None:
                    c.leave_platform()
            self.platforms = []
        self.restack(force=True)

    def toggle_toy(self, key):
        self.cfg["toys"][key] = not self.cfg["toys"][key]
        self.save()
        self.apply_toys()

    def spawn_critter(self, kind=None):
        if self.is_hidden():
            return
        kind = kind or random.choice(["butterfly"] * 4 + ["bug"] * 4 + ["bird"] * 2)
        c = random.choice(self.cats)
        cr = Critter(self, kind, c.area)
        cr.update_toy(0.0)
        cr.appear()
        self.critters.append(cr)
        self.restack(force=True)

    def critter_caught(self, cr):
        pass

    def toy_target(self):
        if self.laser is not None and self.laser.alive:
            return self.laser.pos_
        if self.wand is not None and self.wand.alive:
            return self.wand.pos_
        return None

    def laser_waypoint(self, x, y):
        c = random.choice(self.cats)
        a = c.area
        sc = self.sc
        if self.mode == "edge":
            yy = a.bottom() - random.choice((random.uniform(5, 40), random.uniform(5, 40), random.uniform(80, 260))) * sc
        else:
            yy = random.uniform(a.top() + 60, a.bottom() - 10)
        xx = clamp(c.fx + random.uniform(-420, 420) * sc, a.left() + 30, a.right() - 30)
        return xx, yy

    PLAY_LABEL = {"mouse": "跟着鼠标跑", "laser": "激光笔", "wand": "逗猫棒"}

    def set_play(self, mode):
        """Switch a play mode on; it stays on until switched off (mode=None or the same mode again)."""
        if self.house is not None and mode is not None:
            self.house.world.wand_play()
            return
        if mode == self.play_mode:
            mode = None
        old, self.play_mode = self.play_mode, mode
        if old == "laser" and self.laser is not None:
            self.laser.dispose()
            self.laser = None
        if old == "wand" and self.wand is not None:
            self.wand.dispose()
            self.wand = None
        if mode == "laser":
            self.laser = LaserDot(self, float("inf"))
            self.laser.appear()
        elif mode == "wand":
            self.wand = Wand(self)
            self.wand.appear()
        if mode is None:
            players = [c for c in self.cats if c.state == "play"]
            for c in players:
                c.timer = 0
            if players:
                players[0].say(players[0].line("play_stop"), None, 0.8)
        else:
            for c in self.cats:
                if c.state not in ("dragged", "fall", "sleep", "eat"):
                    c.play(None, kind={"mouse": "play"}.get(mode, mode))
        self.restack(force=True)
        if self.settings_win is not None:
            self.settings_win.sync_play()

    def stop_laser(self):
        if self.play_mode == "laser":
            self.set_play(None)

    def toggle_wand(self):
        self.set_play("wand")

    def play_tick(self, now):
        """While a play mode is on, rested cats come back to play."""
        if self.play_mode is None or self.quiet:
            return
        for c in self.free_cats(FREE + ("happy", "land")):
            if now > c.play_rest_until and c.stats["energy"] > 12 and c.platform is None:
                c.play(None, line=random.random() < 0.3, kind={"mouse": "play"}.get(self.play_mode, self.play_mode))

    def show_toy_menu(self, toy, pos):
        m = self.styled_menu()
        if toy is self.yarn:
            self.add(m, "踢一下", toy.clicked)
            self.add(m, "收起毛线球", lambda: self.toggle_toy("yarn"))
        elif toy is self.box:
            if toy.occupant is not None:
                self.add(m, "把%s请出来" % toy.occupant.name, lambda: toy.occupant and toy.occupant.leave_box())
            self.add(m, "收起纸箱", lambda: self.toggle_toy("box"))
        system.mac_activate()
        m.exec(pos)

    def open_settings(self, page=None):
        if self.settings_win is None:
            self.settings_win = SettingsWindow(self)
        if page is not None:
            self.settings_win.go(page)
        system.mac_activate()
        self.settings_win.show()
        self.settings_win.raise_()
        self.settings_win.activateWindow()
        self.settings_win.refresh_live()

    # ==================================================================================
    # actions
    # ==================================================================================
    def call_here(self):
        if self.house is not None:
            system.mac_activate()
            self.house.show()
            self.house.raise_()
            self.house.world.call_cats()
            return
        cur = QCursor.pos()
        for c, o in zip(self.cats, (-0.42, 0.42)):
            if c.state not in ("dragged", "fall"):
                ty = cur.y() + 78 * self.sc if self.mode == "full" else self.floor_bounds_for(c.area, 0)[3]
                c.come_to(cur.x() + o * c.width(), ty)

    def feed_all(self, kind=None):
        if self.house is not None:
            self.house.world.feed_all(kind)
            return
        for c in self.cats:
            c.feed(kind)

    def default_food(self):
        from .house_cats import FOODS
        k = self.cfg["house"].get("food", "dry")
        return k if k in FOODS else "dry"

    def food_menu(self, m, cat=None):
        """(v27) One 喂 ▸: meals go in the bowls for both cats, treats go to this cat (both from the tray);
        ♥ marks favourites."""
        from .house_cats import FOODS, TREATS, TREAT_LIMIT, taste
        fm = self.styled_menu("喂", m)
        both = list(self.cats)
        cats = [cat] if cat is not None else both

        def mark(k, who):
            fav = [c.name for c in who if taste(c, k) == "love"]
            return ("  ♥ " + "、".join(fav) if len(who) > 1 else "  ♥") if fav else ""
        self.add(fm, "正餐（两只一起）", lambda: None, enabled=False)
        for k, label in FOODS.items():
            self.add(fm, "　" + label + mark(k, both) + ("（平时）" if k == self.default_food() else ""),
                     lambda k=k: self.feed_all(k))
        fm.addSeparator()
        left = min(TREAT_LIMIT - c.treats_today() for c in cats)
        self.add(fm, "零食%s（今天还能吃 %d 次）" % (" · 给" + cat.name if cat is not None else "", max(0, left)),
                 lambda: None, enabled=False)

        def treat(k):
            if self.house is not None:                   # in the house a family member brings it
                w = self.house.world
                for hc in [x for x in w.cats if getattr(x, "kind", None) in [c.kind for c in cats]]:
                    w.give_treat(hc, k)
            else:
                for c in cats:
                    c.feed(k)
        for k, label in TREATS.items():
            self.add(fm, "　" + label + mark(k, cats), lambda k=k: treat(k))
        fm.addSeparator()
        dm = self.styled_menu("平时喂什么", fm)
        for k, label in FOODS.items():
            self.add(dm, label, lambda k=k: self.set_cfg("house.food", k), k == self.default_food())
        fm.addMenu(dm)
        m.addMenu(fm)

    def social(self, cat, what):
        o = self.other(cat)
        if {"dragged", "fall"} & {o.state, cat.state}:
            return
        for c in (cat, o):
            if c.platform is not None:
                c.leave_platform()
            if c.state in ("boxed", "box_jump"):
                c.leave_box(force=True)
                c.idle(1, 2)
        if cat.area != o.area:
            cat.say("找不到它…", 1.6)
            return
        stalker, o.reserved_by = o.reserved_by, None
        if stalker is not None and stalker is not cat:
            stalker.interrupt()
            stalker.idle()
        if what == "chase":
            cat.start_chase(o)
        else:
            cat.begin_social(o, what)

    def set_mode(self, mode):
        if mode == self.mode:
            return
        self.cfg["mode"] = mode
        for c in self.cats:
            if c.state in ("dragged",):
                continue
            c.interrupt()
            c.partner = c.reserved_by = None
            if c.platform is not None:
                continue
            if mode == "edge":
                ymax = c.floor_bounds()[3]
                if c.fy < ymax - 1:
                    c.alt += ymax - c.fy
                    c.fy = ymax
                    c.valt = c.vx = c.vfy = 0.0
                    c.airborne = True
                    c.set_state("fall", 1e9)
                    continue
                c.fy = ymax
            c.idle(1, 2)
        if mode == "full":
            for c in self.cats:
                if c.platform is None and c.state == "idle":
                    c.set_state("walk", 12, to=c.random_spot(150, 400))
        self.save()

    def set_size(self, name):
        self.cfg["size"] = name
        for c in self.cats:
            c.cache.clear()
            c.resize_to_scale()
            c.refresh_area()
        if self.yarn is not None:
            self.yarn.resize_to_scale()
        if self.box is not None:
            self.box.resize_to_scale()
        self.save()

    def set_talk(self, level):
        self.cfg["talk"] = int(level)
        self.next_chat = time.monotonic() + 5
        self.save()

    def apply_topmost(self):
        on = self.cfg["topmost"]
        for w in self.all_windows():
            w.setWindowFlag(Qt.WindowStaysOnTopHint, on)
            if not self.is_hidden():
                w.show()
                system.mac_window_setup(w)

    def toggle(self, key, after=None):
        self.set_cfg(key, not self.get_cfg(key), after)

    def toggle_autostart(self):
        try:
            system.set_autostart(not system.autostart_enabled())
        except Exception as ex:
            print("autostart error:", ex, file=sys.stderr)

    # ---- 藏起来 (a timer / alarm: the cats come back by themselves) ----
    def hide_for(self, minutes=None, until=None, note=""):
        """minutes / until (epoch seconds); neither = until called back. note: said when they come back."""
        if until is None:
            until = -1 if minutes is None else time.time() + minutes * 60
        self.cfg["hide"].update(until=round(until), note=(note or "").strip()[:40])
        self.save()
        self.hidden = True
        self.update_visibility()

    def hide_custom(self):
        from .hide_timer import HideDialog
        system.mac_activate()
        h = self.cfg["hide"]
        dlg = HideDialog(h.get("last", ""), "")
        if dlg.exec() and dlg.when is not None:
            h["last"] = dlg.edit.text().strip()[:30]
            self.hide_for(until=dlg.when.timestamp(), note=dlg.note.text())

    def hide_more(self, minutes):
        h = self.cfg["hide"]
        if self.hidden and h.get("until", 0) > 0:
            h["until"] = round(max(time.time(), h["until"]) + minutes * 60)
            self.save()

    def hide_left(self):
        """Seconds until the cats come back, -1 = until called, None = not hidden by the timer."""
        if not self.hidden:
            return None
        u = self.cfg["hide"].get("until", 0)
        return -1 if u < 0 else max(0.0, u - time.time()) if u > 0 else None

    def hide_status(self):
        from .hide_timer import left_text, when_text
        left = self.hide_left()
        if left is None:
            return ""
        if left < 0:
            return "直到叫它们出来"
        when = datetime.datetime.fromtimestamp(self.cfg["hide"]["until"])
        return "还剩 %s · %s 出来" % (left_text(left), when_text(when))

    def check_hide(self):
        if self.hidden:
            u = self.cfg["hide"].get("until", 0)
            if 0 < u <= time.time():
                self.unhide(by_timer=True)

    def restore_hide(self):
        """Still hiding from before the restart?"""
        u = self.cfg["hide"].get("until", 0)
        if u < 0 or u > time.time():
            self.hidden = True
            self.update_visibility()
        elif u:
            note = self.cfg["hide"].get("note", "")
            self.cfg["hide"].update(until=0, note="")
            if note:                                # the alarm went off while the program was closed
                QTimer.singleShot(4000, lambda: self.fire_reminder(note + " ⏰"))

    def unhide(self, by_timer=False):
        h = self.cfg["hide"]
        note = h.get("note", "")
        if h.get("until") or note:
            h.update(until=0, note="")
            self.save()
        if not self.hidden:
            return
        self.hidden = False
        self.update_visibility()
        if note and by_timer:
            self.fire_reminder(note + " ⏰")
            return
        if by_timer:
            self.play_sound("chime", self.cats[0])
        for c in self.cats:
            c.say("喵～我回来啦")

    def hide_menu(self, m):
        hm = self.styled_menu("藏起来", m)
        self.add(hm, "15 分钟", lambda: self.hide_for(15))
        self.add(hm, "1 小时", lambda: self.hide_for(60))
        self.add(hm, "直到我叫出来", lambda: self.hide_for(None))
        hm.addSeparator()
        self.add(hm, "自定义…（多久 / 几点 / 到点提醒）", self.hide_custom)
        m.addMenu(hm)

    def quick_reminder(self):
        system.mac_activate()
        text, ok = QInputDialog.getText(None, "添加提醒", "例如：15:00 开会　/　+10 喝水　/　9点 打卡")
        if ok and text.strip():
            err = self.add_reminder(text)
            if err:
                self.cats[0].say(err, 3)

    # ---- the cat house ----------------------------------------------------------------
    def open_house(self):
        system.mac_activate()                       # opened on purpose: come to the front
        if self.house is not None:
            self.house.show()
            self.house.raise_()
            return
        if self.house_bg is not None:              # it kept running in the background: bring it back
            h, self.house_bg = self.house_bg, None
            if self.play_mode is not None:
                self.set_play(None)
            for c in self.cats:
                c.bubble = None
                c.pending = []
            self.house = h
            self.cfg["house"]["on"] = True
            self.cfg["house"]["bg_run"] = False
            self.save()
            self.update_visibility()
            h.show()
            h.raise_()
            system.mac_window_setup(h)
            if self.settings_win is not None:
                self.settings_win.refresh_live()
            return
        from .house import HouseWindow
        self.linkhub.dismiss_visitors()
        if self.play_mode is not None:
            self.set_play(None)
        for c in self.cats:
            c.bubble = None
            c.pending = []
        self.house = HouseWindow(self)
        if self.cfg["house"].pop("reopen_room", False):
            self.save()
            QTimer.singleShot(2000, self.auto_room)          # it was open when MeowCoo restarted for an update
        elif self.cfg["house"].get("net_auto"):
            # this computer keeps a room open whenever the house is open (e.g. the home PC)
            QTimer.singleShot(2000, self.auto_room)
        if self.cfg["house"].get("on") is not True:
            self.cfg["house"]["on"] = True
            self.save()
        self.update_visibility()
        self.house.show()
        system.mac_window_setup(self.house)
        if self.settings_win is not None:
            self.settings_win.refresh_live()

    def auto_room(self, h=None):
        h = h or self.house
        if h is None or h.net is not None or h not in (self.house, self.house_bg):
            return
        port = int(self.cfg["house"].get("net_port") or 47650)
        if not h.host_net(port, quiet=True):
            QTimer.singleShot(60000, lambda: self.auto_room(h))   # the port may still be busy: try again later

    def start_house_bg(self):
        """Start the house hidden with its room open (it was running in the background when MeowCoo quit,
        e.g. the home PC was restarted or MeowCoo updated)."""
        if self.house is not None or self.house_bg is not None or not self.cats:
            return
        from .house import HouseWindow
        h = HouseWindow(self)
        h.hide()
        self.house_bg = h
        if self.cfg["house"].pop("reopen_room", False):
            self.save()
        QTimer.singleShot(1500, lambda: self.auto_room(h))
        if self.settings_win is not None:
            self.settings_win.refresh_live()

    def close_choice(self, h):
        """Back to the desktop while a room is open: keep the house running in the background?
        True = background, False = close it, None = cancelled."""
        net = getattr(h, "net", None)
        if net is None:
            return False
        pref = self.cfg["house"].get("bg_choice", "ask")
        if pref in ("bg", "close"):
            return pref == "bg"
        from PySide6.QtWidgets import QCheckBox, QMessageBox
        system.mac_activate()
        box = QMessageBox(h)
        box.setWindowTitle("回到桌面")
        who = ""
        if not net.is_client and net.connected():
            who = "（%s 正在房间里）" % "、".join(net.guest_names())
        box.setText("小屋的联机房间还开着%s。\n回到桌面时，小屋要怎么办？" % who if not net.is_client else
                    "你正在别人的小屋里做客。\n回到桌面时，要保持连接吗？")
        bg = box.addButton("后台继续运行（房间不关）" if not net.is_client else "后台保持连接", QMessageBox.AcceptRole)
        close = box.addButton("关闭小屋" + ("和房间" if not net.is_client else "（离开）"), QMessageBox.DestructiveRole)
        box.addButton("取消", QMessageBox.RejectRole)
        remember = QCheckBox("记住我的选择（可以在 设置 → 猫咪小屋 里改）")
        box.setCheckBox(remember)
        box.exec()
        hit = box.clickedButton()
        if hit not in (bg, close):
            return None
        if remember.isChecked():
            self.cfg["house"]["bg_choice"] = "bg" if hit is bg else "close"
            self.save()
        return hit is bg

    def close_house(self, background=None):
        """Back to the desktop. background: True keeps the house (and its room) running hidden,
        False closes it, None asks when a room is open."""
        h = self.house
        if h is None:
            return
        if background is None:
            background = self.close_choice(h)
            if background is None:
                return
        if background:
            self.house, self.house_bg = None, h
            h.save_geom()
            h.hide()
            self.cfg["house"]["on"] = False
            # a room I host keeps going after a restart too (not when I am a guest somewhere)
            self.cfg["house"]["bg_run"] = h.net is not None and not h.net.is_client
            self.save()
            self.last = time.monotonic()
            self.update_visibility()
            for c in self.cats:
                c.interrupt()
                c.set_state("idle", 1.0)
            self.cats[0].say("小屋在后台继续开着～" if h.net is not None else "小屋在后台继续过日子～", None, 0.4)
            if self.settings_win is not None:
                self.settings_win.refresh_live()
            return
        self.house = None
        self.cfg["house"]["bg_run"] = False
        try:
            h.stop_net()
        except Exception as ex:
            print("close house net:", ex, file=sys.stderr)
        h.save_geom()
        for hc in h.world.cats:              # desktop cats keep the outfit / mood they had at home
            hc.release_spot()
        h.hide()
        h.deleteLater()
        self.cfg["house"]["on"] = False
        self.save()
        self.last = time.monotonic()
        self.update_visibility()
        for c in self.cats:
            c.interrupt()
            c.set_state("idle", 1.0)
        self.cats[0].say(random.choice(["出门玩咯～", "回到桌面啦", "小屋先关门～"]), None, 0.4)
        if self.settings_win is not None:
            self.settings_win.refresh_live()

    def stop_house_bg(self):
        """Close the house that runs in the background (and its room)."""
        h, self.house_bg = self.house_bg, None
        self.cfg["house"]["bg_run"] = False
        self.save()
        if h is None:
            return
        try:
            h.stop_net()
        except Exception as ex:
            print("close house net:", ex, file=sys.stderr)
        for hc in h.world.cats:
            hc.release_spot()
        h.deleteLater()
        self.cats[0].say("后台的小屋关门啦～", None, 0.3)

    def toggle_house(self):
        if self.house is None:
            self.open_house()
        else:
            self.close_house()

    def quit(self):
        if self.host is not None:
            self.host.close_cats()
        else:
            self.shutdown()
            self.qapp.quit()

    def quit_all(self):
        if self.host is not None:
            self.host.quit_all()
        else:
            self.quit()

    def shutdown(self):
        """Stop everything the cats own (the to-do list may keep running in the same process)."""
        if getattr(self, "closed", False):
            return
        self.closed = True
        try:
            self.linkhub.shutdown()
        except Exception as ex:
            print("link shutdown:", repr(ex), file=sys.stderr)
        self.save()
        self.timer.stop()
        for b in (self.bg, self.bg_net):
            b.stop_ev.set()
        try:
            self.flash.stop()
        except Exception:
            pass
        if self.settings_win is not None:
            self.settings_win.close()
            self.settings_win = None
        if self.house is not None:
            self.house.save_geom()
            self.house.hide()
            self.house.deleteLater()
            self.house = None
        if self.house_bg is not None:
            try:
                self.house_bg.stop_net()
            except Exception:
                pass
            self.house_bg.deleteLater()
            self.house_bg = None
        self.play_mode = None
        for w in self.all_windows():
            w.hide()
            w.deleteLater()
        self.cats = []
        self.critters = []
        self.yarn = self.box = self.laser = self.wand = None
        if self.tray is not None:
            self.tray.hide()
            self.tray.deleteLater()
            self.tray = None
        if self.todo_app is not None:
            try:
                self.todo_app.changed.disconnect(self.push_todo)
            except Exception:
                pass
            self.todo_app = None

    # ==================================================================================
    # menus
    # ==================================================================================
    def styled_menu(self, title=None, parent=None):
        m = QMenu(title, parent) if title else QMenu(parent)
        m.setWindowFlags(m.windowFlags() | Qt.FramelessWindowHint | Qt.NoDropShadowWindowHint)
        m.setAttribute(Qt.WA_TranslucentBackground)
        m.setStyleSheet(MENU_QSS)
        f = QFont(self.font)
        f.setPixelSize(13)
        f.setWeight(QFont.Normal)
        m.setFont(f)
        return m

    def toggle_desk(self):
        self.set_cfg("desk.on", not self.cfg["desk"].get("on", True))

    def set_model(self, model):
        """猫咪模型: "new" (real_poses / art_real), "real" (the 3D sprites, real3d) or "classic" (art.py)."""
        self.set_cfg("look.model", model)
        for c in self.cats:
            c.cache.clear()
            c.nst = c.nst_pure = c.nblend_from = None
            c.n_head = None
            c.hit_img = None
            c.update()

    def add(self, m, label, fn, checked=None, enabled=True):
        a = QAction(label, m)
        if checked is not None:
            a.setCheckable(True)
            a.setChecked(bool(checked))
        a.setEnabled(enabled)
        a.triggered.connect(lambda _=False: fn())
        m.addAction(a)
        return a

    def play_menu(self, m, cat=None):
        if self.house is not None:
            self.add(m, "家人陪猫玩逗猫棒", self.house.world.wand_play)
            return
        pm = self.styled_menu("玩", m)
        for mode, label in self.PLAY_LABEL.items():
            self.add(pm, label, lambda md=mode: self.set_play(md), self.play_mode == mode)
        if self.play_mode is not None:
            self.add(pm, "不玩了", lambda: self.set_play(None))
        pm.addSeparator()
        if self.yarn is not None:
            self.add(pm, "踢一下毛线球", self.yarn.clicked)
        self.add(pm, "召唤一只小动物", self.spawn_critter)
        o = self.other(cat) if cat is not None else None
        if o is not None:                               # (v27) 和X互动 lives here now
            pm.addSeparator()
            self.add(pm, "和%s一起" % o.name, lambda: None, enabled=False)
            for label, what in (("打招呼", "greet"), ("聊天", "chat"), ("蹭蹭", "nuzzle"),
                                ("帮它舔毛", "groom"), ("打闹", "spar"), ("追逐游戏", "chase")):
                self.add(pm, "　" + label, lambda w=what: self.social(cat, w))
        m.addMenu(pm)

    def focus_menu(self, m):
        fm = self.styled_menu("专注", m)
        info = self.focus_text()
        if info:
            self.add(fm, info, lambda: None, enabled=False)
        self.add(fm, "开始专注 %d 分钟" % self.cfg["focus"]["work"], self.focus_start)
        self.add(fm, "休息 %d 分钟" % self.cfg["focus"]["short"], self.focus_break)
        if self.focus["state"] != "off":
            self.add(fm, "停止", self.focus_stop)
        m.addMenu(fm)

    def remind_menu(self, m):
        rm = self.styled_menu("提醒", m)
        self.add(rm, "添加提醒…", self.quick_reminder)
        for r in self.cfg["reminders"][:8]:
            self.add(rm, "%s  %s" % (r["time"], r["text"]), lambda: None, enabled=False)
        self.add(rm, "休息 / 喝水提醒", lambda: self.toggle("remind"), self.cfg["remind"])
        m.addMenu(rm)

    def elements_menu(self, m, house=False):
        em = self.styled_menu("新元素", m)
        t = self.cfg["toys"]
        if not house:                                   # toys on the desktop
            self.add(em, "毛线球", lambda: self.toggle_toy("yarn"), t["yarn"])
            self.add(em, "纸箱", lambda: self.toggle_toy("box"), t["box"])
            self.add(em, "小动物（蝴蝶 / 小鸟 / 瓢虫）", lambda: self.toggle_toy("critters"), t["critters"])
            self.add(em, "在窗口上走", lambda: self.toggle_toy("windows"), t["windows"])
            em.addSeparator()
        self.add(em, "装饰轮换（每 %d 分钟）" % self.cfg["acc"]["every"], lambda: self.toggle("acc.on", self.apply_accessories),
                 self.cfg["acc"]["on"])
        self.add(em, "根据天气换装", lambda: self.toggle("acc.weather", self.apply_accessories),
                 self.cfg["acc"]["weather"])
        self.add(em, "夜间模式", lambda: self.toggle("night"), self.cfg["night"])
        em.addSeparator()
        self.add(em, "音效", lambda: self.toggle("sound.on", self.apply_sound), self.cfg["sound"]["on"])
        self.add(em, "消息提醒（Teams / 微信等）", lambda: self.toggle("msg.on", lambda: self.refresh_background("msg")),
                 self.cfg["msg"]["on"])
        self.add(em, "天气", lambda: self.toggle("weather.on", lambda: self.refresh_background("weather")),
                 self.cfg["weather"]["on"])
        self.add(em, "节日问候", lambda: self.toggle("holiday.on", lambda: self.refresh_background("holiday")),
                 self.cfg["holiday"]["on"])
        m.addMenu(em)

    def toggle_work(self):
        self.cfg["work"]["on"] = not self.cfg["work"].get("on")
        self.save()
        self.apply_work()

    def apply_work(self):
        """💼 工作模式 switched on / off: off to the corners (or back to normal)."""
        on = self.cfg["work"].get("on")
        if on:
            if self.play_mode is not None:
                self.set_play(None)
            for c in self.cats:
                if c.state in ("dragged", "fall", "boxed") or c.airborne:
                    continue
                if c.platform is not None:
                    c.leave_platform()
                    continue
                c.interrupt()
                c.set_state("walk", 14, to=self.work.spot(c))
            if self.cats and not self.is_hidden():
                self.cats[0].say("好～我们去角落陪你，不打扰你工作", 3.5, 0.3)
        else:
            self.work.reset()
            if self.cats and not self.is_hidden():
                self.cats[-1].say("下班啦？出来玩咯～", 3.0, 0.3)
        if self.settings_win is not None:
            self.settings_win.refresh_live()

    def habits_menu(self, m, cat=None, house=False):
        """(v27) 设置 ▸: looks and how the cats behave, then the full settings window. house: leave out what only
        matters on the desktop (size, where they walk, toys on the desktop, always on top)."""
        hm = self.styled_menu("设置", m)
        self.add(hm, "换个装饰", self.rotate_accessories)
        if cat is not None:
            self.add(hm, "给%s改名…" % cat.name, lambda: self.rename(cat))
        hm.addSeparator()
        self.elements_menu(hm, house)
        if not house:
            mm = self.styled_menu("活动范围", hm)
            for key, label in MODES.items():
                self.add(mm, label, lambda k=key: self.set_mode(k), key == self.mode)
            hm.addMenu(mm)
            sm = self.styled_menu("大小", hm)
            for name in SIZES:
                self.add(sm, name, lambda n=name: self.set_size(n), name == self.cfg["size"])
            if isinstance(self.cfg["size"], (int, float)):
                self.add(sm, "自定义 %d%%" % round(self.cfg["size"] * 100), lambda: None, True)
            hm.addMenu(sm)
        tm = self.styled_menu("话痨程度", hm)
        for i, label in enumerate(TALK_LEVELS):
            self.add(tm, label, lambda i=i: self.set_talk(i), i == self.cfg["talk"])
        hm.addMenu(tm)
        pw = self.styled_menu("功耗模式", hm)
        for i, p in enumerate(POWER):
            self.add(pw, p["name"], lambda i=i: self.set_power(i), i == self.cfg["power"])
        pw.addSeparator()
        self.add(pw, "用电池时自动省电", lambda: self.toggle("battery_save", self.apply_power), self.cfg["battery_save"])
        hm.addMenu(pw)
        zm = self.styled_menu("自己躲起来", hm)
        cur = self.cfg["hideseek"].get("freq", "sometimes")
        for k, label in HIDE_FREQ.items():
            self.add(zm, label, lambda k=k: self.set_cfg("hideseek.freq", k), cur == k)
        hm.addMenu(zm)
        if not house:
            hm.addSeparator()
            self.add(hm, "主动来找我", lambda: self.toggle("seek"), self.cfg["seek"])
            self.add(hm, "总在最前", lambda: self.toggle("topmost", self.apply_topmost), self.cfg["topmost"])
        hm.addSeparator()
        self.add(hm, "全部设置…", lambda: self.open_settings())
        m.addMenu(hm)

    def model_menu(self, parent):
        """🐱 猫咪模型 ▸ 新模型 / 第三版 / 经典模型, and with the new or 3D model the keyboard duty items."""
        m = self.styled_menu("🐱 猫咪模型", parent)
        cur = self.cfg["look"].get("model", "new")
        new = cur in ("new", "real")
        from . import real3d
        self.add(m, "新模型（卡通）", lambda: self.set_model("new"), cur == "new")
        self.add(m, "第三版（真猫 3D）", lambda: self.set_model("real"), cur == "real", enabled=real3d.available())
        self.add(m, "经典模型", lambda: self.set_model("classic"), cur == "classic")
        desk = getattr(self, "desk", None)
        if desk is not None and new:
            m.addSeparator()
            self.add(m, "⌨️ 键盘值班", self.toggle_desk, self.cfg["desk"].get("on"))
            self.add(m, "飘起按键名", lambda: self.set_cfg("desk.labels", not self.cfg["desk"].get("labels", True)),
                     self.cfg["desk"].get("labels", True))
            if desk.active():
                self.add(m, "换另一只来值班", desk.swap_now)
        parent.addMenu(m)

    def places_menu(self, parent):
        """(v27) 去哪儿 ▸: the house, 远程串门, hiding."""
        m = self.styled_menu("去哪儿", parent)
        self.places_items(m)
        parent.addMenu(m)

    def places_items(self, m):
        if self.house is None and self.house_bg is not None:
            net = self.house_bg.net
            self.add(m, "回到小屋 🏠（正在后台运行%s）" % (("，" + net.status_text()) if net is not None else ""),
                     self.open_house)
            self.add(m, "关闭后台的小屋" + ("和房间" if net is not None else ""), self.stop_house_bg)
        elif self.house is None:
            self.add(m, "住进小屋 🏠", self.open_house)
        else:
            self.add(m, "回到桌面（关闭小屋）", lambda: self.close_house(False))
            self.add(m, "回到桌面（小屋后台继续运行）", lambda: self.close_house(True))
        if getattr(self, "linkhub", None) is not None:
            self.linkhub.fill_menu(m)
        self.hide_menu(m)

    def fill_common(self, m, cat=None, house=False):
        self.habits_menu(m, cat, house)
        if self.host is not None and self.todo_app is not None:
            self.add(m, "关闭猫咪（待办继续）", self.quit)
            self.add(m, "全部退出", self.quit_all)
        else:
            self.add(m, "退出", self.quit)

    def show_menu(self, cat, pos):
        """Right-click on a cat: what you do with this cat, then the cats together, the tools, 设置 / 退出."""
        m = self.styled_menu()
        wa = QWidgetAction(m)
        wa.setDefaultWidget(StatusRow(cat))
        m.addAction(wa)
        m.addSeparator()
        if self.host is not None:
            n = len(m.actions())
            self.host.update_menu(lambda label, fn: self.add(m, label, fn), top=True)
            if len(m.actions()) > n:
                m.addSeparator()
        self.food_menu(m, cat)
        self.add(m, "摸摸", cat.pet)
        self.play_menu(m, cat)
        self.add(m, "叫醒" if cat.state == "sleep" else "去睡觉", cat.toggle_sleep)
        m.addSeparator()
        self.add(m, "都过来！", self.call_here)
        self.add(m, "💼 工作模式", self.toggle_work, self.cfg["work"].get("on"))
        self.model_menu(m)
        m.addSeparator()
        self.todo_menu(m)
        self.focus_menu(m)
        self.remind_menu(m)
        self.places_menu(m)
        m.addSeparator()
        self.fill_common(m, cat)
        system.mac_activate()
        m.exec(pos)

    def make_tray(self):
        self.tray = None
        if not QSystemTrayIcon.isSystemTrayAvailable():
            return
        self.tray = QSystemTrayIcon(self.icon)
        from .config import VERSION
        self.tray.setToolTip("猫猫咕咕 %s · %s & %s" % (VERSION, self.names["calico"], self.names["tabby"]))
        self.tray.messageClicked.connect(self.call_here)
        m = self.styled_menu()
        self.tray_menu = m
        m.aboutToShow.connect(self.fill_tray_menu)
        self.fill_tray_menu()
        self.tray.setContextMenu(m)
        self.tray.activated.connect(
            lambda r: self.call_here() if r == QSystemTrayIcon.DoubleClick else None)
        self.tray.show()

    def fill_tray_menu(self):
        m = self.tray_menu
        m.clear()
        if self.host is not None:
            n = len(m.actions())
            self.host.update_menu(lambda label, fn: self.add(m, label, fn), top=True)
            if len(m.actions()) > n:
                m.addSeparator()
        if self.is_hidden():
            st = self.hide_status()
            self.add(m, "让猫咪出来" + ("（%s）" % st if st else ""), self.unhide if self.hidden else (lambda: None),
                     enabled=self.hidden)
            if self.hide_left() is not None and self.hide_left() >= 0:
                self.add(m, "再藏 15 分钟", lambda: self.hide_more(15))
        self.food_menu(m)
        self.play_menu(m)
        self.add(m, "都过来！", self.call_here)
        self.add(m, "💼 工作模式", self.toggle_work, self.cfg["work"].get("on"))
        self.model_menu(m)
        m.addSeparator()
        self.todo_menu(m)
        self.focus_menu(m)
        self.remind_menu(m)
        self.places_menu(m)
        wt = self.weather_text()
        if wt:
            self.add(m, wt, lambda: self.open_settings("weather"))
        m.addSeparator()
        if self.host is not None:
            self.host.update_menu(lambda label, fn: self.add(m, label, fn), top=False)
        self.fill_common(m, house=self.house is not None)


def _old_version_running():
    """v2/v3 held LOCK_PORT with a bare bind(); a busy port (not an OS-reserved one) means it is still running."""
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        s.bind(("127.0.0.1", LOCK_PORT))
        return False
    except OSError as ex:
        return getattr(ex, "winerror", None) == 10048 or ex.errno in (48, 98, 10048)
    finally:
        s.close()


def main():
    from .host import main as host_main
    host_main()
