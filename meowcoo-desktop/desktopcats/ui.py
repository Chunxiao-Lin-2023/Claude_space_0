# -*- coding: utf-8 -*-
"""Menu styling, the status header and the settings window (sidebar + scrollable, resizable pages)."""

import time

from PySide6.QtCore import QByteArray, QPoint, QRect, QRectF, QSize, Qt, QTimer, QUrl
from PySide6.QtGui import QColor, QDesktopServices, QFont, QIcon, QPainter, QPixmap
from PySide6.QtWidgets import (QAbstractItemView, QCheckBox, QColorDialog, QComboBox, QFileDialog, QFrame, QGridLayout,
                               QHBoxLayout, QLabel, QLayout, QLineEdit, QListWidget, QListWidgetItem, QPushButton,
                               QScrollArea, QSizeGrip, QSlider, QSpinBox, QStackedWidget, QToolButton,
                               QVBoxLayout, QWidget)

from . import art
from .config import (ACC_BODY, ACC_HEAD, ACC_LABEL, ACC_SLOTS, BODY_SHAPES, BUBBLE_FONT, BUBBLES, COAT_PRESETS,
                     CONFIG_PATH, DATA_DIR, EYE_PRESETS, IS_MAC, IS_WIN, LEVELS, MODES, MSG_APPS, POWER, SIZES,
                     SOUND_EVENTS, SOUND_FREQ, TALK_LEVELS, TITLE_FREQ, VERSION, VERSION_DATE, VOICES, level_of, unlocked_acc)
from .system import autostart_enabled, mac_activate, todo_default_path

MENU_QSS = """
QMenu { background: #fffaf5; border: 1px solid #e6d8cd; border-radius: 12px; padding: 6px; menu-scrollable: 1; }
QMenu::scroller { height: 14px; background: #fffaf5; }
QMenu::item { padding: 6px 26px 6px 26px; border-radius: 7px; color: #4a3b36; }
QMenu::item:selected { background: #f8e3d2; }
QMenu::item:disabled { color: #a8968c; }
QMenu::separator { height: 1px; background: #eee2d8; margin: 5px 10px; }
QMenu::indicator { width: 13px; height: 13px; left: 8px; }
"""

UI_FONT = {"小": 12, "中": 13, "大": 15, "特大": 17}

WINDOW_QSS = """
QWidget { color: #4a3b36; }
QWidget#root { background: #f7f1ea; }
QListWidget#nav { background: #efe4d8; border: none; padding: 8px 6px; outline: 0; }
QListWidget#nav::item { padding: 9px 10px; margin: 2px 0; border-radius: 9px; color: #6b5a50; }
QListWidget#nav::item:selected { background: #fffaf5; color: #b0672a; font-weight: 600; }
QListWidget#nav::item:hover:!selected { background: #f6ece2; }
QScrollArea, QScrollArea > QWidget > QWidget#page { background: #f7f1ea; border: none; }
QLabel#title { font-size: %(title)dpx; font-weight: 700; color: #3f312b; padding: 2px 2px 0 2px; }
QLabel#subtitle { color: #9a8a80; padding: 0 2px 4px 2px; }
QFrame#card { background: #fffdfa; border: 1px solid #eadccf; border-radius: 12px; }
QLabel#cardtitle { font-weight: 700; color: #b0672a; }
QLabel#hint { color: #9a8a80; }
QLabel#rowlabel { color: #6b5a50; }
QPushButton { background: #f8e3d2; border: 1px solid #ecc9ad; border-radius: 8px; padding: 5px 12px; }
QPushButton:hover { background: #f5d6bd; }
QPushButton:checked { background: #ee9646; border-color: #d9802f; color: white; }
QToolButton#acc { background: #fffaf5; border: 1px solid #eadccf; border-radius: 9px; padding: 3px; }
QToolButton#acc:checked { background: #fde9d6; border: 2px solid #ee9646; }
QToolButton#acc:!checked { color: #b8a89c; }
QLineEdit, QListWidget#plain {
    background: white; border: 1px solid #e6d8cd; border-radius: 7px; padding: 4px 6px; color: #4a3b36;
    selection-background-color: #f8d2b0; selection-color: #3a2b26; }
QComboBox, QSpinBox, QDoubleSpinBox, QTimeEdit { color: #4a3b36; }
QComboBox QAbstractItemView { background: white; color: #4a3b36; selection-background-color: #f8e3d2;
    selection-color: #3a2b26; }
QSlider::groove:horizontal { height: 6px; background: #eadccf; border-radius: 3px; }
QSlider::sub-page:horizontal { background: #f0b07a; border-radius: 3px; }
QSlider::handle:horizontal { background: #ee9646; width: 16px; margin: -6px 0; border-radius: 8px; }
"""

PAGES = [("general", "常规", "🐾"), ("look", "外观", "🎀"), ("sound", "声音", "🔔"), ("toys", "玩具与互动", "🧶"),
         ("house", "猫咪小屋", "🏠"), ("focus", "专注", "🍅"), ("todo", "待办", "✅"), ("remind", "提醒与日历", "⏰"), ("msg", "消息提醒", "💬"),
         ("weather", "天气与节日", "⛅"), ("power", "性能与功耗", "⚡"), ("about", "关于", "ℹ")]


class FlowLayout(QLayout):
    """Lays children out left-to-right and wraps, so wide grids never need horizontal scrolling."""

    def __init__(self, parent=None, spacing=6):
        super().__init__(parent)
        self.items = []
        self.setSpacing(spacing)
        self.setContentsMargins(0, 0, 0, 0)

    def addItem(self, item):
        self.items.append(item)

    def count(self):
        return len(self.items)

    def itemAt(self, i):
        return self.items[i] if 0 <= i < len(self.items) else None

    def takeAt(self, i):
        return self.items.pop(i) if 0 <= i < len(self.items) else None

    def expandingDirections(self):
        return Qt.Orientations(0)

    def hasHeightForWidth(self):
        return True

    def heightForWidth(self, w):
        return self._do(QRect(0, 0, w, 0), True)

    def setGeometry(self, rect):
        super().setGeometry(rect)
        self._do(rect, False)

    def sizeHint(self):
        return self.minimumSize()

    def minimumSize(self):
        size = QSize()
        for it in self.items:
            size = size.expandedTo(it.minimumSize())
        return size

    def _do(self, rect, test):
        x, y, line = rect.x(), rect.y(), 0
        sp = self.spacing()
        for it in self.items:
            hint_ = it.sizeHint()
            nx = x + hint_.width() + sp
            if nx - sp > rect.right() + 1 and line > 0:
                x, y = rect.x(), y + line + sp
                nx = x + hint_.width() + sp
                line = 0
            if not test:
                it.setGeometry(QRect(QPoint(x, y), hint_))
            x = nx
            line = max(line, hint_.height())
        return y + line - rect.y()


def hint(text):
    lb = QLabel(text)
    lb.setObjectName("hint")
    lb.setWordWrap(True)
    lb.setTextInteractionFlags(Qt.TextSelectableByMouse)
    return lb


# ==========================================================================
# Status header (top of the right-click menu)
# ==========================================================================
class StatusRow(QWidget):
    def __init__(self, cat):
        super().__init__()
        self.cat = cat
        self.setFixedSize(246, 112 if cat.app.weather_text(short=True) else 96)

    def paintEvent(self, e):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        c, app = self.cat, self.cat.app
        f = QFont(app.font)
        f.setPixelSize(14)
        p.setFont(f)
        p.setPen(QColor("#4a3b36"))
        pts = app.cfg["affection"].get(c.kind, 0)
        lv = level_of(pts)
        p.drawText(QRectF(16, 3, 120, 20), Qt.AlignLeft | Qt.AlignVCenter, c.name)
        f.setPixelSize(11)
        f.setWeight(QFont.Normal)
        p.setFont(f)
        nxt = LEVELS[lv] if lv < len(LEVELS) else None
        p.setPen(QColor("#e2577f"))
        p.drawText(QRectF(90, 3, 142, 20), Qt.AlignRight | Qt.AlignVCenter,
                   "Lv.%d  ♥ %d%s" % (lv, pts, " / %d" % nxt if nxt else ""))
        rows = (("饱腹", 100 - c.stats["hunger"], "#f0a35e"), ("精力", c.stats["energy"], "#7bbf6a"),
                ("心情", c.stats["mood"], "#ef7f9d"))
        for i, (label, v, col) in enumerate(rows):
            y = 28 + i * 15
            p.setPen(QColor("#8c7a70"))
            p.drawText(QRectF(16, y - 3, 30, 14), Qt.AlignLeft | Qt.AlignVCenter, label)
            p.setPen(Qt.NoPen)
            p.setBrush(QColor("#f1e6dc"))
            p.drawRoundedRect(QRectF(48, y, 178, 8), 4, 4)
            p.setBrush(QColor(col))
            p.drawRoundedRect(QRectF(48, y, max(8.0, 178 * max(0.0, min(100.0, v)) / 100), 8), 4, 4)
        p.setPen(QColor("#8c7a70"))
        info = "装饰：%s" % c.acc_text()
        focus = app.focus_text()
        if focus:
            info += "   " + focus
        p.drawText(QRectF(16, 74, 222, 16), Qt.AlignLeft | Qt.AlignVCenter, info)
        wt = app.weather_text(short=True)
        if wt:
            p.drawText(QRectF(16, 90, 222, 16), Qt.AlignLeft | Qt.AlignVCenter, "天气：" + wt)
        p.end()


def cat_preview(app, kind, w=150, h=108):
    """Picture of one cat sitting, with its current look and accessories."""
    cat = app.cat_by_kind(kind)
    pm = QPixmap(w * 2, h * 2)
    pm.setDevicePixelRatio(2)
    pm.fill(Qt.transparent)
    p = QPainter(pm)
    p.setRenderHint(QPainter.Antialiasing)
    if app.cfg["look"].get("model", "new") == "real":
        from . import real3d
        res = real3d.preview(p, kind, w, h)
        if res is not None:
            if cat.acc_h:
                hp, r = res
                p.translate(hp)
                p.scale(r / 17.0, r / 17.0)
                art.draw_head_acc(p, cat.acc_h, 0.0, 2.0)
            p.end()
            return pm
    if app.cfg["look"].get("model", "new") in ("new", "real"):
        from . import art_real as AR, real_poses as RP
        p.translate(w / 2, h - 6)
        k = (h - 12) / 190.0
        p.scale(k, k)
        AR.HEAD_LOG.clear()
        RP.render(p, art.NEW_COLORS[kind], kind, "sit", 0.5)
        if AR.HEAD_LOG and cat.acc_h:
            tr, r = AR.HEAD_LOG[0]
            p.setTransform(tr)
            p.scale(r / 17.0, r / 17.0)
            art.draw_head_acc(p, cat.acc_h, 0.0, 2.0)
        p.end()
        return pm
    q = art.P(art.SIT, acc_h=cat.acc_h, acc_b=cat.acc_b)
    fb, fh = app.body_shape(kind)
    for k in ("brx", "bry", "cr", "hprx", "hpry"):
        q[k] *= fb
    q["hs"] *= fh
    s = h / 100.0
    p.translate((w - 150 * s) / 2 - 8 * s, 6 * s)
    p.scale(s, s)
    art.draw_cat(p, q, kind)
    p.end()
    return pm


# ==========================================================================
# Settings window
# ==========================================================================
class SettingsWindow(QWidget):
    def __init__(self, app):
        super().__init__(None, Qt.Window)
        self.app = app
        self.setObjectName("root")
        self.setWindowTitle("猫猫咕咕 设置")
        self.setMinimumSize(560, 420)
        icon = getattr(app, "icon", None)
        if icon is not None:
            self.setWindowIcon(icon)
        self.apply_ui_font()
        self.play_buttons = {}
        self.previews = {}
        self.acc_buttons = {}

        outer = QHBoxLayout(self)
        outer.setContentsMargins(0, 0, 0, 0)
        outer.setSpacing(0)
        self.nav = QListWidget()
        self.nav.setObjectName("nav")
        self.nav.setFixedWidth(158)
        self.nav.setVerticalScrollMode(QAbstractItemView.ScrollPerPixel)
        outer.addWidget(self.nav)
        right = QVBoxLayout()
        right.setContentsMargins(0, 0, 0, 0)
        right.setSpacing(0)
        self.stack = QStackedWidget()
        right.addWidget(self.stack, 1)
        grip_row = QHBoxLayout()
        grip_row.setContentsMargins(14, 0, 0, 0)
        foot = hint("改动即时生效 · 窗口可以随意拉大缩小")
        foot.setWordWrap(False)
        grip_row.addWidget(foot)
        grip_row.addStretch(1)
        grip_row.addWidget(QSizeGrip(self), 0, Qt.AlignBottom | Qt.AlignRight)
        right.addLayout(grip_row)
        outer.addLayout(right, 1)

        self.page_keys = []
        for key, label, emoji in PAGES:
            builder = getattr(self, "page_" + key)
            self.stack.addWidget(self.scroll(builder()))
            item = QListWidgetItem("%s  %s" % (emoji, label))
            item.setSizeHint(QSize(140, 38))
            self.nav.addItem(item)
            self.page_keys.append(key)
        self.nav.currentRowChanged.connect(self.stack.setCurrentIndex)
        self.nav.setCurrentRow(0)

        geom = app.cfg.get("settings_geom")
        restored = False
        if geom:
            try:
                restored = self.restoreGeometry(QByteArray.fromBase64(geom.encode()))
            except Exception:
                restored = False
        if not restored:
            self.resize(860, 640)
        self.save_timer = QTimer(self)
        self.save_timer.setSingleShot(True)
        self.save_timer.timeout.connect(self.save_geometry)
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.refresh_live)
        self.timer.start(1500)

    # ---- window plumbing ---------------------------------------------------------------
    def apply_ui_font(self):
        px = UI_FONT.get(self.app.cfg.get("ui_font", "中"), 13)
        f = QFont(self.app.font)
        f.setPixelSize(px)
        f.setWeight(QFont.Normal)
        self.setFont(f)
        self.setStyleSheet(WINDOW_QSS % {"title": px + 9})

    def go(self, key):
        if key in self.page_keys:
            self.nav.setCurrentRow(self.page_keys.index(key))

    def save_geometry(self):
        self.app.cfg["settings_geom"] = bytes(self.saveGeometry().toBase64()).decode()
        self.app.save()

    def resizeEvent(self, e):
        super().resizeEvent(e)
        if hasattr(self, "save_timer"):
            self.save_timer.start(800)

    def moveEvent(self, e):
        super().moveEvent(e)
        if hasattr(self, "save_timer"):
            self.save_timer.start(800)

    def closeEvent(self, e):
        self.save_geometry()
        super().closeEvent(e)

    # ---- small builders ----------------------------------------------------------------
    def scroll(self, page):
        page.layout().addStretch(1)
        sa = QScrollArea()
        sa.setWidgetResizable(True)
        sa.setFrameShape(QFrame.NoFrame)
        sa.setWidget(page)
        return sa

    def page(self, title, subtitle=""):
        w = QWidget()
        w.setObjectName("page")
        lay = QVBoxLayout(w)
        lay.setContentsMargins(22, 18, 22, 18)
        lay.setSpacing(12)
        t = QLabel(title)
        t.setObjectName("title")
        lay.addWidget(t)
        if subtitle:
            st = QLabel(subtitle)
            st.setObjectName("subtitle")
            st.setWordWrap(True)
            lay.addWidget(st)
        return w, lay

    def card(self, lay, title=None):
        fr = QFrame()
        fr.setObjectName("card")
        v = QVBoxLayout(fr)
        v.setContentsMargins(16, 12, 16, 14)
        v.setSpacing(8)
        if title:
            t = QLabel(title)
            t.setObjectName("cardtitle")
            v.addWidget(t)
        lay.addWidget(fr)
        return v

    def row(self, lay, label, *widgets, stretch=True):
        h = QHBoxLayout()
        h.setSpacing(8)
        if label is not None:
            lb = QLabel(label)
            lb.setObjectName("rowlabel")
            lb.setMinimumWidth(84)
            h.addWidget(lb)
        for w in widgets:
            if isinstance(w, str):
                h.addWidget(QLabel(w))
            else:
                h.addWidget(w)
        if stretch:
            h.addStretch(1)
        lay.addLayout(h)
        return h

    def check(self, label, path, after=None):
        cb = QCheckBox(label)
        cb.setChecked(bool(self.app.get_cfg(path)))
        cb.toggled.connect(lambda v: self.app.set_cfg(path, bool(v), after))
        return cb

    def combo(self, items, current, on_change, min_w=130):
        cb = QComboBox()
        cb.setMinimumWidth(min_w)
        for item in items:
            label, value = item[0], item[1]
            if len(item) > 2 and item[2] is not None:
                cb.addItem(item[2], label, value)
            else:
                cb.addItem(label, value)
        values = [it[1] for it in items]
        cb.setCurrentIndex(values.index(current) if current in values else 0)
        cb.currentIndexChanged.connect(lambda i: on_change(cb.itemData(i)))
        return cb

    def spin(self, path, lo, hi, suffix="", after=None):
        sp = QSpinBox()
        sp.setRange(lo, hi)
        sp.setValue(int(self.app.get_cfg(path)))
        if suffix:
            sp.setSuffix(suffix)
        sp.valueChanged.connect(lambda v: self.app.set_cfg(path, int(v), after))
        return sp

    def button(self, label, fn, checkable=False):
        b = QPushButton(label)
        b.setCheckable(checkable)
        b.clicked.connect(lambda _=False: fn())
        return b

    def slider(self, lo, hi, value, on_release, fmt="%d", step=1):
        s = QSlider(Qt.Horizontal)
        s.setRange(lo, hi)
        s.setSingleStep(step)
        s.setPageStep(step * 5)
        s.setValue(int(value))
        s.setMinimumWidth(180)
        lb = QLabel(fmt % value)
        lb.setMinimumWidth(48)
        s.valueChanged.connect(lambda v: lb.setText(fmt % v))
        s.sliderReleased.connect(lambda: on_release(s.value()))
        s.valueChanged.connect(lambda v: None if s.isSliderDown() else on_release(v))
        return s, lb

    @staticmethod
    def swatch(color, size=14):
        pm = QPixmap(size, size)
        pm.fill(Qt.transparent)
        p = QPainter(pm)
        p.setRenderHint(QPainter.Antialiasing)
        p.setPen(QColor(0, 0, 0, 60))
        p.setBrush(QColor(color))
        p.drawRoundedRect(QRectF(0.5, 0.5, size - 1, size - 1), 3, 3)
        p.end()
        return QIcon(pm)

    # ==================================================================================
    # pages
    # ==================================================================================
    def page_general(self):
        app = self.app
        w, lay = self.page("常规", "猫咪在哪里活动、多大、多话，以及窗口行为。")
        c = self.card(lay, "活动")
        self.row(c, "活动范围", self.combo([(v, k) for k, v in MODES.items()], app.mode, app.set_mode))
        cur = app.sc
        sl, lb = self.slider(50, 220, round(cur * 100), lambda v: app.set_size(v / 100.0), "%d%%", 5)
        self.row(c, "大小", sl, lb)
        presets = QHBoxLayout()
        presets.addSpacing(104)
        for name, val in SIZES.items():
            b = QPushButton(name)
            b.clicked.connect(lambda _=False, n=name, v=val, s=sl: (s.setValue(round(v * 100)), app.set_size(n)))
            presets.addWidget(b)
        presets.addStretch(1)
        c.addLayout(presets)
        self.row(c, "话痨程度", self.combo([(v, i) for i, v in enumerate(TALK_LEVELS)], app.cfg["talk"], app.set_talk))
        c.addWidget(self.check("主动来找我（跑到鼠标旁边、讨饭、欢迎回来）", "seek"))
        c.addWidget(self.check("💼 工作模式（待在屏幕角落、避开鼠标、点击穿过猫；鼠标在猫上停 1 秒才能摸）", "work.on",
                               lambda: self.app.apply_work()))
        from .app import HIDE_FREQ
        self.row(c, "自己躲起来", self.combo([(v, k) for k, v in HIDE_FREQ.items()],
                                             app.cfg.get("hideseek", {}).get("freq", "sometimes"),
                                             lambda k: app.set_cfg("hideseek.freq", k)))
        c.addWidget(hint("躲猫猫：桌面上猫会钻进纸箱或挤到屏幕边上，小屋里会躲进家具；点它就找到了。右键猫 → 🙈 躲猫猫 可以让它现在就去躲。"))
        self.row(c, None, self.check("休息 / 喝水提醒，每", "remind"), self.spin("remind_every", 10, 180, " 分钟"))
        c.addWidget(self.check("可以走到相邻的显示器上", "multiscreen"))
        c = self.card(lay, "猫咪怎么叫你")
        u = app.cfg["user"]
        titles = QLineEdit(u.get("titles", ""))
        titles.setPlaceholderText("例如：爸爸, 妈妈（留空则叫“主人”）")
        titles.editingFinished.connect(lambda: app.set_cfg("user.titles", titles.text().strip()))
        self.row(c, "称呼", titles, stretch=False)
        c.addWidget(hint("可以填多个，用逗号或顿号隔开，每次随机用一个。也可以给每只猫单独设置，留空就用上面的。"))
        for cat in app.cats:
            e = QLineEdit((u.get("per_cat") or {}).get(cat.kind, ""))
            e.setPlaceholderText("跟上面一样")
            e.setMaximumWidth(220)
            e.editingFinished.connect(lambda k=cat.kind, e=e: self._set_title(k, e.text()))
            self.row(c, "%s 叫你" % cat.name, e)
        self.row(c, "叫称呼的频率", self.combo([(v[0], k) for k, v in TITLE_FREQ.items()], u.get("freq", 1),
                                         lambda v: app.set_cfg("user.freq", v)),
                 self.button("听听看", self._title_demo))
        c.addWidget(hint("不会每句话都带称呼：只有对你说的话才可能带上，而且两次之间会隔一段时间。"))
        c = self.card(lay, "夜间")
        c.addWidget(self.check("夜间模式（天黑后画面变暗，猫更爱睡觉）", "night"))
        c.addWidget(self.check("按当地日出日落判断天黑（需要开启天气；否则 21:00–6:00）", "night_sun"))
        c = self.card(lay, "窗口")
        c.addWidget(self.check("总在最前", "topmost", app.apply_topmost))
        auto = QCheckBox("开机自启动")
        auto.setChecked(autostart_enabled())
        auto.toggled.connect(lambda _: app.toggle_autostart())
        c.addWidget(auto)
        c.addWidget(self.check("全屏或放映时自动躲起来（PPT、视频、游戏）", "autohide.fullscreen"))
        apps = QLineEdit(app.cfg["autohide"]["apps"])
        apps.setPlaceholderText("如 zoom, POWERPNT.EXE（逗号分隔）")
        apps.editingFinished.connect(lambda: app.set_cfg("autohide.apps", apps.text().strip()))
        self.row(c, "这些程序在前台时也躲起来", apps, stretch=False)
        if app.host is not None:
            self.row(c, "启动时打开", self.launch_combo())
        c = self.card(lay, "设置界面")
        self.row(c, "字号", self.combo([(k, k) for k in UI_FONT], app.cfg.get("ui_font", "中"), self._set_ui_font))
        return w

    def _set_title(self, kind, text):
        per = dict(self.app.cfg["user"].get("per_cat") or {})
        if text.strip():
            per[kind] = text.strip()
        else:
            per.pop(kind, None)
        self.app.set_cfg("user.per_cat", per)

    def _title_demo(self):
        import random
        app = self.app
        cat = random.choice(app.cats)
        t = app.title_for(cat)
        cat.face_to(app.cur_last.x())
        cat.say(random.choice(["%s～" % t, "%s，陪我玩嘛" % t, "最喜欢%s了！" % t, "%s回来啦！" % t]), 3.0)

    def _set_ui_font(self, v):
        self.app.set_cfg("ui_font", v)
        self.apply_ui_font()

    # ---- look ----------------------------------------------------------------------------
    def page_look(self):
        app = self.app
        w, lay = self.page("外观", "猫咪模型、毛色、眼睛、体型、装饰和对话气泡。")
        c = self.card(lay, "猫咪模型")
        from . import real3d
        models = [("新模型（卡通，带键盘值班）", "new")]
        if real3d.available():
            models.append(("第三版（真猫 3D，照着猫猫和咕咕的照片做的）", "real"))
        models.append(("经典模型", "classic"))
        self.row(c, "模型", self.combo(models,
                                     app.cfg["look"].get("model", "new"),
                                     lambda v: (app.set_model(v), self.rebuild("look"))))
        c.addWidget(hint("新模型是重新绘制的卡通猫，所有动作都有，还会在键盘前值班；第三版是照着猫猫和咕咕的"
                         "照片、视频用 3D 做的半写实真猫，动作和值班跟新模型一样，还各有自己的招牌动作；"
                         "经典模型就是以前的样子。小屋里的猫目前仍是经典模型。身上的装饰暂时只在经典模型上显示，"
                         "头饰都有。"))
        if app.cfg["look"].get("model", "new") in ("new", "real"):
            c = self.card(lay, "键盘值班")
            c.addWidget(self.check("一只在键盘前值班，另一只自由活动", "desk.on"))
            c.addWidget(self.check("跟着我的键盘和鼠标一起动", "desk.sync"))
            c.addWidget(self.check("显示按下的键名（从猫咪的键盘上飘起来）", "desk.labels"))
            swaps = [("10 分钟", 10), ("20 分钟", 20), ("40 分钟", 40), ("1 小时", 60), ("不换班", 0)]
            self.row(c, "换班间隔", self.combo(swaps, app.cfg["desk"].get("swap", 20),
                                           lambda v: app.set_cfg("desk.swap", v)),
                     self.button("现在换班", lambda: app.desk.swap_now()))
            c.addWidget(hint("只检测“有没有按键 / 点击 / 移动鼠标”，不记录、不保存、不上传任何内容；"
                             "键名只在打开上面那一项时用来显示，用完即丢。把值班的猫拖到别处放下，键盘就搬过去。"
                             "macOS 上要显示键名需要在“系统设置 › 隐私与安全性 › 输入监控”里允许 MeowCoo，"
                             "不允许的话猫咪照样打字，只是不显示键名。"))
        for cat in app.cats:
            self._cat_card(lay, cat)
        c = self.card(lay, "装饰轮换")
        self.row(c, None, self.check("戴装饰，每", "acc.on", app.apply_accessories),
                 self.spin("acc.every", 1, 120, " 分钟换一次"))
        self.row(c, "戴在", self.combo([(v, k) for k, v in ACC_SLOTS.items()], app.cfg["acc"]["slot"],
                                       lambda k: app.set_cfg("acc.slot", k, app.rotate_accessories)),
                 self.button("现在换一个", lambda: (app.rotate_accessories(), self.refresh_previews())))
        c.addWidget(self.check("全部装饰都能用（关掉则按好感度等级逐步解锁）", "acc.all"))
        c.addWidget(self.check("根据天气换装（下雨穿雨衣、下雪戴毛线帽、太热戴墨镜）", "acc.weather",
                               app.apply_accessories))
        c.addWidget(self.check("节日装扮（圣诞帽、春节红围巾、万圣节魔法帽…）", "acc.festival", app.apply_accessories))
        self.unlock_label = hint("")
        c.addWidget(self.unlock_label)

        c = self.card(lay, "装饰衣橱（点一下加入 / 移出轮换）")
        for title, names in (("头上", ACC_HEAD), ("身上", ACC_BODY)):
            c.addWidget(QLabel(title))
            grid = FlowLayout(spacing=6)
            off = set(app.cfg["acc"].get("off", []))
            for i, name in enumerate(names):
                b = QToolButton()
                b.setObjectName("acc")
                b.setCheckable(True)
                b.setChecked(name not in off)
                b.setIcon(QIcon(art.accessory_preview(name, 56, "calico" if i % 2 == 0 else "tabby")))
                b.setIconSize(QSize(48, 48))
                b.setText(ACC_LABEL[name])
                b.setToolButtonStyle(Qt.ToolButtonTextUnderIcon)
                b.setFixedSize(84, 80)
                b.toggled.connect(lambda on, n=name: app.toggle_acc_item(n, on))
                grid.addWidget(b)
                self.acc_buttons[name] = b
            c.addLayout(grid)
        row = self.row(c, None, self.button("全部加入", lambda: self._acc_all(True)),
                       self.button("全部移出", lambda: self._acc_all(False)))
        del row

        c = self.card(lay, "对话气泡与其他")
        items = [(k, k, self.swatch(v["bg"])) for k, v in BUBBLES.items()]
        self.row(c, "气泡样式", self.combo(items, app.cfg["look"]["bubble"],
                                       lambda v: app.set_cfg("look.bubble", v)))
        self.row(c, "气泡字号", self.combo([(k, k) for k in BUBBLE_FONT], app.cfg["look"]["font"],
                                       lambda v: app.set_cfg("look.font", v, app.apply_font)))
        c.addWidget(self.check("显示脚下的影子", "look.shadow"))
        return w

    def _acc_all(self, on):
        for name, b in self.acc_buttons.items():
            b.setChecked(on)

    def _cat_card(self, lay, cat):
        app = self.app
        kind = cat.kind
        c = self.card(lay, cat.name)
        top = QHBoxLayout()
        top.setSpacing(18)
        pv = QLabel()
        pv.setFixedSize(156, 112)
        pv.setStyleSheet("background:#f7efe6;border-radius:10px;")
        pv.setAlignment(Qt.AlignCenter)
        self.previews[kind] = pv
        top.addWidget(pv, 0, Qt.AlignTop)
        form = QVBoxLayout()
        form.setSpacing(6)
        name = QLineEdit(cat.name)
        name.setMaxLength(8)
        name.setMaximumWidth(160)
        name.editingFinished.connect(lambda: app.rename_to(cat, name.text()))
        self.row(form, "名字", name)
        look = app.cfg["look"]
        presets = list(COAT_PRESETS[kind])
        self.row(form, "毛色", self.combo([(p, p) for p in presets], look["coat"].get(kind, presets[0]),
                                        lambda v: self._after(app.set_coat, kind, v)))
        eye_items = [(k, v, self.swatch(v) if v else None) for k, v in EYE_PRESETS.items()]
        self.row(form, "眼睛", self.combo(eye_items, look["eye"].get(kind),
                                        lambda v: self._after(app.set_eye, kind, "eye", v)))
        eye2 = [("同一种颜色（不异瞳）", None)] + [(k, v, self.swatch(v)) for k, v in EYE_PRESETS.items() if v]
        self.row(form, "异瞳", self.combo(eye2, look["eye2"].get(kind),
                                        lambda v: self._after(app.set_eye, kind, "eye2", v)))
        self.row(form, "体型", self.combo([(k, k) for k in BODY_SHAPES], look["shape"].get(kind, "标准"),
                                        lambda v: self._after(app.set_cfg, "look.shape." + kind, v)))
        pin = app.cfg["acc"].get("pin", {}).get(kind, {})
        heads = [("跟着轮换", None), ("不戴", "none")] + [(ACC_LABEL[a], a) for a in ACC_HEAD]
        bodies = [("跟着轮换", None), ("不戴", "none")] + [(ACC_LABEL[a], a) for a in ACC_BODY]
        self.row(form, "固定头饰", self.combo(heads, pin.get("h"), lambda v: self._after(app.set_pin, kind, "h", v)))
        self.row(form, "固定身上", self.combo(bodies, pin.get("b"), lambda v: self._after(app.set_pin, kind, "b", v)))
        top.addLayout(form, 1)
        c.addLayout(top)
        colors = FlowLayout(spacing=6)
        lb = QLabel("细调颜色")
        lb.setObjectName("rowlabel")
        lb.setMinimumWidth(96)
        lb.setMinimumHeight(30)
        colors.addWidget(lb)
        for key, label in art.COLOR_KEYS[kind]:
            b = QPushButton(label)
            b.setIcon(self.swatch(art.color_value(kind, key)))
            b.clicked.connect(lambda _=False, key=key, b=b: self._pick_color(kind, key, b))
            colors.addWidget(b)
        reset = QPushButton("全部恢复默认")
        reset.clicked.connect(lambda: self._reset_look(kind))
        colors.addWidget(reset)
        c.addLayout(colors)

    def _after(self, fn, *args):
        fn(*args)
        if fn == self.app.set_cfg:
            for c in self.app.cats:
                c.cache.clear()
        self.refresh_previews()

    def refresh_previews(self):
        for kind, lb in self.previews.items():
            lb.setPixmap(cat_preview(self.app, kind))

    def _pick_color(self, kind, key, btn):
        mac_activate()
        col = QColorDialog.getColor(QColor(art.color_value(kind, key)), self, "选择颜色")
        if col.isValid():
            self.app.set_color(kind, key, col.name())
            btn.setIcon(self.swatch(col.name()))
            self.refresh_previews()

    def _reset_look(self, kind):
        app = self.app
        app.set_color(kind, None, None)
        app.cfg["look"]["shape"].pop(kind, None)
        app.cfg["acc"].get("pin", {}).pop(kind, None)
        app.save()
        app.apply_colors()
        app.apply_accessories()
        self.rebuild("look")

    def rebuild(self, key):
        i = self.page_keys.index(key)
        old = self.stack.widget(i)
        if key == "look":
            self.previews, self.acc_buttons = {}, {}
        self.stack.insertWidget(i, self.scroll(getattr(self, "page_" + key)()))
        self.stack.removeWidget(old)
        old.deleteLater()
        self.stack.setCurrentIndex(i)
        self.refresh_previews()

    # ---- sound ---------------------------------------------------------------------------
    def page_sound(self):
        app = self.app
        s = app.cfg["sound"]
        w, lay = self.page("声音", "全部是程序现场合成的猫叫，不带任何音频文件。")
        c = self.card(lay, "音效")
        c.addWidget(self.check("开启音效", "sound.on", app.apply_sound))
        self.row(c, "音色", self.combo([(v, k) for k, v in VOICES.items()], s["voice"],
                                     lambda v: app.set_cfg("sound.voice", v, app.apply_sound), 240))
        sl, lb = self.slider(0, 100, s["volume"], lambda v: app.set_cfg("sound.volume", int(v), app.apply_sound),
                             "%d%%", 5)
        self.row(c, "音量", sl, lb)
        self.row(c, "叫声频率", self.combo([(v, k) for k, v in SOUND_FREQ.items()], s["freq"],
                                       lambda v: app.set_cfg("sound.freq", v)))
        c.addWidget(self.check("夜间静音（提醒音除外）", "sound.quiet_night"))
        c.addWidget(self.check("专注时静音（提醒音除外）", "sound.quiet_focus"))
        c = self.card(lay, "哪些时候出声")
        grid = QGridLayout()
        for i, (k, label) in enumerate(SOUND_EVENTS.items()):
            grid.addWidget(self.check(label, "sound.events." + k), i // 2, i % 2)
        c.addLayout(grid)
        c = self.card(lay, "试听")
        tests = QHBoxLayout()
        for label, snd in (("喵", "meow"), ("小声喵", "mew"), ("呼噜", "purr"), ("颤音", "trill"),
                           ("咔咔", "chirp"), ("吃饭", "eat"), ("哈气", "hiss"), ("提示音", "chime"),
                           ("碗碟", "dishes"), ("雨声", "rain")):
            tests.addWidget(self.button(label, lambda snd=snd: self._test_sound(snd)))
        tests.addStretch(1)
        c.addLayout(tests)
        self.sound_state = hint("")
        c.addWidget(self.sound_state)
        return w

    def _test_sound(self, snd):
        if not self.app.test_sound(snd):
            self.sound_state.setText("正在生成声音，稍等一两秒再点…")
        else:
            self.sound_state.setText("")

    # ---- toys ----------------------------------------------------------------------------
    def page_toys(self):
        app = self.app
        w, lay = self.page("玩具与互动", "新元素都可以随时开关；“马上玩”会一直持续，直到你再点一次关掉。")
        c = self.card(lay, "马上玩")
        row = QHBoxLayout()
        for mode, label in app.PLAY_LABEL.items():
            b = self.button(label, lambda m=mode: app.set_play(m), checkable=True)
            b.setChecked(app.play_mode == mode)
            self.play_buttons[mode] = b
            row.addWidget(b)
        row.addWidget(self.button("不玩了", lambda: app.set_play(None)))
        row.addStretch(1)
        c.addLayout(row)
        self.row(c, None, self.button("召唤一只小动物", app.spawn_critter),
                 self.button("把毛线球踢一下", lambda: app.yarn and app.yarn.clicked()))
        c.addWidget(hint("跟着鼠标跑：猫追着鼠标跑跳。激光笔：鼠标动时红点跟着鼠标，鼠标停下时红点自己乱跑。"
                         "逗猫棒：羽毛挂在鼠标下面，甩一甩猫就扑上来。玩累了猫会歇一会儿再回来。"))
        c = self.card(lay, "新元素")
        c.addWidget(self.check("毛线球：猫会追着拍，你也可以拖着扔", "toys.yarn", app.apply_toys))
        c.addWidget(self.check("纸箱：猫会钻进去，只露出脑袋，还会抢箱子", "toys.box", app.apply_toys))
        c.addWidget(self.check("小动物：蝴蝶、小鸟、瓢虫偶尔路过，猫会去抓", "toys.critters", app.apply_toys))
        c.addWidget(self.check("在窗口上走：猫会跳到其他程序的窗口顶上（拖动窗口它会跟着走或掉下来）",
                               "toys.windows", app.apply_toys))
        if not (IS_MAC or IS_WIN):
            c.addWidget(hint("提示：「在窗口上走」目前只支持 Windows 和 macOS。"))
        return w

    def sync_play(self):
        for mode, b in self.play_buttons.items():
            b.blockSignals(True)
            b.setChecked(self.app.play_mode == mode)
            b.blockSignals(False)

    # ---- focus ---------------------------------------------------------------------------
    def page_focus(self):
        app = self.app
        w, lay = self.page("专注", "番茄钟：专注时猫咪会安静地陪着你，结束时来提醒。")
        c = self.card(lay, "番茄钟")
        self.row(c, "专注时长", self.spin("focus.work", 5, 120, " 分钟"))
        self.row(c, "短休息", self.spin("focus.short", 1, 30, " 分钟"))
        self.row(c, "长休息", self.spin("focus.long", 5, 60, " 分钟"))
        self.row(c, "长休息间隔", self.spin("focus.every", 2, 8, " 轮"))
        c.addWidget(self.check("专注时猫咪保持安静（不聊天、不来打扰）", "focus.quiet"))
        c.addWidget(self.check("在猫咪头上显示倒计时", "focus.badge"))
        c.addWidget(self.check("休息结束后自动开始下一轮", "focus.auto_next"))
        self.row(c, None, self.button("开始专注", app.focus_start), self.button("休息一下", app.focus_break),
                 self.button("停止", app.focus_stop))
        self.focus_now = QLabel("")
        c.addWidget(self.focus_now)
        c = self.card(lay, "最近 7 天")
        self.focus_hist = QLabel("")
        c.addWidget(self.focus_hist)
        return w

    # ---- reminders -----------------------------------------------------------------------
    def page_remind(self):
        app = self.app
        w, lay = self.page("提醒与日历", "到点了猫会跑过来告诉你。")
        c = self.card(lay, "提醒事项")
        self.rem_list = QListWidget()
        self.rem_list.setObjectName("plain")
        self.rem_list.setMinimumHeight(120)
        c.addWidget(self.rem_list)
        row = QHBoxLayout()
        self.rem_time = QLineEdit()
        self.rem_time.setPlaceholderText("15:00 或 +10")
        self.rem_time.setMaximumWidth(120)
        self.rem_text = QLineEdit()
        self.rem_text.setPlaceholderText("内容，如：开组会")
        self.rem_rep = QComboBox()
        for label, val in (("一次", "once"), ("每天", "daily"), ("工作日", "weekdays")):
            self.rem_rep.addItem(label, val)
        for x in (self.rem_time, self.rem_text, self.rem_rep, self.button("添加", self._add_reminder),
                  self.button("删除选中", self._del_reminder)):
            row.addWidget(x)
        c.addLayout(row)
        self.rem_msg = hint("")
        c.addWidget(self.rem_msg)
        c = self.card(lay, "日历（.ics 文件或订阅链接）")
        ics = QLineEdit(app.cfg["ics"])
        ics.setPlaceholderText("Outlook / Google 日历导出的 .ics 路径，或 https://… 订阅链接")
        ics.editingFinished.connect(lambda: app.set_cfg("ics", ics.text().strip(),
                                                        lambda: app.refresh_background("ics")))
        self.row(c, "来源", ics, stretch=False)
        self.row(c, "提前", self.spin("ics_lead", 0, 120, " 分钟提醒"))
        self.ics_info = hint("")
        c.addWidget(self.ics_info)
        self._fill_reminders()
        return w

    def _fill_reminders(self):
        self.rem_list.clear()
        rep = {"once": "一次", "daily": "每天", "weekdays": "工作日"}
        for r in self.app.cfg["reminders"]:
            when = r["time"] if r.get("repeat") != "once" else "%s %s" % (r.get("date", ""), r["time"])
            self.rem_list.addItem("%s   %s   （%s）" % (when, r["text"], rep.get(r.get("repeat"), "一次")))

    def _add_reminder(self):
        err = self.app.add_reminder("%s %s" % (self.rem_time.text().strip(), self.rem_text.text().strip()),
                                    self.rem_rep.currentData())
        self.rem_msg.setText(err or "已添加")
        if not err:
            self.rem_time.clear()
            self.rem_text.clear()
            self._fill_reminders()

    def _del_reminder(self):
        row = self.rem_list.currentRow()
        if row >= 0:
            del self.app.cfg["reminders"][row]
            self.app.save()
            self._fill_reminders()

    # ---- DeskTodo --------------------------------------------------------------------------
    # ---- the cat house ----------------------------------------------------------------------
    def _net_guide(self):
        from .house_net import GuideDialog, DEFAULT_PORT
        GuideDialog(self, self.app.cfg["house"].get("net_port", DEFAULT_PORT)).exec()

    def page_house(self):
        from . import house_art as HA
        app = self.app
        w, lay = self.page("猫咪小屋", "一座两层的 2.5D 小屋（正面视角）：二楼按你的户型（主卧、次卧、走廊、厕所、餐厅、客厅、厨房、阳台、楼道），"
                                     "一楼是猫咪游戏室、书房、洗衣房、阳光房和玄关，门外还有带秋千、池塘、大树的院子。猫猫咕咕住进去，和家人、家具一起生活。")
        c = self.card(lay, "小屋")
        self.house_state = hint("")
        c.addWidget(self.house_state)
        self.row(c, None, self.button("住进小屋 / 回到桌面", self._toggle_house),
                 self.button("装修（摆放家具）", self._house_edit),
                 self.button("都过来！", lambda: app.call_here()))
        self.row(c, "显示", self.combo([("二楼、一楼、户外三层一起看", "all"), ("一次只看一层", "one")],
                                      app.cfg["house"].get("mode", "all"), self._house_mode, 220))
        top = QCheckBox("小屋总在最前")
        top.setChecked(bool(app.cfg["house"].get("top")))
        top.toggled.connect(self._house_top)
        c.addWidget(top)
        mir = QCheckBox("左右翻转布局（主卧在右边、楼道在左边）")
        mir.setChecked(bool(app.cfg["house"].get("mirror", True)))
        mir.toggled.connect(self._house_mirror)
        c.addWidget(mir)
        lab = QCheckBox("在地板上显示房间名")
        lab.setChecked(bool(app.cfg["house"].get("labels", True)))
        lab.toggled.connect(lambda v: app.set_cfg("house.labels", v))
        c.addWidget(lab)
        c.addWidget(hint("小屋打开时，桌面上的猫会住进小屋；消息、待办、提醒照常由小屋里的猫告诉你。\n"
                         "左上角“全部”三层一起看，点“二楼 / 一楼 / 户外”只看那一层（🐾 表示猫在哪层；只看一层时，"
                         "一会儿没操作画面会自动跟着猫走）。"
                         "按住空白处拖动小屋，右下角拉大缩小；点猫摸摸，拖起猫可以放到家具上。\n"
                         "家人会按真实时间作息：早上做饭、白天看书 / 写作业 / 陪猫玩、晚上看电视、深夜睡觉，"
                         "有时会出门（从衣架拿外套）。"))
        c = self.card(lay, "猫咪生活")
        from . import house_cats as HC
        hc = app.cfg["house"]
        self.row(c, "流浪猫来访", self.combo([("经常", "often"), ("偶尔", "sometimes"), ("很少", "rare"), ("不来", "off")],
                                           hc.get("visitors", "sometimes"), lambda v: app.set_cfg("house.visitors", v), 120),
                 self.button("访客图鉴…", lambda: HC.open_book(self, app)))
        self.row(c, "默认猫粮", self.combo([(v, k) for k, v in HC.FOODS.items()], hc.get("food", "dry"),
                                         lambda v: app.set_cfg("house.food", v), 140))
        self.row(c, "家人自动出门", self.combo([("经常", "often"), ("偶尔", "sometimes"), ("很少", "rare"), ("不自动出门", "off")],
                                            hc.get("outings", "sometimes"), lambda v: app.set_cfg("house.outings", v), 140))
        for key, label in (("bubbles", "猫咪头上显示需求泡泡（饿了、困了、想玩、想被摸）"),
                           ("holiday", "节日装饰（春节、中秋、万圣节、圣诞、元旦前后自动挂上）"),
                           ("leaves", "季节变化（春天开花、秋天落叶、冬天下雪积雪）")):
            cb = QCheckBox(label)
            cb.setChecked(bool(hc.get(key, True)))
            cb.toggled.connect(lambda v, key=key: (app.set_cfg("house." + key, v),
                                                   app.house is not None and app.house.bg_cache.clear()))
            c.addWidget(cb)
        c.addWidget(hint("鼠标停在猫或家人身上会显示状态卡（心情、饱腹、精力、口味）；能点的家具会亮起来，手型光标。\n"
                         "右键猫可以喂零食（猫条、小鱼干、冻干、猫草），右键猫碗可以换猫粮。猫猫爱鸡肉罐头和猫条、不太爱干粮；"
                         "咕咕什么都吃，最爱鱼肉罐头和小鱼干。零食一天别喂太多，会吃腻。\n"
                         "白天院子里偶尔会有流浪猫来串门，右键喂它一顿，走的时候会在门口留个小礼物，点一下收进图鉴。\n"
                         "右键猫或家人 →“跟随TA”，画面会一直跟着它换楼层。\n"
                         "地图：小屋上方“🗺 地图”打开小镇地图，可以去学校、公园、湖边、商店街（超市 / 宠物店 / 咖啡馆）、山上和营地看看，"
                         "也能让全家一起去；地点之间可以直接走过去。右键家人 →“出门去…”，右键猫 →“带TA出门…”；控制家人时走出院门会问你去哪儿。"
                         "在空旷的户外，猫咪由家人牵着绳；进了教室、商店就松开绳子。家人也会偶尔自己出门：傍晚去公园散步、"
                         "周末去湖边划船野餐、去超市买东西、爬山、周五周六去营地露营过夜；小宝偶尔去学校。\n"
                         "对战：地图右边的对战区，每个场地一种游戏——🥊 横版格斗（竞技场、道场）、💣 泡泡堂（毛线工厂）、"
                         "❄ 雪球射击（雪球场）、🏁 屋顶竞速（屋顶月夜），其他场地是俯视角乱斗。点一个 →“⚔ 开始对战”，"
                         "1 对 1、2 对 2、混战都行，猫和人混着组队。按键都一样（WASD + J / K / L / 空格 / E），每个角色的技能各不相同；"
                         "第一次玩先试“🎓 新手训练”，对战中按 H 看操作。"))
        c = self.card(lay, "玩耍与联机")
        c.addWidget(hint("双击小屋里的猫或家人（或右键 → 我来控制TA）就能自己操控：WASD / 方向键走路，点地板走过去，"
                         "点家具就去用它；E 互动，F 拍一下 / 扔枕头，空格 扑过去 / 用枕头敲，T 说话，Esc 放开。\n"
                         "控制家人时点城堡里的娃娃就能抱着走，再点床、沙发、书桌等就放上去，G 放地上，点城堡放回去。\n"
                         "控制猫时空格朝方向键的方向跳（能跳上沙发、桌子、猫爬架，高处再跳下来）；控制家人时点猫就抱起来，"
                         "坐下猫就趴在腿上，E / G 放下。\n"
                         "小屋上方“🎮 玩耍”里有小游戏：抢小鱼干、捉蝴蝶、打闹对决、偷鱼大作战（一个人玩时有 AI 对手）；"
                         "数字键 1–4 是表情动作。右键家人可以让TA去喂猫、浇花、铲猫砂、做饭等。点电视开 / 关，右键电视换台。\n"
                         "联机（不需要在同一个网络；小屋右键空白处 → 🌐 联机）：房主“开房间”，把邀请码发给对方，对方“加入房间”，"
                         "两人共用这间小屋、两只猫和家人，都能装修、都能控制角色。开房间时会自动尝试 IPv6 和路由器自动端口映射，"
                         "邀请码里带着所有能试的地址；校园网 / 宿舍 / 大内网推荐两边都装 Tailscale——详细步骤点下面的按钮。\n"
                         "只想聊天、不开小屋？猫咪右键 → 去哪儿 → 🌐 远程串门：用房间码连上朋友，你的话由TA桌面上的猫说给TA听。"))
        self.row(c, None, self.button("开房间（我当房主）", lambda: self._house_net("host")),
                 self.button("加入房间", lambda: self._house_net("join")),
                 self.button("联机步骤（Tailscale / 公网）", self._net_guide))
        self.row(c, "回到桌面时", self.combo(
            [("房间开着就问我", "ask"), ("小屋后台继续运行（房间不关）", "bg"), ("关闭小屋和房间", "close")],
            app.cfg["house"].get("bg_choice", "ask"), lambda v: app.set_cfg("house.bg_choice", v), min_w=220))
        c = self.card(lay, "家人")
        self.people_box = QVBoxLayout()
        c.addLayout(self.people_box)
        self._fill_people()
        self.row(c, None, self.button("添加一位家人", self._add_person),
                 self.button("恢复默认家人", self._reset_people))
        c.addWidget(hint("名字留空时，大人用“猫咪怎么叫你”里的称呼（第一位叫第一个称呼），小孩叫“小宝”。"))
        c = self.card(lay, "家具")
        c.addWidget(hint("在小屋上点“装修”，就能拖动家具（也能拖到另一层）、右键翻转或删除、从“添加家具”里加新的。"
                         "共有 %d 种：%s。" % (len(HA.CATALOG), "、".join(v["name"] for v in HA.CATALOG.values()))))
        self.row(c, None, self.button("恢复默认家具布局", self._reset_layout))
        return w

    def _house_people(self):
        from . import house_art as HA
        conf = self.app.cfg["house"].get("people")
        if not isinstance(conf, list) or not conf:
            conf = [dict(p) for p in HA.DEFAULT_PEOPLE]
            self.app.cfg["house"]["people"] = conf
        return conf

    def _fill_people(self):
        from . import house_art as HA
        while self.people_box.count():
            item = self.people_box.takeAt(0)
            lay = item.layout()
            if lay is not None:
                while lay.count():
                    wi = lay.takeAt(0).widget()
                    if wi is not None:
                        wi.deleteLater()
            elif item.widget() is not None:
                item.widget().deleteLater()
        self.person_previews = {}
        titles = self.app.titles()
        n_adult = 0

        def combo(table, cur, cb, w=None):
            cbx = QComboBox()
            keys = list(table)
            cbx.addItems([table[k] for k in keys])
            cbx.setCurrentIndex(keys.index(cur) if cur in keys else 0)
            cbx.currentIndexChanged.connect(lambda k, keys=keys: cb(keys[k]))
            if w:
                cbx.setMaximumWidth(w)
            return cbx
        for i, pc in enumerate(self._house_people()):
            pc = dict(HA.person_default(pc.get("role")), **pc)
            row = QHBoxLayout()
            pv = QLabel()
            pv.setFixedSize(60, 60)
            pv.setPixmap(HA.person_preview(pc, 60))
            self.person_previews[i] = pv
            row.addWidget(pv)
            on = QCheckBox()
            on.setChecked(pc.get("on", True))
            on.setToolTip("在小屋里出现")
            on.toggled.connect(lambda v, i=i: self._set_person(i, "on", v))
            row.addWidget(on)
            name = QLineEdit(pc.get("name", ""))
            if pc.get("role") == "adult":
                name.setPlaceholderText(titles[n_adult] if n_adult < len(titles) else "家人")
                n_adult += 1
            else:
                name.setPlaceholderText("小宝")
            name.setMaximumWidth(100)
            name.editingFinished.connect(lambda i=i, e=name: self._set_person(i, "name", e.text().strip()[:8]))
            row.addWidget(name)
            row.addWidget(combo({"adult": "大人", "kid": "小孩"}, pc.get("role"), lambda v, i=i: self._set_person(i, "role", v)))
            row.addWidget(combo(HA.HAIR_STYLES, pc.get("hair"), lambda v, i=i: self._set_person(i, "hair", v)))
            row.addWidget(combo(HA.OUTFITS, pc.get("outfit"), lambda v, i=i: self._set_person(i, "outfit", v)))
            row.addWidget(combo(HA.ACCESSORIES, pc.get("acc"), lambda v, i=i: self._set_person(i, "acc", v)))
            rm = QPushButton("删除")
            rm.clicked.connect(lambda _=False, i=i: self._remove_person(i))
            row.addWidget(rm)
            row.addStretch(1)
            self.people_box.addLayout(row)
            row2 = QHBoxLayout()
            row2.addSpacing(66)
            for key, label in (("hair_c", "发色"), ("shirt", "衣服"), ("pants", "裤子"), ("skin", "肤色")):
                b = QPushButton(label)
                b.setIcon(self.swatch(pc.get(key, "#888888")))
                b.clicked.connect(lambda _=False, i=i, key=key, b=b: self._person_color(i, key, b))
                row2.addWidget(b)
            hs = min(HA.HEIGHTS, key=lambda v: abs(v - float(pc.get("height", 1.0) or 1.0)))
            row2.addWidget(combo(HA.HEIGHTS, hs, lambda v, i=i: self._set_person(i, "height", v)))
            if pc.get("role") == "adult":
                bd = QCheckBox("胡子")
                bd.setChecked(bool(pc.get("beard")))
                bd.toggled.connect(lambda v, i=i: self._set_person(i, "beard", v))
                row2.addWidget(bd)
            row2.addStretch(1)
            self.people_box.addLayout(row2)
            row3 = QHBoxLayout()
            row3.addSpacing(66)
            row3.addWidget(QLabel("起床"))
            wake = QComboBox()
            hours = [h / 2 for h in range(8, 24)]           # 4:00 .. 11:30
            wake.addItems(["%d:%02d" % (int(h), 30 if h % 1 else 0) for h in hours])
            wake.setCurrentIndex(min(range(len(hours)), key=lambda k: abs(hours[k] - float(pc.get("wake", 7)))))
            wake.currentIndexChanged.connect(lambda k, i=i, hours=hours: self._set_person(i, "wake", hours[k]))
            row3.addWidget(wake)
            row3.addWidget(QLabel("睡觉"))
            bed = QComboBox()
            beds = [h / 2 for h in range(38, 52)]           # 19:00 .. 1:30
            bed.addItems(["%d:%02d" % (int(h) % 24, 30 if h % 1 else 0) for h in beds])
            cur_bed = float(pc.get("bed", 23))
            cur_bed = cur_bed + 24 if cur_bed < 12 else cur_bed
            bed.setCurrentIndex(min(range(len(beds)), key=lambda k: abs(beds[k] - cur_bed)))
            bed.currentIndexChanged.connect(lambda k, i=i, beds=beds: self._set_person(i, "bed", beds[k] % 24))
            row3.addWidget(bed)
            row3.addWidget(combo(HA.OUTINGS, pc.get("out", "sometimes"), lambda v, i=i: self._set_person(i, "out", v)))
            row3.addStretch(1)
            self.people_box.addLayout(row3)
            sep = QFrame()
            sep.setFrameShape(QFrame.HLine)
            sep.setStyleSheet("color: #f0dccb;")
            self.people_box.addWidget(sep)

    def _people_changed(self):
        self.app.save()
        if self.app.house is not None:
            self.app.house.world.rebuild_people()

    def _set_person(self, i, key, value):
        from . import house_art as HA
        ppl = self._house_people()
        if 0 <= i < len(ppl) and ppl[i].get(key) != value:
            ppl[i][key] = value
            self._people_changed()
            if key == "role":
                QTimer.singleShot(0, self._fill_people)
            elif i in getattr(self, "person_previews", {}):
                pc = dict(HA.person_default(ppl[i].get("role")), **ppl[i])
                self.person_previews[i].setPixmap(HA.person_preview(pc, 60))

    def _person_color(self, i, key, btn):
        mac_activate()
        ppl = self._house_people()
        col = QColorDialog.getColor(QColor(ppl[i].get(key, "#888888")), self, "选择颜色")
        if col.isValid():
            btn.setIcon(self.swatch(col.name()))
            self._set_person(i, key, col.name())

    def _add_person(self):
        from . import house_art as HA
        ppl = self._house_people()
        if len(ppl) >= 6:
            return
        new = dict(HA.DEFAULT_PEOPLE[len(ppl) % 2])
        new["name"] = ""
        ppl.append(new)
        self._people_changed()
        self._fill_people()

    def _remove_person(self, i):
        ppl = self._house_people()
        if 0 <= i < len(ppl) and len(ppl) > 1:
            ppl.pop(i)
            self._people_changed()
            QTimer.singleShot(0, self._fill_people)

    def _reset_people(self):
        self.app.cfg["house"]["people"] = None
        self._house_people()
        self._people_changed()
        self._fill_people()

    def _reset_layout(self):
        if self.app.house is not None:
            self.app.house.world.reset_layout()
        else:
            self.app.cfg["house"]["items"] = None
            self.app.save()

    def _toggle_house(self):
        self.app.toggle_house()
        self.refresh_live()

    def _house_edit(self):
        self.app.open_house()
        self.app.house.set_edit(True)
        self.app.house.raise_()

    def _house_net(self, which):
        self.app.open_house()
        h = self.app.house
        if h is None:
            return
        from . import house_net
        h.raise_()
        if which == "host":
            house_net.open_room(h)
        else:
            house_net.JoinDialog(h).exec()

    def _house_mode(self, mode):
        if self.app.house is not None:
            self.app.house.set_mode(mode)
        else:
            self.app.set_cfg("house.mode", mode)

    def _house_mirror(self, on):
        if self.app.house is not None:
            self.app.house.set_mirror(on)
        else:
            self.app.set_cfg("house.mirror", on)

    def _house_top(self, on):
        if self.app.house is not None:
            if bool(self.app.cfg["house"].get("top")) != on:
                self.app.house.toggle_top()
        else:
            self.app.set_cfg("house.top", on)

    def launch_combo(self):
        from .host import LABELS
        app = self.app
        return self.combo([(LABELS[k], k) for k in ("both", "cats", "todo", "ask")], app.cfg.get("launch", "ask"),
                          lambda v: app.set_cfg("launch", v))

    def page_todo(self):
        app = self.app
        t = app.cfg["todo"]
        w, lay = self.page("待办", "待办清单和猫咪在同一个程序里，可以一起开，也可以只开一个。")
        if app.host is not None:
            c = self.card(lay, "待办程序")
            self.row(c, "启动时打开", self.launch_combo())
            c.addWidget(hint("启动时按住 Shift 可以重新选择。只开待办时，右键待办托盘图标 → 打开猫咪。"))
            self.row(c, None, self.button("打开待办窗口", lambda: app.todo_show()),
                     self.button("快速添加…", app.todo_quick_add),
                     self.button("关闭待办", lambda: app.todo_app.exit() if app.todo_app is not None else None))
        c = self.card(lay, "猫咪提醒")
        c.addWidget(self.check("让猫提醒待办", "todo.on", lambda: app.refresh_background("todo")))
        self.todo_info = hint("")
        c.addWidget(self.todo_info)
        self.row(c, None, self.button("现在提醒我一件", lambda: app.todo_nudge(force=True)))
        c = self.card(lay, "什么时候提醒")
        self.row(c, None, QLabel("每隔大约"), self.spin("todo.every", 10, 480, " 分钟"), QLabel("挑一件待办来提醒"))
        c.addWidget(hint("优先挑：过期的 → 今天到期的 → 明天到期的重要事 → 没日期的重要事；"
                         "同一件事 3 小时内不会重复提；专注时、离开电脑时不提。"))
        c.addWidget(self.check("早上第一次见面时，告诉我今天有几件待办（这时待办自己的早间汇总就不弹了）",
                               "todo.morning"))
        self.row(c, None, self.check("有具体时间的待办，提前", "todo.due"), self.spin("todo.lead", 0, 120, " 分钟"),
                 QLabel("跑来提醒"))
        c.addWidget(self.check("打勾完成时，猫会夸夸你", "todo.praise"))
        c.addWidget(hint("小技巧：猫跑来提醒待办时点一下它，就会打开待办并选中那一件。"
                         "右键猫 → 待办，可以直接“完成…”或“添加待办…”。"))
        c = self.card(lay, "高级：只开猫咪时读取的数据文件")
        path = QLineEdit(t.get("path", ""))
        path.setPlaceholderText("留空 = 自动（%s）" % todo_default_path())
        path.editingFinished.connect(lambda: app.set_cfg("todo.path", path.text().strip(),
                                                         lambda: app.refresh_background("todo")))
        self.row(c, "数据文件", path, self.button("选择…", lambda: self._pick_todo(path)), stretch=False)
        c.addWidget(hint("待办没开着时，猫会直接读这个文件（只读）。待办开着时用实时数据，这里不用管。"
                         "换数据文件夹请在待办窗口的 ⋯ 菜单 → 数据文件夹。"))
        return w

    def _pick_todo(self, edit):
        mac_activate()
        path, _ = QFileDialog.getOpenFileName(self, "选择待办数据文件 tasks.tsv", edit.text() or todo_default_path(),
                                              "待办数据 (tasks.tsv *.tsv);;所有文件 (*)")
        if path:
            edit.setText(path)
            self.app.set_cfg("todo.path", path, lambda: self.app.refresh_background("todo"))

    def _pick_todo_exe(self, edit):
        mac_activate()
        path, _ = QFileDialog.getOpenFileName(self, "选择 DeskTodo.exe", edit.text(), "程序 (*.exe);;所有文件 (*)")
        if path:
            edit.setText(path)
            self.app.set_cfg("todo.exe", path)

    # ---- messages ------------------------------------------------------------------------
    def page_msg(self):
        app = self.app
        w, lay = self.page("消息提醒", "Teams、微信、Outlook 等来新消息时，猫叼着信封跑来告诉你。")
        c = self.card(lay, "开关")
        c.addWidget(self.check("开启消息提醒", "msg.on", lambda: app.refresh_background("msg")))
        c.addWidget(self.check("猫跑到鼠标旁边告诉我（关掉则原地说一句）", "msg.run"))
        c.addWidget(self.check("显示发送人和内容预览（只在 Windows 系统通知里有；默认关闭，保护隐私）", "msg.preview"))
        c.addWidget(self.check("专注时先攒着，休息时一起告诉我", "msg.focus_hold"))
        c.addWidget(self.check("同时弹系统通知", "msg.tray"))
        self.msg_state = hint("")
        c.addWidget(self.msg_state)
        self.row(c, None, self.button("测试一下", app.test_msg))
        c = self.card(lay, "要提醒的程序")
        grid = QGridLayout()
        on = set(app.cfg["msg"]["apps"])
        for i, (key, (label, _)) in enumerate(MSG_APPS.items()):
            cb = QCheckBox(label)
            cb.setChecked(key in on)
            cb.toggled.connect(lambda v, k=key: self._msg_app(k, v))
            grid.addWidget(cb, i // 4, i % 4)
        c.addLayout(grid)
        if IS_WIN:
            text = ("工作原理（Windows）：① 读取 Windows 通知中心里新出现的通知——Teams、Outlook、邮件、Slack、"
                    "Telegram 等都会走这里，需要它们在“设置 → 系统 → 通知”里是允许通知的；"
                    "② 检测任务栏图标闪烁——微信、QQ、钉钉等来消息时会闪烁，需要在它们的设置里打开“新消息提醒”。"
                    "全部在本机完成，不上传任何内容。")
        elif IS_MAC:
            text = ("工作原理（macOS）：读取程序坞（Dock）图标上的红色数字角标，数字变大就提醒。"
                    "需要在“系统设置 → 通知”里允许这些程序显示标记。全部在本机完成，不上传任何内容。")
        else:
            text = "当前系统暂不支持消息提醒。"
        c.addWidget(hint(text))
        c = self.card(lay, "最近的消息")
        self.events = QListWidget()
        self.events.setObjectName("plain")
        self.events.setMinimumHeight(110)
        c.addWidget(self.events)
        return w

    def _msg_app(self, key, on):
        apps = [k for k in self.app.cfg["msg"]["apps"] if k != key]
        if on:
            apps.append(key)
        self.app.set_cfg("msg.apps", apps)

    # ---- weather -------------------------------------------------------------------------
    def page_weather(self):
        app = self.app
        w, lay = self.page("天气与节日", "联网获取天气（Open-Meteo）和法定节假日（Nager.Date），都不需要注册或密钥。")
        c = self.card(lay, "天气")
        c.addWidget(self.check("开启天气", "weather.on", lambda: app.refresh_background("weather")))
        city = QLineEdit(app.cfg["weather"]["city"])
        city.setPlaceholderText("留空 = 按网络位置自动定位；也可以填 Blacksburg、北京、Shanghai…")
        city.editingFinished.connect(lambda: app.set_cfg("weather.city", city.text().strip(),
                                                         lambda: app.refresh_background("weather")))
        self.row(c, "城市", city, stretch=False)
        self.row(c, "温度单位", self.combo([("自动", "auto"), ("摄氏度 °C", "C"), ("华氏度 °F", "F")],
                                       app.cfg["weather"]["unit"], lambda v: app.set_cfg("weather.unit", v)))
        c.addWidget(self.check("早上第一次见面时播报今天的天气", "weather.morning"))
        c.addWidget(self.check("快下雨 / 开始下雨下雪时提醒", "weather.rain"))
        c.addWidget(self.check("高温、严寒提醒", "weather.extreme"))
        c.addWidget(self.check("根据天气换装", "acc.weather", app.apply_accessories))
        c.addWidget(self.check("按日出日落切换夜间模式", "night_sun"))
        self.weather_now = QLabel("")
        self.weather_now.setWordWrap(True)
        c.addWidget(self.weather_now)
        self.row(c, None, self.button("立即刷新", lambda: app.refresh_background("weather")))
        c = self.card(lay, "节日")
        c.addWidget(self.check("节日当天来问候（前一天晚上也会提一句）", "holiday.on",
                               lambda: app.refresh_background("holiday")))
        cc = QLineEdit(app.cfg["holiday"]["countries"])
        cc.setPlaceholderText("留空 = 中国 + 当前所在国家；或填国家代码，如 CN, US")
        cc.editingFinished.connect(lambda: app.set_cfg("holiday.countries", cc.text().strip(),
                                                       lambda: app.refresh_background("holiday")))
        self.row(c, "国家 / 地区", cc, stretch=False)
        c.addWidget(self.check("节日装扮", "acc.festival", app.apply_accessories))
        self.holiday_now = hint("")
        c.addWidget(self.holiday_now)
        return w

    # ---- power ---------------------------------------------------------------------------
    def page_power(self):
        app = self.app
        w, lay = self.page("性能与功耗", "帧率越低越省电；省电档位下猫也会更懒。")
        c = self.card(lay, "功耗模式")
        self.power_desc = hint(POWER[app.cfg["power"]]["desc"])
        self.row(c, "档位", self.combo([(p["name"], i) for i, p in enumerate(POWER)], app.cfg["power"],
                                     self._set_power))
        c.addWidget(self.power_desc)
        c.addWidget(self.check("使用电池时自动切到「省电」或更低", "battery_save", app.apply_power))
        self.power_now = hint("")
        c.addWidget(self.power_now)
        c = self.card(lay, "电脑状态反应")
        c.addWidget(self.check("电量低、插上电源时说一声", "sys.battery"))
        c.addWidget(self.check("CPU 很忙时猫会热得吐舌头", "sys.cpu"))
        c.addWidget(self.check("断网 / 网络恢复时说一声", "sys.net"))
        return w

    def _set_power(self, i):
        self.app.set_power(i)
        self.power_desc.setText(POWER[i]["desc"])

    # ---- about ---------------------------------------------------------------------------
    def page_about(self):
        w, lay = self.page("关于", "猫猫咕咕 MeowCoo %s　·　更新于 %s" % (VERSION, VERSION_DATE))
        host = getattr(self.app, "host", None)
        if host is not None and getattr(host, "updater", None) is not None:
            from . import updater as U
            from .update_ui import pick_package
            up = host.updater
            c = self.card(lay, "更新")
            c.addWidget(hint("运行方式：%s。新版本发布在 GitHub（Claude_space_0 的 Releases，标签 meowcoo-v…）。"
                             "自动检查时会在后台下载并校验，好了猫咪会告诉你，点它就能重启更新；设置和数据都不会变。"
                             % U.kind_label()))
            self.update_state = QLabel()
            self.update_state.setWordWrap(True)
            c.addWidget(self.update_state)
            self.row(c, None, self.button("检查更新…", lambda: host.show_update(True)),
                     self.button("从更新包安装…", lambda: pick_package(host, self)))
            auto = QCheckBox("自动检查并下载更新（启动后和每 6 小时）")
            auto.setChecked(bool(up.cfg.get("auto", True)))
            auto.toggled.connect(up.set_auto)
            c.addWidget(auto)

            def show_state():
                st = {"idle": "", "checking": "正在检查…", "latest": "已经是最新版本",
                      "downloading": "正在下载新版本…", "ready": "新版本已经下载好，等你重启更新",
                      "error": "上次检查没成功：%s" % up.error}.get(up.state, "")
                if up.state == "ready" and up.info:
                    st = "新版本 %s 已经下载好，点“检查更新…”就能重启更新" % up.info["version"]
                last = float(up.cfg.get("last_check") or 0)
                if last:
                    st += ("　·　" if st else "") + "上次检查 %s" % time.strftime("%m-%d %H:%M", time.localtime(last))
                try:
                    self.update_state.setText(st)
                except RuntimeError:
                    pass
            up.changed.connect(show_state)
            show_state()
        c = self.card(lay, "文件")
        c.addWidget(hint("设置文件：%s\n数据目录：%s（声音、节假日缓存、错误日志）" % (CONFIG_PATH, DATA_DIR)))
        self.row(c, None, self.button("打开数据目录", lambda: QDesktopServices.openUrl(QUrl.fromLocalFile(DATA_DIR))))
        c = self.card(lay, "好感度")
        c.addWidget(hint("摸摸 +1，喂食 +2，陪玩 +3，完成一个番茄 +5。Lv.2 起被摸多了会翻肚皮。"
                         "关闭“全部装饰都能用”后，等级越高解锁的装饰越多。"))
        c = self.card(lay, "联网说明")
        c.addWidget(hint("只有开启天气或节日时才会联网：天气 api.open-meteo.com，城市搜索 geocoding-api.open-meteo.com，"
                         "自动定位 ipapi.co / ipwho.is / ip-api.com（只在没填城市时），节假日 date.nager.at。"
                         "消息提醒完全在本机进行。"))
        return w

    # ---- live refresh ----------------------------------------------------------------------
    def refresh_live(self):
        if not self.isVisible():
            return
        app = self.app
        eff = app.power_index
        self.power_now.setText("当前生效：%s%s" % (POWER[eff]["name"], "（电池供电）" if app.on_battery else ""))
        if app.cfg["acc"].get("all", True):
            self.unlock_label.setText("现在所有装饰都可以用。")
        else:
            lv = min(app.level(c) for c in app.cats)
            self.unlock_label.setText("已解锁：%s" % "、".join(ACC_LABEL[a] for a in unlocked_acc(max(1, lv))))
        self.focus_now.setText(app.focus_text() or "番茄钟未开始")
        days = sorted(app.cfg["focus_log"].items())[-7:]
        self.focus_hist.setText("\n".join("%s   %d 分钟" % (d, m) for d, m in days) or "还没有记录")
        self.ics_info.setText(app.ics_state())
        self.msg_state.setText(app.msg_state())
        self.todo_info.setText(app.todo_state())
        self.house_state.setText("小屋开着：%s 住在小屋里。" % "和".join(c.name for c in app.cats)
                                 if app.house is not None else "小屋关着：猫在桌面上。")
        self.events.clear()
        for t, src, msg in list(app.event_log)[-30:][::-1]:
            self.events.addItem("%s  [%s]  %s" % (time.strftime("%H:%M:%S", time.localtime(t)), src, msg))
        if not app.cfg["weather"]["on"]:
            self.weather_now.setText("天气已关闭")
        elif app.weather:
            self.weather_now.setText("现在：" + app.weather_text())
        else:
            self.weather_now.setText(app.weather_error and "获取失败：" + app.weather_error or "正在获取天气…")
        self.holiday_now.setText(app.next_holiday_text() if app.cfg["holiday"]["on"] else "节日问候已关闭")
        if not self.app.sounds.ready() and app.cfg["sound"]["on"]:
            self.sound_state.setText("正在生成声音…")
        elif self.sound_state.text().startswith("正在生成"):
            self.sound_state.setText("")
        if not any(lb.pixmap() and not lb.pixmap().isNull() for lb in self.previews.values()):
            self.refresh_previews()

    def showEvent(self, e):
        super().showEvent(e)
        self.refresh_previews()
