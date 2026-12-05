# -*- coding: utf-8 -*-
"""DeskTodo windows and custom-drawn controls (Qt port of Forms.cs / Controls.cs / TaskView.cs / TagBar.cs)."""

import datetime as _dt
import re
import sys

from PySide6.QtCore import QEvent, QPoint, QPointF, QRect, QRectF, Qt, QTimer, Signal
from PySide6.QtGui import (QColor, QCursor, QFont, QFontMetrics, QGuiApplication, QLinearGradient, QPainter,
                           QPainterPath, QPen)
from PySide6.QtWidgets import (QApplication, QCalendarWidget, QDialog, QInputDialog, QLineEdit, QMenu, QToolTip,
                               QVBoxLayout, QWidget)

from . import model, parser
from .i18n import EN_MON, EN_WD, T, ZH_WD, zh
from .theme import alpha, cur, draw_icon

IS_WIN = sys.platform.startswith("win")
IS_MAC = sys.platform == "darwin"
SHADOW = 12                     # transparent margin around the panel for the drop shadow


# ==================================================================================== helpers
def F(pt, bold=False):
    f = QFont(QApplication.font())
    f.setPointSizeF(pt)
    f.setWeight(QFont.DemiBold if bold else QFont.Normal)
    return f


def text_w(s, font):
    return QFontMetrics(font).horizontalAdvance(s)


def draw_text(p, s, font, r, color, align=Qt.AlignLeft | Qt.AlignVCenter, elide=True):
    p.setFont(font)
    p.setPen(QColor(color))
    r = QRectF(r)
    if elide:
        s = QFontMetrics(font).elidedText(s, Qt.ElideRight, int(max(0, r.width())))
    p.drawText(r, int(align) | Qt.TextSingleLine, s)


def fill_round(p, r, rad, color):
    p.save()
    p.setPen(Qt.NoPen)
    p.setBrush(QColor(color))
    r = QRectF(r)
    rad = min(rad, r.width() / 2, r.height() / 2)
    p.drawRoundedRect(r, rad, rad)
    p.restore()


def greeting():
    h = _dt.datetime.now().hour
    return T("greet.night" if h < 5 else "greet.morning" if h < 12 else "greet.afternoon" if h < 18
             else "greet.evening")


def long_date(d):
    if zh():
        return "%d月%d日 %s" % (d.month, d.day, ZH_WD[d.weekday()])
    return "%s, %s %d" % (EN_WD[d.weekday()], EN_MON[d.month - 1], d.day)


def style_menu(m):
    m.setStyleSheet(cur().menu_qss())
    m.setFont(F(9.5))
    m.setWindowFlags(m.windowFlags() | Qt.FramelessWindowHint | Qt.NoDropShadowWindowHint)
    m.setAttribute(Qt.WA_TranslucentBackground)
    return m


def menu_add(m, text, fn, checked=None, enabled=True):
    a = m.addAction(text)
    if checked is not None:
        a.setCheckable(True)
        a.setChecked(bool(checked))
    a.setEnabled(enabled)
    if fn is not None:
        a.triggered.connect(lambda _=False: fn())
    return a


def sub_menu(m, text):
    s = style_menu(QMenu(text, m))
    m.addMenu(s)
    return s


def clean_tag(s):
    s = (s or "").strip().lstrip("#＃").strip()
    s = re.sub(r"\s+", "-", s)
    s = re.sub(r"[^\w\-]", "", s)
    return s or None


def ask_tag(parent, title, initial=""):
    dlg = QInputDialog(parent)
    dlg.setWindowTitle(title)
    dlg.setLabelText(T("dlg.tagname"))
    dlg.setTextValue(initial or "")
    dlg.setWindowFlag(Qt.WindowStaysOnTopHint, True)
    if dlg.exec() != QDialog.Accepted:
        return None
    return clean_tag(dlg.textValue())


def pick_date(parent, initial):
    dlg = QDialog(parent, Qt.Dialog | Qt.WindowStaysOnTopHint)
    dlg.setWindowTitle(T("dlg.pick"))
    lay = QVBoxLayout(dlg)
    cal = QCalendarWidget()
    cal.setGridVisible(False)
    cal.setFirstDayOfWeek(Qt.Monday)
    if initial is not None:
        cal.setSelectedDate(initial.date())
    lay.addWidget(cal)
    out = {}
    cal.clicked.connect(lambda d: (out.update(d=d), dlg.accept()))
    cal.activated.connect(lambda d: (out.update(d=d), dlg.accept()))
    pos = QCursor.pos()
    dlg.move(pos.x() - 120, pos.y() - 20)
    if dlg.exec() == QDialog.Accepted and "d" in out:
        d = out["d"]
        return _dt.datetime(d.year(), d.month(), d.day())
    return None


# ==================================================================================== window base
class PanelWindow(QWidget):
    """Frameless rounded panel with a soft drop shadow; optionally resizable from its edges."""

    def __init__(self, flags=Qt.Window, resizable=False):
        super().__init__(None, flags | Qt.FramelessWindowHint)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.resizable = resizable
        self.setMouseTracking(True)
        self._edge = None

    def panel(self):
        return QRectF(SHADOW, SHADOW - 2, self.width() - 2 * SHADOW, self.height() - 2 * SHADOW)

    def inner(self):
        """Content rect (integer) inside the panel."""
        r = self.panel()
        return QRect(int(r.x()), int(r.y()), int(r.width()), int(r.height()))

    def paint_panel(self, p, color=None):
        th = cur()
        r = self.panel()
        p.setRenderHint(QPainter.Antialiasing)
        p.setPen(Qt.NoPen)
        for i in range(SHADOW, 0, -2):
            p.setBrush(QColor(0, 0, 0, int(5 + (SHADOW - i) * 1.6)))
            p.drawRoundedRect(r.adjusted(-i * 0.6, -i * 0.4, i * 0.6, i * 0.8), 10 + i * 0.6, 10 + i * 0.6)
        p.setBrush(color or th.bg)
        p.setPen(QPen(th.border, 1))
        p.drawRoundedRect(r.adjusted(0.5, 0.5, -0.5, -0.5), 10, 10)

    def edges_at(self, pos):
        if not self.resizable:
            return None
        r = self.panel()
        g = 7
        x, y = pos.x(), pos.y()
        if not r.adjusted(-g, -g, g, g).contains(QPointF(x, y)):
            return None
        e = Qt.Edges()
        if x < r.left() + g:
            e |= Qt.LeftEdge
        elif x > r.right() - g:
            e |= Qt.RightEdge
        if y < r.top() + g:
            e |= Qt.TopEdge
        elif y > r.bottom() - g:
            e |= Qt.BottomEdge
        return e if e else None

    def update_cursor(self, pos):
        e = self.edges_at(pos)
        if e is None:
            return False
        lr = bool(e & (Qt.LeftEdge | Qt.RightEdge))
        tb = bool(e & (Qt.TopEdge | Qt.BottomEdge))
        if lr and tb:
            diag = (e & Qt.LeftEdge and e & Qt.TopEdge) or (e & Qt.RightEdge and e & Qt.BottomEdge)
            self.setCursor(Qt.SizeFDiagCursor if diag else Qt.SizeBDiagCursor)
        else:
            self.setCursor(Qt.SizeHorCursor if lr else Qt.SizeVerCursor)
        return True

    def try_resize(self, pos):
        e = self.edges_at(pos)
        if e is None:
            return False
        wh = self.windowHandle()
        if wh is not None:
            wh.startSystemResize(e)
        return True

    def start_move(self):
        wh = self.windowHandle()
        if wh is not None:
            wh.startSystemMove()


# ==================================================================================== smart input
class SmartInput(QWidget):
    """A rounded text box with a live preview of what the parser understood (+ #tag completion)."""
    submitted = Signal(str)
    cancelled = Signal()
    navigate_down = Signal()
    focus_lost = Signal()

    BOX_H, CHIPS_H = 42, 28

    def __init__(self, tag_source=None):
        super().__init__()
        self.default_today = False
        self.hint = ""
        self.editing = None
        self.tag_source = tag_source
        self.preview = None
        self.suggestions = []
        self.suggest_rects = []
        self.hover_suggest = -1
        self.box = QLineEdit(self)
        self.box.setFrame(False)
        self.box.setFont(F(10.5))
        self.box.textChanged.connect(lambda _: self.update_preview())
        self.box.installEventFilter(self)
        self.setMouseTracking(True)
        self.setFixedHeight(self.BOX_H + self.CHIPS_H)
        self.apply_theme()

    def apply_theme(self):
        th = cur()
        self.box.setStyleSheet("QLineEdit { background: transparent; color: %s; border: none; "
                               "selection-background-color: %s; }" % (th.text.name(), alpha(th.accent, 120).name(QColor.HexArgb)))
        self.update_cue()
        self.update()

    def update_cue(self):
        self.box.setPlaceholderText(T("input.edit") if self.editing is not None else T("input.add"))

    def resizeEvent(self, e):
        x = 40
        h = self.box.sizeHint().height()
        self.box.setGeometry(x, (self.BOX_H - h) // 2 + 1, max(10, self.width() - x - 12), h)

    def eventFilter(self, obj, e):
        if obj is self.box and e.type() == QEvent.KeyPress:
            k = e.key()
            if k in (Qt.Key_Return, Qt.Key_Enter):
                t = self.box.text().strip()
                if t:
                    self.submitted.emit(t)
                return True
            if k == Qt.Key_Escape:
                self.cancelled.emit()
                return True
            if k == Qt.Key_Tab and self.suggestions:
                self.complete_tag(self.suggestions[0])
                return True
            if k == Qt.Key_Down:
                self.navigate_down.emit()
                return True
        if obj is self.box and e.type() in (QEvent.FocusIn, QEvent.FocusOut):
            self.update()
            if e.type() == QEvent.FocusOut:
                QTimer.singleShot(150, self.focus_lost.emit)
        return False

    PARTIAL = re.compile(r"[#＃]([\w\-]*)$")

    def update_suggestions(self):
        self.suggestions = []
        if self.tag_source is None or self.box.cursorPosition() != len(self.box.text()):
            return
        m = self.PARTIAL.search(self.box.text())
        if not m:
            return
        part = m.group(1).lower()
        for t in self.tag_source():
            tl = t.lower()
            if not tl.startswith(part) or tl == part:
                continue
            self.suggestions.append(t)
            if len(self.suggestions) == 8:
                break

    def complete_tag(self, tag):
        txt = self.box.text()
        m = self.PARTIAL.search(txt)
        if not m:
            return
        self.box.setText(txt[:m.start()] + "#" + tag + " ")
        self.box.setCursorPosition(len(self.box.text()))
        self.box.setFocus()

    def begin_edit(self, t):
        self.editing = t
        self.box.setText(parser.to_text(t))
        self.update_cue()
        self.box.setFocus()
        self.box.setSelection(0, len(t.title))
        self.update()

    def reset(self):
        self.editing = None
        self.box.setText("")
        self.update_cue()
        self.update()

    def update_preview(self):
        t = self.box.text().strip()
        self.preview = parser.parse(t, _dt.datetime.now(), self.default_today and self.editing is None) if t else None
        self.update_suggestions()
        self.update()

    def mouseMoveEvent(self, e):
        h = -1
        for i, r in enumerate(self.suggest_rects):
            if r.contains(e.position()):
                h = i
        if h != self.hover_suggest:
            self.hover_suggest = h
            self.setCursor(Qt.PointingHandCursor if h >= 0 else Qt.ArrowCursor)
            self.update()

    def mousePressEvent(self, e):
        for i, r in enumerate(self.suggest_rects):
            if i < len(self.suggestions) and r.contains(e.position()):
                self.complete_tag(self.suggestions[i])
                return
        if e.position().y() < self.BOX_H:
            self.box.setFocus()

    def paintEvent(self, e):
        th = cur()
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        focus = self.box.hasFocus()
        box = QRectF(0.5, 0.5, self.width() - 1.5, self.BOX_H - 1.5)
        p.setBrush(th.surface)
        p.setPen(QPen(alpha(th.accent, 210) if focus else th.border, 1.5 if focus else 1.0))
        p.drawRoundedRect(box, 10, 10)
        draw_icon(p, "edit" if self.editing is not None else "add", QRectF(10, 0, 22, self.BOX_H),
                  th.accent if focus else th.sub, 1.05)
        y, h = self.BOX_H + 5, 20
        self.suggest_rects = []
        if self.suggestions:
            self.draw_suggestions(p, y, h)
        elif self.preview is None:
            hint = T("input.editing") if self.editing is not None else self.hint
            draw_text(p, hint, F(8.5), QRectF(6, y, self.width() - 12, h), th.faint)
        else:
            self.draw_chips(p, 2, y, h)
        p.end()

    def draw_suggestions(self, p, y, h):
        th = cur()
        f = F(8.5)
        lead = T("input.tab")
        x = 4
        lw = text_w(lead, f)
        draw_text(p, lead, f, QRectF(x, y, lw + 2, h), th.faint)
        x += lw + 8
        for i, s in enumerate(self.suggestions):
            label = "#" + s
            w = text_w(label, f) + 16
            if x + w > self.width():
                break
            r = QRectF(x, y, w, h)
            c = th.tag_color(s)
            fill_round(p, r, h / 2, alpha(c, 80 if self.hover_suggest == i else (40 if th.dark else 26)))
            if i == 0:
                p.setPen(QPen(alpha(c, 160), 1))
                p.setBrush(Qt.NoBrush)
                p.drawRoundedRect(r.adjusted(0.5, 0.5, -0.5, -0.5), h / 2, h / 2)
            draw_text(p, label, f, r, c, Qt.AlignCenter)
            self.suggest_rects.append(r)
            x += w + 6

    def draw_chips(self, p, x, y, h):
        th = cur()
        now = _dt.datetime.now()
        pr = self.preview
        chips = []
        if pr.due is not None:
            past = pr.due < now if pr.has_time else pr.due.date() < now.date()
            chips.append(("calendar", model.format_due(pr.due, pr.has_time, now, True), th.danger if past else th.accent))
        if pr.priority > 0:
            chips.append(("flag", model.priority_name(pr.priority), th.priority(pr.priority)))
        if pr.repeat != model.NONE:
            chips.append(("repeat", model.repeat_label(pr.repeat, pr.due, True), th.success))
        for tag in pr.tags:
            chips.append((None, "#" + tag, th.tag_color(tag)))
        f = F(8.5)
        if not chips:
            msg = T("input.nodate_save") if self.editing is not None else T("input.nodate_add")
            draw_text(p, msg, f, QRectF(6, y, self.width() - 12, h), th.faint)
            return
        for icon, text, c in chips:
            iw = 16 if icon else 0
            w = iw + text_w(text, f) + 16
            if x + w > self.width():
                break
            r = QRectF(x, y, w, h)
            fill_round(p, r, h / 2, alpha(c, 40 if th.dark else 26))
            if icon:
                draw_icon(p, icon, QRectF(x + 7, y, 14, h), c, 0.75)
            draw_text(p, text, f, QRectF(x + 8 + iw, y, w - iw - 12, h), c)
            x += w + 6


# ==================================================================================== tag bar
class TagBar(QWidget):
    """Strip of tag chips: click to filter, "+ Tag" to create, right-click to rename / recolour / delete."""

    def __init__(self, app, host):
        super().__init__()
        self.app, self.host = app, host
        self.selected = None
        self.rects, self.names = [], []
        self.add_rect = QRectF()
        self.hover = -2
        self.scroll_x = 0
        self.content_w = 0
        self.setMouseTracking(True)
        self.setFixedHeight(30)

    def paintEvent(self, e):
        th = cur()
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        self.rects, self.names = [], []
        f, fs, fc = F(8.5), F(8.5, True), F(7.5)
        h = 24
        y = (self.height() - h) / 2
        x = 2 - self.scroll_x
        for d in self.app.tag_defs:
            sel = (self.selected or "").lower() == d.name.lower()
            count = self.app.tag_count(d.name)
            label = "#" + d.name
            lf = fs if sel else f
            tw = text_w(label, lf)
            cs = str(count) if count > 0 else None
            cw = text_w(cs, fc) + 6 if cs else 0
            r = QRectF(x, y, tw + cw + 20, h)
            c = th.tag_color(d.name)
            hov = self.hover == len(self.names)
            text = (th.bg if th.dark else QColor("white")) if sel else c
            fill_round(p, r, h / 2, c if sel else alpha(c, 64 if hov else (30 if th.dark else 20)))
            draw_text(p, label, lf, QRectF(r.x() + 10, y, tw + 2, h), text, elide=False)
            if cs:
                draw_text(p, cs, fc, QRectF(r.x() + 10 + tw + 6, y, cw, h), alpha(text, 190) if sel else alpha(c, 170),
                          elide=False)
            self.rects.append(r)
            self.names.append(d.name)
            x = r.right() + 6
        add = T("addtag.new") if not self.app.tag_defs else T("addtag")
        self.add_rect = QRectF(x, y, text_w(add, f) + 20, h)
        if self.hover == -1:
            fill_round(p, self.add_rect, h / 2, th.hover)
        pen = QPen(th.border, 1, Qt.DashLine)
        p.setPen(pen)
        p.setBrush(Qt.NoBrush)
        p.drawRoundedRect(self.add_rect.adjusted(0.5, 0.5, -0.5, -0.5), h / 2, h / 2)
        draw_text(p, add, f, self.add_rect, th.text if self.hover == -1 else th.sub, Qt.AlignCenter, elide=False)
        x = self.add_rect.right()
        if not self.app.tag_defs:
            draw_text(p, T("addtag.hint"), f, QRectF(x + 10, y, max(0, self.width() - x - 10), h), th.faint)
        self.content_w = x + self.scroll_x + 4
        fw = 24
        if self.content_w - self.scroll_x > self.width():
            g = QLinearGradient(self.width() - fw, 0, self.width(), 0)
            g.setColorAt(0, alpha(th.bg, 0))
            g.setColorAt(1, th.bg)
            p.fillRect(QRectF(self.width() - fw + 1, 0, fw, self.height()), g)
        if self.scroll_x > 0:
            g = QLinearGradient(0, 0, fw, 0)
            g.setColorAt(0, th.bg)
            g.setColorAt(1, alpha(th.bg, 0))
            p.fillRect(QRectF(0, 0, fw - 1, self.height()), g)
        p.end()

    def hit(self, pos):
        if self.add_rect.contains(pos):
            return -1
        for i, r in enumerate(self.rects):
            if r.contains(pos):
                return i
        return -2

    def mouseMoveEvent(self, e):
        h = self.hit(e.position())
        if h == self.hover:
            return
        self.hover = h
        self.setCursor(Qt.PointingHandCursor if h > -2 else Qt.ArrowCursor)
        tip = T("tip.addtag") if h == -1 else (T("tip.tagchip", tag=self.names[h]) if h >= 0 else "")
        if tip:
            QToolTip.showText(e.globalPosition().toPoint(), tip, self)
        else:
            QToolTip.hideText()
        self.update()

    def leaveEvent(self, e):
        self.hover = -2
        self.update()

    def mousePressEvent(self, e):
        h = self.hit(e.position())
        if e.button() == Qt.LeftButton:
            if h == -1:
                self.app.prompt_new_tag(self, None)
            elif h >= 0:
                name = self.names[h]
                self.host.set_tag_filter(None if (self.selected or "").lower() == name.lower() else name)
        elif e.button() == Qt.RightButton and h >= 0:
            self.show_tag_menu(self.names[h], e.globalPosition().toPoint())

    def show_tag_menu(self, name, gp):
        app = self.app
        m = style_menu(QMenu(self))
        sel = (self.selected or "").lower() == name.lower()
        menu_add(m, T("m.showall") if sel else T("m.show", tag=name),
                 lambda: self.host.set_tag_filter(None if sel else name))

        def rename():
            n = ask_tag(self, T("dlg.rename", tag=name), name)
            if n:
                app.rename_tag(name, n)
        menu_add(m, T("m.rename"), rename)
        col = sub_menu(m, T("m.color"))
        d = app.find_tag(name)
        menu_add(col, T("m.auto"), lambda: app.set_tag_color(name, -1), d is None or d.color < 0)
        for i in range(8):
            a = menu_add(col, T("color.%d" % i), lambda i=i: app.set_tag_color(name, i), d is not None and d.color == i)
            a.setIcon(color_dot(cur().palette[i]))
        m.addSeparator()
        menu_add(m, T("m.deltag"), lambda: app.delete_tag(self, name))
        m.exec(gp)

    def wheelEvent(self, e):
        d = e.angleDelta().y() or e.angleDelta().x()
        self.scroll_x = max(0, min(self.scroll_x - d * 40 / 120, max(0, self.content_w - self.width())))
        self.update()

    def reveal(self):
        self.update()
        for i, n in enumerate(self.names):
            if n.lower() != (self.selected or "").lower():
                continue
            r = self.rects[i]
            if r.left() < 0:
                self.scroll_x += r.left() - 4
            elif r.right() > self.width():
                self.scroll_x += r.right() - self.width() + 24
            self.scroll_x = max(0, self.scroll_x)


class ListBar(QWidget):
    """The 共享 view's strip: one chip per shared list (click = only that list, right-click = its code),
    and "+ New / join"."""

    def __init__(self, app, host):
        super().__init__()
        self.app, self.host = app, host
        self.items = []                 # (rect, list id or "" for all, name)
        self.add_rect = QRectF()
        self.hover = None
        self.scroll_x = 0
        self.content_w = 0
        self.setMouseTracking(True)
        self.setFixedHeight(30)

    def paintEvent(self, e):
        th = cur()
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        self.items = []
        f, fs, fc = F(8.5), F(8.5, True), F(7.5)
        h = 24
        y = (self.height() - h) / 2
        x = 2 - self.scroll_x
        sy = self.app.sync
        lists = sy.lists()
        shared = sy.shared_map()
        chips = ([("", T("list.all"))] if len(lists) > 1 else []) + lists
        for lid, name in chips:
            sel = (self.host.cur_list or "") == lid if len(lists) > 1 else True
            cnt = sum(1 for t in self.app.tasks if not t.done and shared.get(t.id) and (not lid or shared[t.id] == lid))
            lf = fs if sel else f
            tw = text_w(name, lf)
            cs = str(cnt) if cnt else None
            cw = text_w(cs, fc) + 6 if cs else 0
            dot = 10 if lid else 0
            r = QRectF(x, y, dot + tw + cw + 20, h)
            c = th.accent
            hov = self.hover == lid
            text = (th.bg if th.dark else QColor("white")) if sel else c
            fill_round(p, r, h / 2, c if sel else alpha(c, 64 if hov else (30 if th.dark else 20)))
            if lid:
                state, names = sy.room_state(lid)
                dc = th.success if names else (alpha(text, 120) if state != "off" else th.danger)
                p.save()
                p.setPen(QPen(text if sel else th.surface, 1.2))
                p.setBrush(dc)
                p.drawEllipse(QPointF(r.x() + 12, y + h / 2), 3.2, 3.2)
                p.restore()
            draw_text(p, name, lf, QRectF(r.x() + 10 + dot, y, tw + 2, h), text, elide=False)
            if cs:
                draw_text(p, cs, fc, QRectF(r.x() + 10 + dot + tw + 6, y, cw, h),
                          alpha(text, 190) if sel else alpha(c, 170), elide=False)
            self.items.append((r, lid, name))
            x = r.right() + 6
        add = T("list.new")
        self.add_rect = QRectF(x, y, text_w(add, f) + 34, h)
        if self.hover == "+":
            fill_round(p, self.add_rect, h / 2, th.hover)
        p.setPen(QPen(th.border, 1, Qt.DashLine))
        p.setBrush(Qt.NoBrush)
        p.drawRoundedRect(self.add_rect.adjusted(0.5, 0.5, -0.5, -0.5), h / 2, h / 2)
        col = th.text if self.hover == "+" else th.sub
        draw_icon(p, "add", QRectF(self.add_rect.x() + 8, y, 14, h), col, 0.7)
        draw_text(p, add, f, self.add_rect.adjusted(24, 0, 0, 0), col, elide=False)
        self.content_w = self.add_rect.right() + self.scroll_x + 4
        fw = 24
        if self.content_w - self.scroll_x > self.width():
            g = QLinearGradient(self.width() - fw, 0, self.width(), 0)
            g.setColorAt(0, alpha(th.bg, 0))
            g.setColorAt(1, th.bg)
            p.fillRect(QRectF(self.width() - fw + 1, 0, fw, self.height()), g)
        p.end()

    def hit(self, pos):
        if self.add_rect.contains(pos):
            return "+"
        for r, lid, _ in self.items:
            if r.contains(pos):
                return lid
        return None

    def mouseMoveEvent(self, e):
        h = self.hit(e.position())
        if h == self.hover:
            return
        self.hover = h
        self.setCursor(Qt.PointingHandCursor if h is not None else Qt.ArrowCursor)
        tip = T("tip.list.new") if h == "+" else (T("tip.list") if h else "")
        if tip:
            QToolTip.showText(e.globalPosition().toPoint(), tip, self)
        else:
            QToolTip.hideText()
        self.update()

    def leaveEvent(self, e):
        self.hover = None
        self.update()

    def mousePressEvent(self, e):
        h = self.hit(e.position())
        if e.button() == Qt.LeftButton:
            if h == "+":
                self.app.show_sync(self.host)
            elif h is not None:
                self.host.set_list(h or None)
        elif e.button() == Qt.RightButton and h and h != "+":
            self.show_list_menu(h, e.globalPosition().toPoint())

    def show_list_menu(self, lid, gp):
        sy = self.app.sync
        m = style_menu(QMenu(self))
        code = sy.code_of(lid)
        a = menu_add(m, code, None, enabled=False)
        a.setFont(F(9.5, True))
        menu_add(m, T("m.copycode"), lambda: QGuiApplication.clipboard().setText(code))
        m.addSeparator()

        def rename():
            dlg = QInputDialog(self)
            dlg.setWindowTitle(T("m.renamelist"))
            dlg.setLabelText(T("sync.name.ph"))
            dlg.setTextValue(sy.list_name(lid))
            if dlg.exec() == QDialog.Accepted and dlg.textValue().strip():
                sy.rename_list(lid, dlg.textValue().strip())
        menu_add(m, T("m.renamelist"), rename)
        menu_add(m, T("m.leave"), lambda: leave_list(self, self.app, lid))
        m.addSeparator()
        menu_add(m, T("m.sync"), lambda: self.app.show_sync(self.host))
        m.exec(gp)

    def wheelEvent(self, e):
        d = e.angleDelta().y() or e.angleDelta().x()
        self.scroll_x = max(0, min(self.scroll_x - d * 40 / 120, max(0, self.content_w - self.width())))
        self.update()


def leave_list(parent, app, lid):
    from PySide6.QtWidgets import QMessageBox
    if QMessageBox.question(parent, T("m.leave"), T("sync.leave.q", name=app.sync.list_name(lid)),
                            QMessageBox.Ok | QMessageBox.Cancel) == QMessageBox.Ok:
        app.sync.leave_list(lid)
        return True
    return False


def color_dot(c):
    from PySide6.QtGui import QIcon, QPixmap
    pm = QPixmap(12, 12)
    pm.fill(Qt.transparent)
    p = QPainter(pm)
    p.setRenderHint(QPainter.Antialiasing)
    p.setPen(Qt.NoPen)
    p.setBrush(QColor(c))
    p.drawEllipse(QRectF(0.5, 0.5, 11, 11))
    p.end()
    return QIcon(pm)


# ==================================================================================== task list
class Hit:
    __slots__ = ("r", "kind", "task", "tag", "key")

    def __init__(self, r, kind, task=None, tag=None, key=None):
        self.r, self.kind, self.task, self.tag, self.key = r, kind, task, tag, key


class TaskView(QWidget):
    ROW_H, GAP = 40, 6                     # one line per task, a gap between the cards

    def __init__(self, app, host):
        super().__init__()
        self.app, self.host = app, host
        self.tab = model.TODAY
        self.tag_filter = None
        self.rows = []
        self.hits = []
        self.collapsed = {"tagdone"}         # a tag's finished tasks start folded away
        self.just_done = {}
        self.selected_id = None
        self.hover = (None, None, None, None)   # task id, kind, tag, key
        self.scroll = 0
        self.content_h = 0
        self.snack = None                    # {"text", "action", "cb", "until"}
        self.expanded_id = None              # the one task opened up to show everything + its checklist
        self.exp_k = 1.0                     # opening animation 0 .. 1
        self.exp_dir = 1
        self.exp_timer = QTimer(self)
        self.exp_timer.setInterval(16)
        self.exp_timer.timeout.connect(self.step_expand)
        self.sub_edit = None                 # QLineEdit over a checklist line while typing
        self.sub_key = None                  # (task id, index or "new")
        self.timer = QTimer(self)
        self.timer.setInterval(120)
        self.timer.timeout.connect(self.on_timer)
        self.press = None                    # (task, press position) until it turns into a click or a drag
        self.drag = None                     # {"task", "src", "dy", "y", "target"} while a task is dragged
        self.drag_timer = QTimer(self)       # scrolls while the dragged card is near the top / bottom edge
        self.drag_timer.setInterval(30)
        self.drag_timer.timeout.connect(self.drag_scroll)
        self.setMouseTracking(True)
        self.setFocusPolicy(Qt.StrongFocus)

    # ---- data
    def rebuild(self):
        sy = self.app.sync
        self.rows = model.build_rows(self.app.tasks, self.tab, self.tag_filter, _dt.datetime.now(),
                                     self.just_done, self.collapsed, sy.shared_map(), sy.lists(),
                                     getattr(self.host, "cur_list", None))
        y = 2
        for i, r in enumerate(self.rows):
            if r.kind == 0 and i > 0:
                y += 6                       # a little air above each group
            r.y = y
            r.h = 28 if r.kind == 0 else (180 if r.kind == 2 else self.ROW_H)
            if r.kind == 1 and r.task.id == self.expanded_id:
                full = self.expanded_layout(r.task)["h"]
                k = self.exp_k * self.exp_k * (3 - 2 * self.exp_k)
                r.h = int(self.ROW_H + (full - self.ROW_H) * k)
            y += r.h + (self.GAP if r.kind == 1 else 2)
        self.content_h = y + 24
        self.clamp()
        self.update()

    def reset_scroll(self):
        self.scroll = 0

    def prune_expanded(self):
        if self.expanded_id is not None and self.app.find(self.expanded_id) is None:
            self.cancel_sub_edit()
            self.expanded_id = None
            self.exp_k = 1.0
            self.exp_timer.stop()

    def contains(self, tid):
        return any(r.kind == 1 and r.task.id == tid for r in self.rows)

    def select_task(self, tid):
        self.selected_id = tid
        for r in self.rows:
            if r.kind == 1 and r.task.id == tid:
                self.ensure_visible(r)
        self.update()

    def select_first(self):
        for r in self.rows:
            if r.kind == 1:
                self.selected_id = r.task.id
                self.ensure_visible(r)
                break
        self.setFocus()
        self.update()

    def selected(self):
        return next((t for t in self.app.tasks if t.id == self.selected_id), None) if self.selected_id else None

    def mark_just_done(self, tid):
        self.just_done[tid] = _dt.datetime.now() + _dt.timedelta(milliseconds=900)
        self.timer.start()

    def clear_just_done(self):
        self.just_done.clear()

    def show_snack(self, text, action=None, cb=None, undo=False):
        if undo:
            action, cb = T("snack.undo"), self.app.undo
        secs = 7 if (cb is not None and not undo) else 5
        self.snack = {"text": text, "action": action, "cb": cb,
                      "until": _dt.datetime.now() + _dt.timedelta(seconds=secs)}
        self.timer.start()
        self.update()

    def hide_snack(self):
        self.snack = None
        self.update()

    def on_timer(self):
        now = _dt.datetime.now()
        expired = [k for k, v in self.just_done.items() if v <= now]
        for k in expired:
            del self.just_done[k]
        if self.snack and now >= self.snack["until"] and self.hover[1] not in ("snack", "snackact"):
            self.snack = None
            self.update()
        if expired:
            self.rebuild()
        if not self.just_done and self.snack is None:
            self.timer.stop()

    def clamp(self):
        self.scroll = max(0, min(self.scroll, max(0, self.content_h - self.height())))

    def ensure_visible(self, r):
        if r.y < self.scroll:
            self.scroll = r.y
        elif r.y + r.h > self.scroll + self.height() - 50:
            self.scroll = r.y + r.h - self.height() + 50
        self.clamp()

    def resizeEvent(self, e):
        self.clamp()

    # ---- painting
    def paintEvent(self, e):
        th = cur()
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        p.fillRect(self.rect(), th.bg)
        self.hits = []
        scrollable = self.content_h > self.height()
        right = self.width() - (10 if scrollable else 4)
        for r in self.rows:
            top = r.y - self.scroll
            if top + r.h < 0 or top > self.height():
                continue
            if r.kind == 0:
                self.paint_header(p, r, top, right)
            elif r.kind == 1:
                if self.drag is not None and r.task is self.drag["task"]:
                    self.paint_drag_hole(p, r, top, right)
                else:
                    self.paint_task(p, r, top, right)
            else:
                self.paint_empty(p, r, top)
        if self.drag is not None:
            self.paint_drag(p, right)
        if scrollable:
            th_h = max(30, self.height() * self.height() / self.content_h)
            th_y = (self.height() - th_h) * self.scroll / max(1, self.content_h - self.height())
            fill_round(p, QRectF(self.width() - 6, th_y, 3, th_h), 2, alpha(th.faint, 110))
        self.paint_snack(p)
        p.end()

    # ---- dragging a task to another place ------------------------------------------------------------
    def paint_drag_hole(self, p, r, top, right):
        th = cur()
        rr = QRectF(6, top, right - 6, self.ROW_H)
        p.save()
        p.setPen(QPen(alpha(th.faint, 150), 1.2, Qt.DashLine))
        p.setBrush(alpha(th.hover, 120))
        p.drawRoundedRect(rr.adjusted(1, 1, -1, -1), 9, 9)
        p.restore()

    def paint_drag(self, p, right):
        th = cur()
        d = self.drag
        tgt = d.get("target")
        top = d["y"] - d["dy"]
        if tgt is not None:                       # where it will land: an accent line with a dot at each end
            y = tgt[2] - self.scroll
            p.save()
            p.setPen(QPen(th.accent, 2.2, Qt.SolidLine, Qt.RoundCap))
            p.drawLine(QPointF(10, y), QPointF(right - 2, y))
            p.setPen(Qt.NoPen)
            p.setBrush(th.accent)
            p.drawEllipse(QPointF(8, y), 3.5, 3.5)
            p.drawEllipse(QPointF(right, y), 3.5, 3.5)
            p.restore()
        # the card itself, lifted and a little narrower, under the mouse (the line's ends stay visible)
        r = model.Row(1)
        r.task, r.key, r.h = d["task"], d["task"].id, self.ROW_H
        src = d["row"]
        r.meta_due, r.has_meta, r.due_today, r.due_overdue = src.meta_due, src.has_meta, src.due_today, src.due_overdue
        inset = 16
        n = len(self.hits)
        p.save()
        p.setPen(Qt.NoPen)
        for i, a in ((7, 16), (3, 26)):
            p.setBrush(QColor(0, 0, 0, a))
            p.drawRoundedRect(QRectF(6 + inset - i / 2, top + i, right - 6 - 2 * inset + i, self.ROW_H), 11, 11)
        p.setOpacity(0.94)
        p.translate(inset, 0)
        self.paint_task(p, r, top, right - 2 * inset)
        p.restore()
        del self.hits[n:]
        if tgt is not None and tgt[3]:            # into another group: say what happens
            label = tgt[3]
            f = F(8, True)
            w = text_w(label, f) + 16
            lr = QRectF(right - inset - w, top - 20, w, 18)
            fill_round(p, lr, 9, th.accent)
            draw_text(p, label, f, lr, QColor("white"), Qt.AlignCenter, elide=False)

    def group_of(self, tid):
        key = None
        for r in self.rows:
            if r.kind == 0:
                key = r.key
            elif r.kind == 1 and r.task.id == tid:
                return key
        return None

    def group_tasks(self, key, skip=None):
        out, cur_key = [], None
        for r in self.rows:
            if r.kind == 0:
                cur_key = r.key
            elif r.kind == 1 and cur_key == key and r.task is not skip:
                out.append(r.task)
        return out

    def start_drag(self, t, pos):
        row = next((r for r in self.rows if r.kind == 1 and r.task is t), None)
        if row is None:
            return
        self.commit_sub_edit()
        if self.expanded_id == t.id:              # an opened task folds up while it is carried
            self.expanded_id = None
            self.exp_k = 1.0
            self.exp_timer.stop()
            self.rebuild()
            row = next((r for r in self.rows if r.kind == 1 and r.task is t), row)
        dy = min(max(8.0, pos.y() - (row.y - self.scroll)), self.ROW_H - 8.0)
        self.drag = {"task": t, "src": self.group_of(t.id), "dy": dy, "y": pos.y(), "row": row, "target": None}
        self.selected_id = t.id
        self.hover = (None, None, None, None)
        QToolTip.hideText()
        self.setCursor(Qt.ClosedHandCursor)
        self.drag_timer.start()
        self.update_drag_target()

    def update_drag_target(self):
        """The gap nearest to the card's middle among the groups it may go into."""
        d = self.drag
        y = d["y"] - d["dy"] + self.ROW_H / 2 + self.scroll
        today = _dt.datetime.now()
        rows = self.rows
        best = None
        keyed, cur_key, idx = [], None, 0
        for i, r in enumerate(rows):
            if r.kind == 0:
                cur_key, idx = r.key, 0
                ok = cur_key == d["src"] or model.drop_date(cur_key, today) is not None
                nxt = rows[i + 1] if i + 1 < len(rows) else None
                if ok and (r.collapsed or nxt is None or nxt.kind != 1):
                    keyed.append((r.y + r.h + 2, cur_key, 10 ** 6))
                continue
            if r.kind != 1 or cur_key is None:
                continue
            ok = cur_key == d["src"] or model.drop_date(cur_key, today) is not None
            if not ok:
                continue
            if r.task is d["task"]:
                keyed.append((r.y + r.h / 2, cur_key, ("self", idx)))
                continue
            keyed.append((r.y - self.GAP / 2, cur_key, idx))
            idx += 1
            keyed.append((r.y + r.h + self.GAP / 2, cur_key, idx))
        for gy, key, idx in keyed:
            dist = abs(gy - y)
            if best is None or dist < best[0]:
                best = (dist, gy, key, idx)
        if best is None:
            d["target"] = None
        else:
            _, gy, key, idx = best
            if isinstance(idx, tuple):            # back where it came from
                d["target"] = None
            else:
                n = len(self.group_tasks(key, d["task"]))
                idx = min(idx, n)
                label = ""
                if key != d["src"]:
                    hdr = next((r for r in rows if r.kind == 0 and r.key == key), None)
                    label = "→ " + (hdr.text if hdr is not None else key)
                d["target"] = (key, idx, gy, label)
        self.update()

    def drag_scroll(self):
        d = self.drag
        if d is None:
            self.drag_timer.stop()
            return
        edge = 34
        step = 0
        if d["y"] < edge:
            step = -max(3, (edge - d["y"]) / 2.5)
        elif d["y"] > self.height() - edge:
            step = max(3, (d["y"] - self.height() + edge) / 2.5)
        if step:
            old = self.scroll
            self.scroll += step
            self.clamp()
            if self.scroll != old:
                self.update_drag_target()

    def finish_drag(self, cancel=False):
        d, self.drag = self.drag, None
        self.drag_timer.stop()
        self.setCursor(Qt.PointingHandCursor)
        if d is None:
            return
        tgt = d.get("target")
        if cancel or tgt is None:
            self.update()
            return
        key, idx, _, _ = tgt
        seq = self.group_tasks(key, d["task"])
        if key == d["src"]:
            cur = self.group_tasks(key)
            if cur.index(d["task"]) == idx:
                self.update()
                return
        self.app.move_task(d["task"], d["src"], key, seq, idx)
        self.select_task(d["task"].id)

    def move_by_key(self, t, step):
        """Ctrl+↑ / Ctrl+↓: one place up / down inside its group."""
        key = self.group_of(t.id)
        if key is None:
            return
        cur = self.group_tasks(key)
        i = cur.index(t)
        j = i + step
        if not 0 <= j < len(cur):
            return
        seq = [x for x in cur if x is not t]
        self.app.move_task(t, key, key, seq, j)
        self.select_task(t.id)

    def paint_header(self, p, r, top, right):
        th = cur()
        hr = QRectF(6, top, right - 6, r.h)
        if self.hover[1] == "header" and self.hover[3] == r.key:
            fill_round(p, hr, 6, alpha(th.hover, 160))
        draw_icon(p, "right" if r.collapsed else "down", QRectF(hr.x() + 6, top + 4, 14, r.h - 4), th.faint, 0.8)
        f = F(9, True)
        tx, tw = hr.x() + 26, text_w(r.text, f)
        draw_text(p, r.text, f, QRectF(tx, top + 4, tw + 2, r.h - 4), th.danger if r.danger else th.sub, elide=False)
        draw_text(p, str(r.count), F(8.5), QRectF(tx + tw + 6, top + 4, 40, r.h - 4), th.faint)
        if r.sub and r.key.startswith("L:"):            # a shared list: who else is around
            state, names = self.app.sync.room_state(r.sub)
            if state == "off":
                label, col = "", th.faint
            elif state == "connecting":
                label, col = T("list.connecting"), th.faint
            elif names:
                label, col = T("list.online", names="、".join(names[:3]) + ("…" if len(names) > 3 else "")), th.success
            else:
                label, col = T("list.alone"), th.faint
            if label:
                fs = F(8)
                lw = min(text_w(label, fs) + 2, hr.width() * 0.55)
                lr = QRectF(hr.right() - 8 - lw, top + 4, lw, r.h - 4)
                draw_text(p, label, fs, lr, col)
                dot = QRectF(lr.x() - 10, top + 4 + (r.h - 4) / 2 - 3, 6, 6)
                p.save()
                p.setPen(Qt.NoPen)
                p.setBrush(col)
                p.drawEllipse(dot)
                p.restore()
        self.hits.append(Hit(hr, "header", key=r.key))

    def paint_task(self, p, r, top, right):
        """One line per task: a soft card, a colour bar for its tag on the left, title, then (on the right)
        when it is due, a repeat mark and its tags as small coloured labels."""
        th = cur()
        t = r.task
        rr = QRectF(6, top, right - 6, r.h)
        hov, sel = self.hover[0] == t.id, self.selected_id == t.id
        self.hits.append(Hit(rr, "row", t))
        if t.id == self.expanded_id:
            self.paint_expanded(p, r, top, right)
            return
        card = th.selected if sel else (th.hover if hov else th.surface)
        p.save()
        p.setPen(QPen(alpha(th.border, 120 if th.dark else 200), 1))
        p.setBrush(card)
        p.drawRoundedRect(rr.adjusted(0.5, 0.5, -0.5, -0.5), 9, 9)
        p.restore()
        bar_c = th.tag_color(t.tags[0]) if t.tags else (th.priority(t.priority) if t.priority > 0 else None)
        if bar_c is not None:
            fill_round(p, QRectF(rr.x() + 6, rr.y() + 9, 3.5, rr.height() - 18), 1.75,
                       alpha(bar_c, 110) if t.done else bar_c)
        cy = top + r.h / 2
        check = QRectF(rr.x() + 15, cy - 9, 18, 18)
        self.draw_check(p, check, t.priority, t.done, hov and self.hover[1] == "check")
        self.hits.append(Hit(check.adjusted(-5, -5, 5, 5), "check", t))
        tx = rr.x() + 42
        show_actions = hov and not t.done
        # right-hand side, laid out from the right edge inwards
        x_right = rr.right() - 10
        if show_actions:
            bs = 26
            by = cy - bs / 2
            dele = QRectF(rr.right() - 6 - bs, by, bs, bs)
            post = QRectF(dele.x() - bs - 2, by, bs, bs)
            if self.hover[1] == "postpone":
                fill_round(p, post, 6, QColor(56, 58, 72) if th.dark else th.border)
            if self.hover[1] == "delete":
                fill_round(p, dele, 6, alpha(th.danger, 40))
            draw_icon(p, "forward", post, th.sub, 0.85)
            draw_icon(p, "cancel", dele, th.danger if self.hover[1] == "delete" else th.sub, 0.85)
            self.hits.append(Hit(post, "postpone", t))
            self.hits.append(Hit(dele, "delete", t))
            x_right = post.x() - 6
        else:
            x_right = self.paint_meta(p, r, tx + 60, cy, x_right)
        title_r = QRectF(tx, cy - 10, max(10, x_right - 8 - tx), 20)
        ft = F(10)
        draw_text(p, t.title, ft, title_r, th.faint if t.done else th.text)
        if t.done:
            w = min(text_w(t.title, ft), title_r.width())
            p.setPen(QPen(th.faint, 1.2))
            p.drawLine(QPointF(title_r.x(), cy + 1), QPointF(title_r.x() + w, cy + 1))

    # ---- the opened-up task --------------------------------------------------------------------------
    SUB_H = 26

    def info_items(self, t):
        """(icon, text, colour) for the details line of an opened task."""
        th = cur()
        now = _dt.datetime.now()
        out = []
        if t.due is not None:
            days = (t.due.date() - now.date()).days
            when = model.format_due(t.due, t.has_time, now, True)
            if t.done:
                rel = ""
            elif days < 0 or (days == 0 and t.has_time and t.due < now):
                rel = T("exp.over", n=max(1, -days)) if days < 0 else ""
            elif days == 0:
                rel = T("exp.today")
            elif days == 1:
                rel = T("exp.left1")
            else:
                rel = T("exp.left", n=days)
            over = not t.done and (t.due < now if t.has_time else days < 0)
            out.append(("calendar", when + ("  ·  " + rel if rel and rel.lower() not in when.lower() else ""),
                        th.danger if over else th.accent if days == 0 else th.sub))
        if t.repeat != model.NONE:
            out.append(("repeat", model.repeat_label(t.repeat, t.due, True), th.sub))
        if getattr(t, "remind_at", None) is not None and not t.done:
            out.append(("bell", T("exp.remind", t=t.remind_at.strftime("%H:%M")), th.sub))
        if t.priority > 0:
            out.append(("flag", model.priority_name(t.priority), th.priority(t.priority)))
        sy = self.app.sync
        lid = sy.list_of(t.id)
        if lid and lid in sy.st["lists"]:
            ab, db = sy.who(t.id)
            if ab:
                out.append(("person", T("exp.by.add", who=ab), th.sub))
            if t.done and db:
                out.append(("tick", T("exp.by.done", who=db), th.success))
            out.append(("people", sy.list_name(lid), th.faint))
        return out

    def expanded_layout(self, t):
        """Where everything of an opened task goes (relative to its card); also gives the card's height."""
        cw = max(120.0, self.width() - 10 - 6 - 6)
        x0, x1 = 42.0, cw - 12
        ft = F(10)
        fm = QFontMetrics(ft)
        tw = int(max(40, x1 - 64 - x0))
        tr = fm.boundingRect(QRect(0, 0, tw, 4000), int(Qt.TextWordWrap), t.title)
        title_h = max(20, tr.height())
        y = 10 + title_h + 6
        lay = {"title": QRectF(x0, 10, tw, title_h), "info": [], "subs": [], "add": None}
        fi, fc = F(8.5), F(8)
        x, line_h = x0, 20
        for icon, text, col in self.info_items(t):
            w = 17 + text_w(text, fi) + 2
            if x > x0 and x + w > x1:
                x, y = x0, y + line_h
            lay["info"].append((QRectF(x, y, min(w, x1 - x), line_h), "info", (icon, text, col)))
            x += w + 12
        for tag in t.tags:
            w = text_w(tag, fc) + 14
            if x > x0 and x + w > x1:
                x, y = x0, y + line_h
            lay["info"].append((QRectF(x, y + 1, w, 18), "tag", tag))
            x += w + 5
        if lay["info"]:
            y += line_h + 6
        for i, row in enumerate(self.app.subs_of(t)):
            lay["subs"].append((QRectF(x0 - 4, y, x1 - x0 + 4, self.SUB_H), i, row))
            y += self.SUB_H
        if not t.done:
            lay["add"] = QRectF(x0 - 4, y, x1 - x0 + 4, self.SUB_H)
            y += self.SUB_H
        lay["h"] = int(y + 8)
        return lay

    def toggle_expand(self, t):
        self.commit_sub_edit()
        if self.expanded_id == t.id:
            self.exp_dir = -1
        else:
            self.expanded_id = t.id
            self.exp_k, self.exp_dir = 0.0, 1
        self.exp_timer.start()
        self.rebuild()

    def collapse(self):
        if self.expanded_id is not None:
            self.commit_sub_edit()
            self.exp_dir = -1
            self.exp_timer.start()

    def step_expand(self):
        self.exp_k = max(0.0, min(1.0, self.exp_k + self.exp_dir * 0.11))
        if self.exp_dir < 0 and self.exp_k <= 0:
            self.expanded_id = None
            self.exp_k = 1.0
            self.exp_timer.stop()
        elif self.exp_dir > 0 and self.exp_k >= 1:
            self.exp_timer.stop()
            for r in self.rows:
                if r.kind == 1 and r.task.id == self.expanded_id:
                    self.ensure_visible(r)
        self.rebuild()

    def paint_expanded(self, p, r, top, right):
        th = cur()
        t = r.task
        rr = QRectF(6, top, right - 6, r.h)
        hov, sel = self.hover[0] == t.id, self.selected_id == t.id
        p.save()
        p.setPen(QPen(alpha(th.accent, 120), 1.2))
        p.setBrush(th.selected if sel and not th.dark else th.surface)
        p.drawRoundedRect(rr.adjusted(0.5, 0.5, -0.5, -0.5), 10, 10)
        p.setClipRect(rr.adjusted(1, 1, -1, -1))
        bar_c = th.tag_color(t.tags[0]) if t.tags else (th.priority(t.priority) if t.priority > 0 else None)
        if bar_c is not None:
            fill_round(p, QRectF(rr.x() + 6, rr.y() + 9, 3.5, rr.height() - 18), 1.75, bar_c)
        lay = self.expanded_layout(t)
        ox, oy = rr.x(), rr.y()
        tr = lay["title"].translated(ox, oy)
        check = QRectF(ox + 15, oy + 10 + 1, 18, 18)
        self.draw_check(p, check, t.priority, t.done, hov and self.hover[1] == "check")
        self.hits.append(Hit(check.adjusted(-5, -5, 5, 5), "check", t))
        p.setFont(F(10))
        p.setPen(th.faint if t.done else th.text)
        p.drawText(tr, int(Qt.TextWordWrap | Qt.AlignLeft | Qt.AlignTop), t.title)
        if hov and not t.done:
            bs = 26
            dele = QRectF(rr.right() - 6 - bs, oy + 7, bs, bs)
            post = QRectF(dele.x() - bs - 2, oy + 7, bs, bs)
            if self.hover[1] == "postpone":
                fill_round(p, post, 6, QColor(56, 58, 72) if th.dark else th.border)
            if self.hover[1] == "delete":
                fill_round(p, dele, 6, alpha(th.danger, 40))
            draw_icon(p, "forward", post, th.sub, 0.85)
            draw_icon(p, "cancel", dele, th.danger if self.hover[1] == "delete" else th.sub, 0.85)
            self.hits.append(Hit(post, "postpone", t))
            self.hits.append(Hit(dele, "delete", t))
        fi, fc = F(8.5), F(8)
        for rect, kind, data in lay["info"]:
            rect = rect.translated(ox, oy)
            if kind == "info":
                icon, text, col = data
                draw_icon(p, icon, QRectF(rect.x(), rect.y(), 13, rect.height()), col, 0.72)
                draw_text(p, text, fi, QRectF(rect.x() + 17, rect.y(), rect.width() - 17, rect.height()), col)
            else:
                tc = th.tag_color(data)
                hov_tag = self.hover[1] == "tag" and self.hover[2] == data and self.hover[0] == t.id
                fill_round(p, rect, 6, alpha(tc, 70 if hov_tag else (40 if th.dark else 26)))
                draw_text(p, data, fc, rect, tc, Qt.AlignCenter, elide=False)
                self.hits.append(Hit(rect, "tag", t, data))
        if lay["subs"] or lay["add"] is not None:
            y0 = (lay["subs"][0][0] if lay["subs"] else lay["add"]).y() + oy - 3
            p.setPen(QPen(alpha(th.border, 220), 1))
            p.drawLine(QPointF(ox + 40, y0), QPointF(rr.right() - 12, y0))
        fs = F(9.5)
        for rect, i, row in lay["subs"]:
            rect = rect.translated(ox, oy)
            hk = self.hover[0] == t.id and self.hover[3] == i
            if hk and self.hover[1] in ("sub_text", "sub_check", "sub_del"):
                fill_round(p, rect, 6, th.hover)
            box = QRectF(rect.x() + 6, rect.center().y() - 7, 14, 14)
            p.setPen(QPen(th.success if row["d"] else th.faint, 1.4))
            p.setBrush(alpha(th.success, 230) if row["d"] else Qt.NoBrush)
            p.drawRoundedRect(box, 4, 4)
            if row["d"]:
                self.draw_tick(p, box.adjusted(2.5, 2.5, -2.5, -2.5), QColor("white"))
            self.hits.append(Hit(box.adjusted(-4, -5, 4, 5), "sub_check", t, key=i))
            txt = QRectF(rect.x() + 28, rect.y(), rect.width() - 28 - 26, rect.height())
            if self.sub_key == (t.id, i):
                self.place_sub_edit(txt)
            else:
                draw_text(p, row["t"], fs, txt, th.faint if row["d"] else th.text)
                if row["d"]:
                    w = min(text_w(row["t"], fs), txt.width())
                    p.setPen(QPen(th.faint, 1.1))
                    p.drawLine(QPointF(txt.x(), txt.center().y() + 1), QPointF(txt.x() + w, txt.center().y() + 1))
            self.hits.append(Hit(txt, "sub_text", t, key=i))
            if hk:
                dr = QRectF(rect.right() - 24, rect.y() + 2, 22, rect.height() - 4)
                draw_icon(p, "cancel", dr, th.danger if self.hover[1] == "sub_del" else th.faint, 0.7)
                self.hits.append(Hit(dr, "sub_del", t, key=i))
        if lay["add"] is not None:
            rect = lay["add"].translated(ox, oy)
            txt = QRectF(rect.x() + 28, rect.y(), rect.width() - 34, rect.height())
            if self.sub_key == (t.id, "new"):
                draw_icon(p, "add", QRectF(rect.x() + 6, rect.y(), 14, rect.height()), th.accent, 0.7)
                self.place_sub_edit(txt)
            else:
                hk = self.hover[0] == t.id and self.hover[1] == "sub_add"
                if hk:
                    fill_round(p, rect, 6, th.hover)
                draw_icon(p, "add", QRectF(rect.x() + 6, rect.y(), 14, rect.height()), th.accent if hk else th.faint, 0.7)
                draw_text(p, T("sub.add"), fs, txt, th.accent if hk else th.faint)
            self.hits.append(Hit(rect, "sub_add", t))
        p.restore()

    # ---- typing a checklist line
    def start_sub_edit(self, t, key):
        self.commit_sub_edit()
        if self.sub_edit is None:
            e = QLineEdit(self)
            e.setFrame(False)
            e.setFont(F(9.5))
            e.installEventFilter(self)
            e.editingFinished.connect(self.commit_sub_edit)
            self.sub_edit = e
        th = cur()
        self.sub_edit.setStyleSheet("QLineEdit { background: %s; color: %s; border: 1px solid %s; border-radius: 5px;"
                                    " padding: 0 4px; }" % (th.surface.name(), th.text.name(), alpha(th.accent, 160).name()))
        self.sub_key = (t.id, key)
        rows = self.app.subs_of(t)
        self.sub_edit.setText(rows[key]["t"] if isinstance(key, int) and key < len(rows) else "")
        self.sub_edit.setPlaceholderText(T("sub.hint"))
        self.sub_edit.show()
        self.update()
        QTimer.singleShot(0, lambda: (self.sub_edit.setFocus(), self.sub_edit.selectAll()) if self.sub_edit else None)

    def place_sub_edit(self, r):
        e = self.sub_edit
        if e is None:
            return
        g = QRect(int(r.x()) - 4, int(r.center().y() - 11), int(r.width()) + 4, 22)
        if e.geometry() != g:
            e.setGeometry(g)

    def commit_sub_edit(self, keep_going=False):
        if self.sub_key is None or self.sub_edit is None:
            return
        tid, key = self.sub_key
        text = self.sub_edit.text()
        self.sub_key = None
        t = self.app.find(tid)
        if t is not None:
            if key == "new":
                if text.strip():
                    self.app.add_sub(t, text)
                    if keep_going:
                        self.start_sub_edit(t, "new")
                        return
            else:
                self.app.edit_sub(t, key, text)
        self.sub_edit.hide()
        self.setFocus()
        self.rebuild()

    def cancel_sub_edit(self):
        self.sub_key = None
        if self.sub_edit is not None:
            self.sub_edit.hide()
        self.setFocus()
        self.update()

    def eventFilter(self, obj, e):
        if obj is self.sub_edit and e.type() == QEvent.KeyPress:
            if e.key() in (Qt.Key_Return, Qt.Key_Enter):
                self.commit_sub_edit(keep_going=self.sub_key is not None and self.sub_key[1] == "new")
                return True
            if e.key() == Qt.Key_Escape:
                self.cancel_sub_edit()
                return True
        return False

    def paint_meta(self, p, r, min_x, cy, max_x):
        """Due date / repeat / tags, right-aligned on the task's line; returns where they start."""
        th = cur()
        t = r.task
        fm, ft = F(8.5), F(8)
        h = 18
        y = cy - h / 2
        items = []                               # (kind, width, payload) from left to right
        if r.meta_due:
            dc = th.faint if t.done else (th.danger if r.due_overdue else (th.accent if r.due_today else th.sub))
            items.append(("due", text_w(r.meta_due, fm) + 17, (r.meta_due, dc)))
        if t.repeat != model.NONE:
            items.append(("rep", 14, None))
        sd, sn = self.app.sub_progress(t)
        if sn:
            items.append(("subs", text_w("%d/%d" % (sd, sn), ft) + 19, (sd, sn)))
        for tag in t.tags:
            items.append(("tag", text_w(tag, ft) + 14, tag))
        # drop tags from the end while they do not fit (a "+n" says how many are hidden)
        def total(lst):
            return sum(w for _, w, _ in lst) + 5 * max(0, len(lst) - 1)
        hidden = 0
        while items and total(items) > max_x - min_x and items[-1][0] == "tag":
            items.pop()
            hidden += 1
        if hidden:
            items.append(("more", text_w("+%d" % hidden, ft) + 4, hidden))
        while items and total(items) > max_x - min_x:
            items.pop(0)
        x = max_x - total(items)
        start = x
        for kind, w, data in items:
            if kind == "due":
                text, dc = data
                draw_icon(p, "calendar", QRectF(x, y, 13, h), dc, 0.72)
                draw_text(p, text, fm, QRectF(x + 16, y, w - 16, h), dc, elide=False)
            elif kind == "rep":
                draw_icon(p, "repeat", QRectF(x, y, 13, h), th.faint if t.done else th.sub, 0.72)
            elif kind == "subs":
                sd, sn = data
                full = sd == sn
                ring = QRectF(x + 1, y + 3, 12, 12)
                col = th.success if full else (th.faint if t.done else th.sub)
                p.save()
                p.setBrush(Qt.NoBrush)
                p.setPen(QPen(alpha(col, 70), 2))
                p.drawEllipse(ring)
                if sd:
                    p.setPen(QPen(col, 2, Qt.SolidLine, Qt.RoundCap))
                    p.drawArc(ring, 90 * 16, -int(360 * 16 * sd / sn))
                p.restore()
                draw_text(p, "%d/%d" % data, ft, QRectF(x + 17, y, w - 17, h), col, elide=False)
            elif kind == "tag":
                cr = QRectF(x, y, w, h)
                tc = th.tag_color(data)
                hov_tag = self.hover[1] == "tag" and self.hover[2] == data and self.hover[0] == t.id
                fill_round(p, cr, 6, alpha(tc, 70 if hov_tag else (40 if th.dark else 26)))
                draw_text(p, data, ft, cr, alpha(tc, 150) if t.done else tc, Qt.AlignCenter, elide=False)
                self.hits.append(Hit(cr, "tag", t, data))
            else:
                draw_text(p, "+%d" % data, ft, QRectF(x, y, w, h), th.faint, Qt.AlignCenter, elide=False)
            x += w + 5
        return start

    @staticmethod
    def draw_check(p, r, priority, done, hover):
        th = cur()
        ring = th.priority(priority) if priority > 0 else th.faint
        rf = r.adjusted(0.5, 0.5, -0.5, -0.5)
        p.save()
        if done:
            p.setPen(Qt.NoPen)
            p.setBrush(th.accent)
            p.drawEllipse(rf)
            TaskView.draw_tick(p, rf, QColor("white"))
            p.restore()
            return
        if priority > 0:
            p.setPen(Qt.NoPen)
            p.setBrush(alpha(ring, 30 if th.dark else 22))
            p.drawEllipse(rf)
        p.setPen(QPen(ring, 1.6))
        p.setBrush(Qt.NoBrush)
        p.drawEllipse(rf)
        if hover:
            TaskView.draw_tick(p, rf, alpha(ring, 180))
        p.restore()

    @staticmethod
    def draw_tick(p, r, c):
        p.save()
        p.setPen(QPen(QColor(c), 1.7, Qt.SolidLine, Qt.RoundCap, Qt.RoundJoin))
        p.setBrush(Qt.NoBrush)
        path = QPainterPath(QPointF(r.x() + r.width() * 0.28, r.y() + r.height() * 0.52))
        path.lineTo(r.x() + r.width() * 0.44, r.y() + r.height() * 0.68)
        path.lineTo(r.x() + r.width() * 0.73, r.y() + r.height() * 0.35)
        p.drawPath(path)
        p.restore()

    def paint_empty(self, p, r, top):
        th = cur()
        cx, cy, rad = self.width() / 2, top + 52, 24
        circle = QRectF(cx - rad, cy - rad, rad * 2, rad * 2)
        p.setPen(Qt.NoPen)
        p.setBrush(alpha(th.accent, 34 if th.dark else 22))
        p.drawEllipse(circle)
        self.draw_tick(p, circle.adjusted(8, 8, -8, -8), th.accent)
        draw_text(p, r.text, F(11, True), QRectF(16, cy + rad + 12, self.width() - 32, 26), th.text, Qt.AlignCenter)
        p.setFont(F(9))
        p.setPen(th.faint)
        p.drawText(QRectF(24, cy + rad + 40, self.width() - 48, 44), int(Qt.AlignHCenter | Qt.AlignTop | Qt.TextWordWrap),
                   r.sub)

    def paint_snack(self, p):
        sn = self.snack
        if not sn:
            return
        th = cur()
        f, fb = F(9), F(9, True)
        act = sn["action"] is not None and sn["cb"] is not None
        uw = text_w(sn["action"], fb) + 22 if act else 0
        avail = self.width() - 20
        w = min(avail, text_w(sn["text"], f) + uw + 36)
        r = QRectF(10 + (avail - w) / 2, self.height() - 48, w, 38)
        bg = QColor(234, 234, 240) if th.dark else QColor(40, 41, 48)
        fg = QColor(28, 29, 34) if th.dark else QColor("white")
        ac = QColor(79, 91, 213) if th.dark else QColor(155, 166, 255)
        fill_round(p, r, 10, bg)
        self.hits.append(Hit(r, "snack"))
        draw_text(p, sn["text"], f, QRectF(r.x() + 16, r.y(), r.width() - 20 - uw, r.height()), fg)
        if act:
            ur = QRectF(r.right() - uw - 5, r.y() + 5, uw, r.height() - 10)
            if self.hover[1] == "snackact":
                fill_round(p, ur, 6, alpha(ac, 40))
            draw_text(p, sn["action"], fb, ur, ac, Qt.AlignCenter, elide=False)
            self.hits.append(Hit(ur, "snackact"))

    # ---- mouse
    def hit_at(self, pos):
        for h in reversed(self.hits):
            if h.r.contains(pos):
                return h
        return None

    def update_hover(self, pos, gpos=None):
        h = self.hit_at(pos)
        new = (h.task.id if h and h.task else None, h.kind if h else None, h.tag if h else None, h.key if h else None)
        if new == self.hover:
            return
        self.hover = new
        kind = new[1]
        self.setCursor(Qt.IBeamCursor if kind == "sub_text" else
                       Qt.PointingHandCursor if kind not in (None, "snack") else Qt.ArrowCursor)
        tip = None
        if kind == "check":
            tip = T("tip.check.done") if h.task.done else T("tip.check")
        elif kind == "postpone":
            tip = T("tip.postpone")
        elif kind == "delete":
            tip = T("tip.delete")
        elif kind == "tag":
            tip = T("tip.tag", tag=h.tag)
        elif kind == "sub_del":
            tip = T("tip.sub.del")
        if tip and gpos is not None:
            QToolTip.showText(gpos, tip, self)
        else:
            QToolTip.hideText()
        self.update()

    def mouseMoveEvent(self, e):
        pos = e.position()
        if self.drag is not None:
            self.drag["y"] = pos.y()
            self.update_drag_target()
            return
        if self.press is not None and (e.buttons() & Qt.LeftButton):
            t, p0 = self.press
            if (pos - p0).manhattanLength() > 6 and not t.done:
                self.press = None
                self.start_drag(t, pos)
                return
        self.update_hover(pos, e.globalPosition().toPoint())

    def mouseReleaseEvent(self, e):
        if e.button() != Qt.LeftButton:
            return
        if self.drag is not None:
            self.drag["y"] = e.position().y()
            self.update_drag_target()
            self.finish_drag()
            return
        if self.press is not None:                # a plain click on the row: open / fold it
            t, _ = self.press
            self.press = None
            h = self.hit_at(e.position())
            if h is not None and h.kind == "row" and h.task is t:
                self.toggle_expand(t)

    def leaveEvent(self, e):
        if self.drag is None:
            self.hover = (None, None, None, None)
            self.update()

    def mousePressEvent(self, e):
        self.setFocus()
        h = self.hit_at(e.position())
        if e.button() == Qt.RightButton:
            if h is not None and h.task is not None:
                self.selected_id = h.task.id
                self.update()
                self.show_task_menu(h.task, e.globalPosition().toPoint())
            return
        if e.button() != Qt.LeftButton:
            return
        if h is None:
            self.selected_id = None
            self.commit_sub_edit()
            self.update()
            return
        if h.kind not in ("sub_text",):
            self.commit_sub_edit()
        k = h.kind
        if k == "check":
            self.app.toggle(h.task)
        elif k == "postpone":
            self.app.postpone(h.task)
        elif k == "delete":
            self.app.delete(h.task)
        elif k == "tag":
            self.host.set_tag_filter(h.tag)
        elif k == "snackact":
            cb = self.snack["cb"] if self.snack else None
            self.hide_snack()
            if cb:
                cb()
        elif k == "header":
            key = ("+" + h.key) if h.key.startswith("D:") else h.key    # shared "done" groups start folded
            if key in self.collapsed:
                self.collapsed.discard(key)
            else:
                self.collapsed.add(key)
            self.rebuild()
        elif k == "row":
            self.selected_id = h.task.id
            self.press = (h.task, e.position())    # a click opens it on release; moving the mouse drags it
            self.update()
        elif k == "sub_check":
            self.app.toggle_sub(h.task, h.key)
        elif k == "sub_text":
            self.start_sub_edit(h.task, h.key)
        elif k == "sub_del":
            self.app.delete_sub(h.task, h.key)
        elif k == "sub_add":
            self.start_sub_edit(h.task, "new")

    def mouseDoubleClickEvent(self, e):
        h = self.hit_at(e.position())
        if h is not None and h.kind == "row":
            if self.expanded_id == h.task.id and self.exp_dir > 0:
                self.toggle_expand(h.task)      # the first click opened it: a double click edits instead
            self.host.begin_edit(h.task)

    def wheelEvent(self, e):
        if self.sub_edit is not None and self.sub_edit.isVisible():
            self.commit_sub_edit()
        self.scroll -= e.angleDelta().y() * 48 / 120
        self.clamp()
        self.update()
        self.update_hover(e.position())

    def show_task_menu(self, t, gp):
        app = self.app
        m = style_menu(QMenu(self))
        menu_add(m, T("m.uncomplete") if t.done else T("m.complete"), lambda: app.toggle(t))
        menu_add(m, T("m.edit"), lambda: self.host.begin_edit(t))
        m.addSeparator()
        today = model.floor_day(_dt.datetime.now())
        menu_add(m, T("m.today"), lambda: app.set_date(t, today))
        menu_add(m, T("m.tomorrow"), lambda: app.set_date(t, today + _dt.timedelta(days=1)))
        menu_add(m, T("m.nextweek"), lambda: app.set_date(t, model.week_start(today) + _dt.timedelta(days=7)))

        def pick():
            d = pick_date(self, t.due)
            if d is not None:
                app.set_date(t, d)
        menu_add(m, T("m.pick"), pick)
        if t.due is not None:
            menu_add(m, T("m.nodate"), lambda: app.set_date(t, None))
        pr = sub_menu(m, T("m.priority"))
        for i in (3, 2, 1, 0):
            menu_add(pr, model.priority_name(i), lambda i=i: app.set_priority(t, i), t.priority == i)
        tg = sub_menu(m, T("m.tags"))
        names = app.all_tag_names()
        for name in names:
            menu_add(tg, "#" + name, lambda n=name: app.toggle_task_tag(t, n), t.has_tag(name))
        if names:
            tg.addSeparator()
        menu_add(tg, T("m.newtag"), lambda: app.prompt_new_tag(self, t))
        sh = sub_menu(m, T("m.share"))
        cur_l = app.sync.list_of(t.id)
        for lid, name in app.sync.lists():
            menu_add(sh, name, lambda l=lid: app.share_task(t, l), cur_l == lid)
        if app.sync.lists():
            sh.addSeparator()
        menu_add(sh, T("m.unshare"), lambda: app.share_task(t, None), not cur_l)
        menu_add(sh, T("list.new") + "…", lambda: app.show_sync(self))
        m.addSeparator()
        menu_add(m, T("m.delete"), lambda: app.delete(t))
        m.exec(gp)

    # ---- keyboard
    def move_selection(self, d):
        tasks = [r for r in self.rows if r.kind == 1]
        if not tasks:
            return
        idx = next((i for i, r in enumerate(tasks) if r.task.id == self.selected_id), -1)
        if idx < 0:
            idx = 0 if d > 0 else len(tasks) - 1
        elif idx + d < 0:
            self.host.focus_input()
            return
        else:
            idx = min(len(tasks) - 1, idx + d)
        self.selected_id = tasks[idx].task.id
        self.ensure_visible(tasks[idx])
        self.update()

    def keyPressEvent(self, e):
        sel = self.selected()
        k = e.key()
        ctrl = bool(e.modifiers() & (Qt.ControlModifier | Qt.MetaModifier | Qt.AltModifier))
        if self.drag is not None:
            if k == Qt.Key_Escape:
                self.finish_drag(cancel=True)
            return
        if ctrl and k in (Qt.Key_Up, Qt.Key_Down) and sel is not None and not sel.done:
            self.move_by_key(sel, -1 if k == Qt.Key_Up else 1)
            return
        if k == Qt.Key_Up:
            self.move_selection(-1)
        elif k == Qt.Key_Down:
            self.move_selection(1)
        elif k == Qt.Key_Space:
            if sel:
                self.app.toggle(sel)
        elif k in (Qt.Key_Delete, Qt.Key_Backspace):
            if sel:
                self.app.delete(sel)
        elif k in (Qt.Key_Return, Qt.Key_Enter, Qt.Key_F2):
            if sel:
                self.host.begin_edit(sel)
        elif k == Qt.Key_Right and sel and self.expanded_id != sel.id:
            self.toggle_expand(sel)
        elif k == Qt.Key_Left and sel and self.expanded_id == sel.id:
            self.toggle_expand(sel)
        elif k == Qt.Key_Escape:
            if self.expanded_id is not None and self.exp_dir > 0:
                self.collapse()
                return
            self.selected_id = None
            self.update()
        elif e.text() and e.text().isprintable() and not (e.modifiers() & (Qt.ControlModifier | Qt.MetaModifier)):
            self.host.type_into_input(e.text())
        else:
            super().keyPressEvent(e)


# ==================================================================================== main window
class MainWindow(PanelWindow):
    HEADER_H, TAGS_H, FOOTER_H = 50, 34, 34

    def __init__(self, app):
        super().__init__(Qt.Window, resizable=True)
        self.app = app
        self.setWindowTitle(T("app.name"))
        self.setWindowIcon(app.icon)
        self.setMinimumSize(340 + 2 * SHADOW, 360 + 2 * SHADOW)
        self.input = SmartInput(app.all_tag_names)
        self.input.setParent(self)
        self.input.submitted.connect(self.on_submit)
        self.input.cancelled.connect(self.on_cancel)
        self.input.navigate_down.connect(lambda: self.view.select_first())
        self.input.focus_lost.connect(self.on_input_blur)
        self.input.hide()
        self.input_open = False
        self.view = TaskView(app, self)
        self.view.setParent(self)
        self.tags = TagBar(app, self)
        self.tags.setParent(self)
        self.tags_open = False
        self.lists = ListBar(app, self)
        self.lists.setParent(self)
        self.cur_list = None                    # the 共享 view: one list, or None for all of them
        self.tab = app.cfg.tab
        self.tag_filter = None
        self.hover = None
        self.btn = {}
        self.tab_rects = [QRectF() for _ in range(5)]
        self.apply_tab()
        self.apply_theme()

    @property
    def editing(self):
        return self.input.editing is not None

    # ---- layout & theme
    def show_tags(self):
        return self.tags_open or self.tag_filter is not None

    def show_lists(self):
        return self.tab == model.SHARED and self.tag_filter is None

    def resizeEvent(self, e):
        self.layout_parts()

    def layout_parts(self):
        c = self.inner()
        y = c.y() + self.HEADER_H
        if self.show_tags():
            self.tags.setGeometry(c.x() + 14, y, c.width() - 28, self.tags.height())
            self.tags.show()
            y += self.TAGS_H
        else:
            self.tags.hide()
        if self.show_lists():
            self.lists.setGeometry(c.x() + 14, y, c.width() - 28, self.lists.height())
            self.lists.show()
            y += self.TAGS_H
        else:
            self.lists.hide()
        if self.input_open:                     # the new-task box opens right under the header (the + is up there)
            ih = self.input.height()
            self.input.setGeometry(c.x() + 12, y + 2, c.width() - 24, ih)
            self.input.show()
            y += ih + 4
        else:
            self.input.hide()
        bottom = c.bottom() - self.FOOTER_H
        self.view.setGeometry(c.x() + 6, y, c.width() - 12, max(10, bottom - y))

    def open_input(self):
        if not self.input_open:
            self.input_open = True
            self.layout_parts()
            self.update()
        self.input.box.setFocus()

    def close_input(self):
        if self.input_open:
            self.input_open = False
            self.layout_parts()
            self.update()
            self.view.setFocus()

    def toggle_input(self):
        if self.input_open:
            self.input.reset()
            self.close_input()
        else:
            self.open_input()

    def on_input_blur(self):
        if self.input_open and not self.input.box.hasFocus() and not self.input.box.text().strip() \
                and self.input.editing is None and self.isActiveWindow():
            self.close_input()

    def apply_theme(self):
        self.input.apply_theme()
        self.view.update()
        self.tags.update()
        self.update()

    def refresh_all(self):
        if self.cur_list is not None and self.cur_list not in self.app.sync.st["lists"]:
            self.cur_list = None
        self.view.rebuild()
        self.tags.update()
        self.lists.update()
        self.update()

    def apply_tab(self):
        self.view.tab = self.tab
        self.view.tag_filter = self.tag_filter
        self.tags.selected = self.tag_filter
        self.tags.reveal()
        self.input.default_today = self.tab == model.TODAY and self.tag_filter is None
        if self.tag_filter:
            self.input.hint = T("hint.tag", tag=self.tag_filter)
        elif self.tab == model.SHARED and not self.app.sync.lists():
            self.input.hint = T("hint.4.none")
        else:
            self.input.hint = T("hint.%d" % self.tab)
        self.input.update_preview()
        self.view.reset_scroll()
        self.view.rebuild()
        self.layout_parts()

    def set_tab(self, t):
        self.tab = t
        self.tag_filter = None
        self.app.cfg.tab = t
        self.app.cfg.save()
        self.apply_tab()
        self.update()

    def set_tag_filter(self, tag):
        self.tag_filter = tag
        self.apply_tab()
        self.update()

    def set_list(self, lid):
        self.cur_list = lid
        self.view.reset_scroll()
        self.refresh_all()

    # ---- input
    def focus_input(self):
        self.open_input()

    def type_into_input(self, s):
        self.open_input()
        self.input.box.setText(self.input.box.text() + s)

    def begin_edit(self, t):
        self.open_input()
        self.input.begin_edit(t)

    def on_submit(self, text):
        app = self.app
        if self.input.editing is not None:
            eid = self.input.editing.id
            app.apply_edit(eid, text)
            self.input.reset()
            self.close_input()
            self.view.select_task(eid)
            return
        if self.tag_filter and ("#" + self.tag_filter).lower() not in text.lower():
            text += " #" + self.tag_filter
        lid = None
        if self.tab == model.SHARED and self.tag_filter is None:
            lists = app.sync.lists()
            if not lists:
                app.show_sync(self)
                return
            lid = self.cur_list if self.cur_list in dict(lists) else lists[0][0]
        t = app.add_from_text(text, self.tab == model.TODAY and self.tag_filter is None, lid)
        self.input.reset()
        if t is None:
            return
        if self.view.contains(t.id):
            self.view.select_task(t.id)
            return
        tid = t.id
        when = model.format_due(t.due, t.has_time, _dt.datetime.now(), True) if t.due is not None else T("nodate")
        self.view.show_snack(T("snack.added", when=when), T("snack.show"), lambda: self.reveal_task(tid))

    def reveal_task(self, tid):
        t = next((x for x in self.app.tasks if x.id == tid), None)
        if t is None:
            return
        if not self.view.contains(tid):
            today = _dt.date.today()
            target = (model.SHARED if self.app.sync.list_of(tid) in self.app.sync.st["lists"]
                      else model.DONE if t.done else model.ALL if t.due is None
                      else model.TODAY if t.due.date() <= today else model.UPCOMING)
            if target == model.SHARED:
                self.cur_list = None
            self.set_tab(target)
        self.view.select_task(tid)

    def on_cancel(self):
        self.input.reset()
        self.close_input()

    def keyPressEvent(self, e):
        mods = e.modifiers()
        ctrl = bool(mods & (Qt.ControlModifier | Qt.MetaModifier))
        k = e.key()
        if ctrl and k == Qt.Key_Z and not (self.input.box.hasFocus() and self.input.box.text()):
            self.app.undo()
        elif ctrl and k in (Qt.Key_N, Qt.Key_L):
            self.focus_input()
        elif ctrl and k == Qt.Key_M:
            self.minimize_window()
        elif ctrl and Qt.Key_1 <= k <= Qt.Key_5:
            self.set_tab(k - Qt.Key_1)
        else:
            super().keyPressEvent(e)

    def minimize_window(self):
        if self.app.cfg.mode == 2 or IS_MAC:
            self.hide()
        else:
            self.showMinimized()

    # ---- painting
    def paintEvent(self, e):
        """One compact header line: date · the four views · tags / pin / menu / close; a thin progress footer."""
        th = cur()
        p = QPainter(self)
        self.paint_panel(p)
        c = self.inner()
        ox, oy, W, H = c.x(), c.y(), c.width(), c.height()
        pad = 14
        bs = 28
        by = oy + (self.HEADER_H - bs) / 2
        close = QRectF(ox + W - 10 - bs, by, bs, bs)
        more = QRectF(close.x() - bs, by, bs, bs)
        pin = QRectF(more.x() - bs, by, bs, bs)
        tags = QRectF(pin.x() - bs - 2, by, bs, bs)
        add = QRectF(tags.x() - bs - 6, by, bs, bs)
        self.btn = {"add": add, "tags": tags, "pin": pin, "more": more, "close": close}
        # the + : a filled accent button, the one thing in the header that stands out
        ac = th.accent.lighter(115) if self.hover == "add" else th.accent
        if self.input_open:
            ac = alpha(th.accent, 150)
        p.save()
        p.setPen(Qt.NoPen)
        p.setBrush(alpha(th.accent, 45))
        p.drawRoundedRect(add.adjusted(-1, 0, 1, 2), 9, 9)
        p.setBrush(ac)
        p.drawRoundedRect(add.adjusted(1, 1, -1, -1), 8, 8)
        p.setPen(QPen(QColor("white"), 2.2, Qt.SolidLine, Qt.RoundCap))
        cx, cy = add.center().x(), add.center().y()
        k = 0 if not self.input_open else 1
        if k:
            p.drawLine(QPointF(cx - 5, cy), QPointF(cx + 5, cy))           # open: shows "−" to fold it away
        else:
            p.drawLine(QPointF(cx - 6, cy), QPointF(cx + 6, cy))
            p.drawLine(QPointF(cx, cy - 6), QPointF(cx, cy + 6))
        p.restore()
        on_top = self.app.cfg.mode == 1
        tag_on = self.show_tags()
        for key, rect, icon, col in (("tags", tags, "filter", th.accent if tag_on else th.sub),
                                     ("pin", pin, "pinned" if on_top else "pin", th.accent if on_top else th.sub),
                                     ("more", more, "more", th.sub), ("close", close, "close", th.sub)):
            if key == "tags" and tag_on:
                fill_round(p, rect.adjusted(2, 2, -2, -2), 7, alpha(th.accent, 40 if th.dark else 24))
            if self.hover == key:
                fill_round(p, rect.adjusted(1, 1, -1, -1), 7, alpha(th.danger, 45) if key == "close" else th.hover)
            draw_icon(p, icon, rect, th.danger if (self.hover == key == "close") else col, 0.95)
        # the four views, as a compact segmented row
        names = [T("tab.today"), T("tab.upcoming"), T("tab.all"), T("tab.done"), T("tab.shared")]
        shared = self.app.sync.shared_map()
        room = add.x() - 8 - (ox + pad)
        # a narrow window: first drop the counts, then use a smaller font
        # (last resort: the 共享 view as a small people icon)
        full_names = names
        for pt, counts, icon, short in ((9.5, True, False, False), (9.5, False, False, False),
                                        (8.5, False, False, False), (8.5, False, True, False),
                                        (8.5, False, True, True), (7.5, False, True, True)):
            names = [T("tab.upcoming.s") if (short and i == 1) else n for i, n in enumerate(full_names)]
            f_on, f_off, fc = F(pt, True), F(pt), F(pt - 1.5)
            specs = []
            for i in range(5):
                cnt, over = (0, 0) if i == 3 else model.count_for(self.app.tasks, i, shared=shared)
                act = i == self.tab and self.tag_filter is None
                f = f_on if act else f_off
                cs = str(cnt) if (cnt > 0 and counts) else ""
                if i == 4 and icon:
                    w = 24
                else:
                    w = text_w(names[i], f) + (text_w(cs, fc) + 4 if cs else 0) + (16 if not short else 11)
                specs.append((i, act, f, cs, over, w))
            tabs_w = sum(sp[-1] for sp in specs) + 2 * 3
            if tabs_w <= room:
                break
        tx = ox + pad
        th_ = 30
        ty = oy + (self.HEADER_H - th_) / 2
        seg = QRectF(tx - 3, ty - 2, tabs_w, th_ + 4)
        fill_round(p, seg, 10, th.hover if not th.dark else th.surface)
        x = tx
        for i, act, f, cs, over, w in specs:
            r = QRectF(x, ty, w, th_)
            self.tab_rects[i] = r
            if act:
                p.save()
                p.setPen(QPen(alpha(th.border, 200), 1))
                p.setBrush(th.surface if not th.dark else th.selected)
                p.drawRoundedRect(r.adjusted(0.5, 0.5, -0.5, -0.5), 8, 8)
                p.restore()
            elif self.hover == "tab%d" % i:
                fill_round(p, r, 8, alpha(th.surface, 160))
            nw = text_w(names[i], f)
            if i == 4 and icon:
                draw_icon(p, "people", r, th.text if act else th.sub, 0.9)
                x += w + 2
                continue
            draw_text(p, names[i], f, QRectF(r.x() + (8 if w - nw > 13 else 6), ty, nw + 2, th_),
                      th.text if act else th.sub, elide=False)
            if cs:
                draw_text(p, cs, fc, QRectF(r.x() + 8 + nw + 4, ty, w - nw - 12, th_),
                          th.danger if (i == 0 and over > 0) else (th.accent if act else th.faint), elide=False)
            x += w + 2
        # footer: a thin progress line and one line of text
        fy = oy + H - self.FOOTER_H
        done, total = self.app.today_progress()
        bar = QRectF(ox + pad, fy + 6, W - 2 * pad, 3)
        fill_round(p, bar, 1.5, th.border)
        if total > 0 and done > 0:
            fill_round(p, QRectF(bar.x(), bar.y(), max(bar.height(), bar.width() * done / total), bar.height()), 1.5,
                       th.success if done == total else th.accent)
        ptxt = T("foot.none") if total == 0 else (T("foot.all") if done == total else T("foot.progress", done=done, total=total))
        tr = QRectF(ox + pad, fy + 12, W - 2 * pad, 18)
        ds = long_date(_dt.date.today()) + "  ·  "
        dw = text_w(ds, F(8.5, True))
        draw_text(p, ds, F(8.5, True), QRectF(tr.x(), tr.y(), dw + 2, tr.height()), th.text, elide=False)
        draw_text(p, ptxt, F(8.5), tr.adjusted(dw, 0, 0, 0), th.sub)
        if self.app.hotkey_hint:
            draw_text(p, self.app.hotkey_hint, F(8.5), tr, th.faint, Qt.AlignRight | Qt.AlignVCenter)
        p.end()

    # ---- mouse
    def button_at(self, pos):
        for k, r in self.btn.items():
            if r.contains(pos):
                return k
        for i, r in enumerate(self.tab_rects):
            if r.contains(pos):
                return "tab%d" % i
        return None

    def mouseMoveEvent(self, e):
        pos = e.position()
        if self.update_cursor(pos):
            self._edge = True
            return
        if self._edge:
            self._edge = None
            self.setCursor(Qt.PointingHandCursor if self.hover else Qt.ArrowCursor)
        h = self.button_at(pos)
        if h != self.hover:
            self.hover = h
            self.setCursor(Qt.PointingHandCursor if h else Qt.ArrowCursor)
            tip = {"pin": T("tip.pin.on") if self.app.cfg.mode == 1 else T("tip.pin.off"), "more": T("tip.more"),
                   "tags": T("tip.tags"), "close": T("tip.close"), "add": T("tip.add"),
                   "tab4": T("tab.shared")}.get(h)
            if tip:
                QToolTip.showText(e.globalPosition().toPoint(), tip, self)
            else:
                QToolTip.hideText()
            self.update()

    def leaveEvent(self, e):
        if self.hover is not None:
            self.hover = None
            self.update()

    def mousePressEvent(self, e):
        if e.button() != Qt.LeftButton:
            return
        pos = e.position()
        if self.try_resize(pos):
            return
        b = self.button_at(pos)
        if b is None:
            if pos.y() < self.inner().y() + self.HEADER_H:
                self.start_move()
            return
        if b == "add":
            self.toggle_input()
            self.update()
        elif b == "tags":
            if self.tag_filter is not None:
                self.set_tag_filter(None)
                self.tags_open = False
            else:
                self.tags_open = not self.tags_open
            self.layout_parts()
            self.update()
        elif b == "pin":
            self.app.set_mode(0 if self.app.cfg.mode == 1 else 1)
        elif b == "more":
            r = self.btn["more"]
            self.app.build_more_menu(self).exec(self.mapToGlobal(QPoint(int(r.left()), int(r.bottom()) + 2)))
        elif b == "close":
            self.hide()
        else:
            self.set_tab(int(b[3]))

    def moveEvent(self, e):
        self.app.save_bounds_later()

    def closeEvent(self, e):
        if not self.app.exiting:
            e.ignore()
            self.hide()
            return
        self.app.flush_save()
        super().closeEvent(e)


# ==================================================================================== quick add
class QuickAddWindow(PanelWindow):
    def __init__(self, app):
        super().__init__(Qt.Tool | Qt.WindowStaysOnTopHint)
        self.app = app
        self.closing = False
        self.input = SmartInput(app.all_tag_names)
        self.input.setParent(self)
        self.input.default_today = True
        self.input.hint = T("hint.quick")
        self.input.submitted.connect(self.on_submit)
        self.input.cancelled.connect(self.close_soon)
        self.resize(580 + 2 * SHADOW, 46 + self.input.height() + 8 + 2 * SHADOW)
        scr = QGuiApplication.screenAt(QCursor.pos()) or QGuiApplication.primaryScreen()
        wa = scr.availableGeometry()
        self.move(wa.left() + (wa.width() - self.width()) // 2, wa.top() + wa.height() // 4)

    def resizeEvent(self, e):
        c = self.inner()
        self.input.setGeometry(c.x() + 16, c.y() + 40, c.width() - 32, self.input.height())

    def showEvent(self, e):
        super().showEvent(e)
        QTimer.singleShot(0, self.grab_focus)

    def grab_focus(self):
        self.raise_()
        self.activateWindow()
        self.input.box.setFocus()

    def on_submit(self, text):
        self.closing = True
        QTimer.singleShot(0, lambda: (self.close(), self.app.quick_added(text)))

    def close_soon(self):
        self.closing = True
        QTimer.singleShot(0, self.close)

    def changeEvent(self, e):
        if e.type() == QEvent.ActivationChange and not self.isActiveWindow() and not self.closing and self.isVisible():
            self.closing = True
            QTimer.singleShot(0, self.close)
        super().changeEvent(e)

    def mousePressEvent(self, e):
        if e.button() == Qt.LeftButton and e.position().y() < self.inner().y() + 36:
            self.start_move()

    def paintEvent(self, e):
        th = cur()
        p = QPainter(self)
        self.paint_panel(p)
        c = self.inner()
        r = QRectF(c.x() + 18, c.y() + 10, c.width() - 36, 24)
        draw_text(p, T("quick.title"), F(9, True), r, th.sub)
        draw_text(p, T("quick.keys"), F(8.5), r, th.faint, Qt.AlignRight | Qt.AlignVCenter)
        p.end()


# ==================================================================================== toast
class Toast(PanelWindow):
    """Small non-activating notification card (stacks bottom-right), with optional action buttons."""
    WIDTH = 340

    def __init__(self, app, kicker, title, body, accent, auto_ms=0, width=None):
        super().__init__(Qt.Tool | Qt.WindowStaysOnTopHint | Qt.WindowDoesNotAcceptFocus)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.setAttribute(Qt.WA_DeleteOnClose)
        self.app = app
        self.kicker, self.title, self.body, self.accent = kicker, title, body or "", QColor(accent)
        self.auto_ms = auto_ms
        self.buttons = []
        self.clicked = None
        self.close_r = QRectF()
        self.hover_idx = -2
        self.title_h = self.body_h = 0
        self.card_w = width or self.WIDTH
        self.setMouseTracking(True)
        self.setWindowOpacity(0.0)
        self.fade = QTimer(self)
        self.fade.setInterval(15)
        self.fade.timeout.connect(self.on_fade)
        self.life = QTimer(self)
        self.life.setSingleShot(True)
        self.life.timeout.connect(self.close)

    def add_button(self, text, primary, fn):
        self.buttons.append({"text": text, "primary": primary, "fn": fn, "r": QRectF()})

    def measure(self):
        w = self.card_w - 56
        ft = QFontMetrics(F(10.5, True))
        line = ft.height()
        self.title_h = min(line * 2, ft.boundingRect(QRect(0, 0, w, 1000), int(Qt.TextWordWrap), self.title).height())
        if self.body:
            fb = QFontMetrics(F(9))
            self.body_h = min(240, fb.boundingRect(QRect(0, 0, w, 2000), int(Qt.TextWordWrap), self.body).height())
        h = 34 + self.title_h + ((4 + self.body_h) if self.body_h else 0) + (42 if self.buttons else 0) + 16
        self.resize(self.card_w + 2 * SHADOW, h + 2 * SHADOW)

    def showEvent(self, e):
        super().showEvent(e)
        self.fade.start()
        if self.auto_ms > 0:
            self.life.start(self.auto_ms)

    def on_fade(self):
        o = min(1.0, self.windowOpacity() + 0.12)
        self.setWindowOpacity(o)
        if o >= 1.0:
            self.fade.stop()

    def closeEvent(self, e):
        self.fade.stop()
        self.life.stop()
        self.app.toast_closed(self)
        super().closeEvent(e)

    def paintEvent(self, e):
        th = cur()
        p = QPainter(self)
        self.paint_panel(p, th.raised)
        c = self.inner()
        ox, oy, W, H = c.x(), c.y(), c.width(), c.height()
        x, w = ox + 24, W - 56
        fill_round(p, QRectF(ox + 11, oy + 14, 3, H - 28), 1.5, self.accent)
        draw_text(p, self.kicker, F(7.5, True), QRectF(x, oy + 10, w, 18), self.accent)
        self.close_r = QRectF(ox + W - 34, oy + 8, 24, 24)
        if self.hover_idx == -1:
            fill_round(p, self.close_r, 6, th.hover)
        draw_icon(p, "cancel", self.close_r, th.sub, 0.8)
        y = oy + 32
        p.setFont(F(10.5, True))
        p.setPen(th.text)
        p.drawText(QRectF(x, y, w, self.title_h), int(Qt.TextWordWrap | Qt.AlignLeft | Qt.AlignTop), self.title)
        y += self.title_h
        if self.body_h:
            y += 4
            p.setFont(F(9))
            p.setPen(th.sub)
            p.drawText(QRectF(x, y, w, self.body_h), int(Qt.TextWordWrap | Qt.AlignLeft | Qt.AlignTop), self.body)
            y += self.body_h
        if self.buttons:
            y += 12
            bx = x
            for i, b in enumerate(self.buttons):
                f = F(9, b["primary"])
                b["r"] = QRectF(bx, y, text_w(b["text"], f) + 24, 30)
                if b["primary"]:
                    bg = self.accent.lighter(115) if self.hover_idx == i else self.accent
                else:
                    bg = th.selected if self.hover_idx == i else th.hover
                fill_round(p, b["r"], 7, bg)
                draw_text(p, b["text"], f, b["r"], QColor("white") if b["primary"] else th.text, Qt.AlignCenter,
                          elide=False)
                bx = b["r"].right() + 8
        p.end()

    def hit_idx(self, pos):
        if self.close_r.contains(pos):
            return -1
        for i, b in enumerate(self.buttons):
            if b["r"].contains(pos):
                return i
        return -2

    def mouseMoveEvent(self, e):
        if self.auto_ms > 0:
            self.life.stop()
        h = self.hit_idx(e.position())
        if h != self.hover_idx:
            self.hover_idx = h
            self.setCursor(Qt.PointingHandCursor)
            self.update()

    def leaveEvent(self, e):
        if self.auto_ms > 0 and self.isVisible():
            self.life.start(self.auto_ms)
        self.hover_idx = -2
        self.update()

    def mouseReleaseEvent(self, e):
        if e.button() != Qt.LeftButton:
            return
        h = self.hit_idx(e.position())
        after = self.buttons[h]["fn"] if h >= 0 else (self.clicked if h == -2 else None)
        QTimer.singleShot(0, lambda: (self.close(), after() if after else None))
