# -*- coding: utf-8 -*-
"""Light / dark themes (same colours as the C# DeskTodo), tag palette and small vector icons."""

import sys

from PySide6.QtCore import QPointF, QRectF, Qt
from PySide6.QtGui import QColor, QGuiApplication, QPainter, QPainterPath, QPen, QPixmap, QIcon


def rgb(r, g, b, a=255):
    return QColor(r, g, b, a)


def alpha(c, a):
    c = QColor(c)
    c.setAlpha(max(0, min(255, int(a))))
    return c


TAG_DARK = [rgb(124, 140, 255), rgb(72, 199, 142), rgb(245, 166, 35), rgb(255, 121, 198), rgb(90, 200, 250),
            rgb(186, 140, 255), rgb(255, 112, 112), rgb(45, 212, 191)]
TAG_LIGHT = [rgb(79, 91, 213), rgb(28, 150, 98), rgb(190, 115, 0), rgb(205, 45, 125), rgb(0, 130, 180),
             rgb(125, 75, 215), rgb(210, 55, 60), rgb(0, 140, 120)]


class Theme:
    tag_color_index = {}            # tag name (lower case) -> palette index chosen by the user

    def __init__(self, dark):
        self.dark = dark
        if dark:
            self.bg, self.surface, self.raised = rgb(28, 29, 34), rgb(38, 39, 46), rgb(42, 43, 51)
            self.hover, self.selected, self.border = rgb(39, 40, 48), rgb(45, 47, 63), rgb(54, 55, 64)
            self.text, self.sub, self.faint = rgb(236, 236, 241), rgb(160, 161, 172), rgb(106, 108, 120)
            self.accent, self.danger, self.warn = rgb(124, 140, 255), rgb(255, 107, 107), rgb(245, 166, 35)
            self.info, self.success = rgb(90, 169, 255), rgb(72, 199, 142)
        else:
            self.bg, self.surface, self.raised = rgb(248, 248, 250), rgb(255, 255, 255), rgb(255, 255, 255)
            self.hover, self.selected, self.border = rgb(238, 239, 243), rgb(229, 232, 252), rgb(224, 225, 230)
            self.text, self.sub, self.faint = rgb(28, 29, 34), rgb(104, 107, 118), rgb(160, 163, 173)
            self.accent, self.danger, self.warn = rgb(79, 91, 213), rgb(229, 72, 77), rgb(214, 130, 0)
            self.info, self.success = rgb(47, 128, 237), rgb(28, 150, 98)

    @property
    def palette(self):
        return TAG_DARK if self.dark else TAG_LIGHT

    def priority(self, p):
        return self.danger if p >= 3 else self.warn if p == 2 else self.info if p == 1 else self.faint

    def tag_color(self, tag):
        idx = Theme.tag_color_index.get(tag.lower(), -1)
        if 0 <= idx < len(self.palette):
            return self.palette[idx]
        return self.palette[auto_color_index(tag)]

    def menu_qss(self):
        return ("QMenu { background: %s; border: 1px solid %s; border-radius: 10px; padding: 5px; color: %s; }"
                "QMenu::item { padding: 6px 22px 6px 24px; border-radius: 6px; }"
                "QMenu::item:selected { background: %s; }"
                "QMenu::item:disabled { color: %s; }"
                "QMenu::separator { height: 1px; background: %s; margin: 4px 8px; }"
                "QMenu::indicator { width: 12px; height: 12px; left: 6px; }"
                % (self.raised.name(), self.border.name(), self.text.name(),
                   (rgb(56, 58, 72) if self.dark else self.selected).name(), self.faint.name(), self.border.name()))

    def tooltip_qss(self):
        return ("QToolTip { background: %s; color: %s; border: 1px solid %s; padding: 4px 6px; }"
                % (self.raised.name(), self.text.name(), self.border.name()))


CURRENT = {"theme": Theme(False)}


def cur():
    return CURRENT["theme"]


def auto_color_index(tag):
    h = 0
    for ch in tag.lower():
        h = (h * 31 + ord(ch)) & 0xFFFFFFFF
    return (h & 0x7FFFFFFF) % 6


def system_prefers_dark():
    try:
        hints = QGuiApplication.styleHints()
        cs = hints.colorScheme()
        if cs == Qt.ColorScheme.Dark:
            return True
        if cs == Qt.ColorScheme.Light:
            return False
    except Exception:
        pass
    if sys.platform.startswith("win"):
        try:
            import winreg
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER,
                                r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize") as k:
                return winreg.QueryValueEx(k, "AppsUseLightTheme")[0] == 0
        except OSError:
            pass
    return False


# ---------------------------------------------------------------------------------- icons
def _pen(c, w):
    return QPen(QColor(c), w, Qt.SolidLine, Qt.RoundCap, Qt.RoundJoin)


def draw_icon(p, name, r, color, size=1.0):
    """Small line icons drawn with QPainter (no icon fonts needed). r: QRectF the icon is centred in."""
    p.save()
    p.setRenderHint(QPainter.Antialiasing)
    cx, cy = r.center().x(), r.center().y()
    u = 5.0 * size
    w = 1.5 * max(0.8, size)
    p.setPen(_pen(color, w))
    p.setBrush(Qt.NoBrush)
    if name == "add":
        p.drawLine(QPointF(cx - u, cy), QPointF(cx + u, cy))
        p.drawLine(QPointF(cx, cy - u), QPointF(cx, cy + u))
    elif name == "more":
        p.setPen(Qt.NoPen)
        p.setBrush(QColor(color))
        for dx in (-u * 0.9, 0, u * 0.9):
            p.drawEllipse(QPointF(cx + dx, cy), 1.3 * size, 1.3 * size)
    elif name in ("pin", "pinned"):
        path = QPainterPath()
        path.moveTo(cx - u * 0.55, cy - u)
        path.lineTo(cx + u * 0.55, cy - u)
        path.lineTo(cx + u * 0.4, cy - u * 0.15)
        path.lineTo(cx + u * 0.85, cy + u * 0.3)
        path.lineTo(cx - u * 0.85, cy + u * 0.3)
        path.lineTo(cx - u * 0.4, cy - u * 0.15)
        path.closeSubpath()
        if name == "pinned":
            p.setBrush(QColor(color))
        p.drawPath(path)
        p.drawLine(QPointF(cx, cy + u * 0.3), QPointF(cx, cy + u * 1.1))
    elif name in ("close", "cancel"):
        k = u * (0.85 if name == "close" else 0.7)
        p.drawLine(QPointF(cx - k, cy - k), QPointF(cx + k, cy + k))
        p.drawLine(QPointF(cx - k, cy + k), QPointF(cx + k, cy - k))
    elif name == "minimize":
        p.drawLine(QPointF(cx - u * 0.85, cy), QPointF(cx + u * 0.85, cy))
    elif name == "calendar":
        k = u * 0.75
        p.setPen(_pen(color, w * 0.85))
        p.drawRoundedRect(QRectF(cx - k, cy - k * 0.8, 2 * k, 1.8 * k), 1.2, 1.2)
        p.drawLine(QPointF(cx - k, cy - k * 0.25), QPointF(cx + k, cy - k * 0.25))
        p.drawLine(QPointF(cx - k * 0.45, cy - k * 1.1), QPointF(cx - k * 0.45, cy - k * 0.6))
        p.drawLine(QPointF(cx + k * 0.45, cy - k * 1.1), QPointF(cx + k * 0.45, cy - k * 0.6))
    elif name == "repeat":
        k = u * 0.75
        p.setPen(_pen(color, w * 0.85))
        p.drawArc(QRectF(cx - k, cy - k, 2 * k, 2 * k), 30 * 16, 280 * 16)
        p.drawLine(QPointF(cx + k * 0.95, cy - k * 0.55), QPointF(cx + k * 0.95, cy - k * 1.1))
        p.drawLine(QPointF(cx + k * 0.95, cy - k * 0.55), QPointF(cx + k * 0.4, cy - k * 0.55))
    elif name == "forward":
        for dx in (-u * 0.45, u * 0.35):
            p.drawLine(QPointF(cx + dx - u * 0.35, cy - u * 0.6), QPointF(cx + dx + u * 0.25, cy))
            p.drawLine(QPointF(cx + dx + u * 0.25, cy), QPointF(cx + dx - u * 0.35, cy + u * 0.6))
    elif name == "edit":
        p.drawLine(QPointF(cx - u * 0.7, cy + u * 0.7), QPointF(cx + u * 0.6, cy - u * 0.6))
        p.drawLine(QPointF(cx - u * 0.7, cy + u * 0.7), QPointF(cx - u * 0.85, cy + u * 0.95))
        p.drawLine(QPointF(cx + u * 0.35, cy - u * 0.85), QPointF(cx + u * 0.85, cy - u * 0.35))
    elif name == "down":
        p.drawLine(QPointF(cx - u * 0.55, cy - u * 0.25), QPointF(cx, cy + u * 0.3))
        p.drawLine(QPointF(cx, cy + u * 0.3), QPointF(cx + u * 0.55, cy - u * 0.25))
    elif name == "right":
        p.drawLine(QPointF(cx - u * 0.25, cy - u * 0.55), QPointF(cx + u * 0.3, cy))
        p.drawLine(QPointF(cx + u * 0.3, cy), QPointF(cx - u * 0.25, cy + u * 0.55))
    elif name == "bell":
        k = u * 0.75
        p.setPen(_pen(color, w * 0.85))
        path = QPainterPath(QPointF(cx - k, cy + k * 0.55))
        path.lineTo(cx - k * 0.75, cy + k * 0.3)
        path.lineTo(cx - k * 0.7, cy - k * 0.35)
        path.quadTo(cx - k * 0.6, cy - k * 1.05, cx, cy - k * 1.05)
        path.quadTo(cx + k * 0.6, cy - k * 1.05, cx + k * 0.7, cy - k * 0.35)
        path.lineTo(cx + k * 0.75, cy + k * 0.3)
        path.lineTo(cx + k, cy + k * 0.55)
        path.closeSubpath()
        p.drawPath(path)
        p.drawLine(QPointF(cx - k * 0.3, cy + k * 0.95), QPointF(cx + k * 0.3, cy + k * 0.95))
    elif name == "filter":
        k = u * 0.9
        path = QPainterPath(QPointF(cx - k, cy - k * 0.75))
        path.lineTo(cx + k, cy - k * 0.75)
        path.lineTo(cx + k * 0.22, cy + k * 0.1)
        path.lineTo(cx + k * 0.22, cy + k * 0.85)
        path.lineTo(cx - k * 0.22, cy + k * 0.6)
        path.lineTo(cx - k * 0.22, cy + k * 0.1)
        path.closeSubpath()
        p.drawPath(path)
    elif name in ("person", "people"):
        k = u * 0.8
        p.setPen(_pen(color, w * 0.85))
        dx = -k * 0.35 if name == "people" else 0
        p.drawEllipse(QPointF(cx + dx, cy - k * 0.45), k * 0.42, k * 0.42)
        p.drawArc(QRectF(cx + dx - k * 0.8, cy + k * 0.2, k * 1.6, k * 1.4), 20 * 16, 140 * 16)
        if name == "people":
            p.drawArc(QRectF(cx + k * 0.15, cy - k * 0.85, k * 0.75, k * 0.75), -60 * 16, 230 * 16)
            p.drawArc(QRectF(cx + k * 0.2, cy + k * 0.15, k * 1.2, k * 1.3), 15 * 16, 90 * 16)
    elif name == "tick":
        p.setPen(_pen(color, w * 0.95))
        path = QPainterPath(QPointF(cx - u * 0.7, cy))
        path.lineTo(cx - u * 0.2, cy + u * 0.5)
        path.lineTo(cx + u * 0.75, cy - u * 0.55)
        p.drawPath(path)
    elif name == "flag":
        p.setPen(_pen(color, w * 0.85))
        p.drawLine(QPointF(cx - u * 0.6, cy + u), QPointF(cx - u * 0.6, cy - u * 0.9))
        path = QPainterPath(QPointF(cx - u * 0.6, cy - u * 0.9))
        path.lineTo(cx + u * 0.75, cy - u * 0.55)
        path.lineTo(cx - u * 0.6, cy - u * 0.05)
        p.drawPath(path)
    p.restore()


def app_icon(size=64):
    """Rounded indigo square with a white tick (the DeskTodo icon)."""
    pm = QPixmap(size, size)
    pm.fill(Qt.transparent)
    p = QPainter(pm)
    p.setRenderHint(QPainter.Antialiasing)
    s = size / 32.0
    p.setPen(Qt.NoPen)
    p.setBrush(rgb(79, 91, 213))
    p.drawRoundedRect(QRectF(1 * s, 1 * s, 30 * s, 30 * s), 8 * s, 8 * s)
    p.setPen(_pen("#ffffff", 3.2 * s))
    path = QPainterPath(QPointF(9 * s, 16.5 * s))
    path.lineTo(14 * s, 21.5 * s)
    path.lineTo(23 * s, 11 * s)
    p.drawPath(path)
    p.end()
    return QIcon(pm)
