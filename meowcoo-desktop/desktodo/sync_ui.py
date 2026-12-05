# -*- coding: utf-8 -*-
"""The 同步与共享 window: my name, syncing my own computers, and the shared lists (new / join / code / leave)."""

import re

from PySide6.QtCore import Qt, QTimer
from PySide6.QtGui import QGuiApplication
from PySide6.QtWidgets import (QDialog, QFrame, QHBoxLayout, QLabel, QLineEdit, QMessageBox, QPushButton,
                               QScrollArea, QVBoxLayout, QWidget)

from .i18n import T
from .sync import SYNC_OK, good_code
from .theme import cur


def qss():
    th = cur()
    return """
    QDialog { background: %(bg)s; }
    QLabel { color: %(text)s; }
    QLabel#h { font-weight: 600; font-size: 11pt; margin-top: 6px; }
    QLabel#sub { color: %(sub)s; }
    QLabel#code { font-family: Menlo, Consolas, monospace; font-size: 12pt; font-weight: 600; color: %(accent)s;
                  background: %(surface)s; border: 1px solid %(border)s; border-radius: 8px; padding: 4px 10px; }
    QLabel#ok { color: %(success)s; }
    QLabel#warn { color: %(warn)s; }
    QFrame#card { background: %(surface)s; border: 1px solid %(border)s; border-radius: 10px; }
    QLineEdit { background: %(surface)s; color: %(text)s; border: 1px solid %(border)s; border-radius: 7px;
                padding: 5px 8px; selection-background-color: %(accent)s; }
    QLineEdit:focus { border-color: %(accent)s; }
    QPushButton { background: %(hover)s; color: %(text)s; border: 1px solid %(border)s; border-radius: 7px;
                  padding: 5px 12px; }
    QPushButton:hover { border-color: %(accent)s; }
    QPushButton#primary { background: %(accent)s; color: white; border: none; }
    QPushButton#danger { color: %(danger)s; }
    QScrollArea { border: none; background: transparent; }
    """ % {k: getattr(th, k).name() for k in ("bg", "text", "sub", "accent", "surface", "border", "success",
                                              "warn", "hover", "danger")}


def code_ok(text):
    return good_code(text) and re.fullmatch(r"[A-Za-z0-9\- ]+", text.strip()) is not None


class SyncDialog(QDialog):
    def __init__(self, app, parent=None):
        super().__init__(parent, Qt.Dialog | Qt.WindowStaysOnTopHint)
        self.app, self.sy = app, app.sync
        self.setWindowTitle(T("sync.title"))
        self.setAttribute(Qt.WA_DeleteOnClose)
        self.setStyleSheet(qss())
        self.resize(460, 600)
        outer = QVBoxLayout(self)
        outer.setContentsMargins(0, 0, 0, 0)
        sc = QScrollArea()
        sc.setWidgetResizable(True)
        outer.addWidget(sc)
        self.body = QWidget()
        sc.setWidget(self.body)
        self.lay = QVBoxLayout(self.body)
        self.lay.setContentsMargins(18, 14, 18, 16)
        self.lay.setSpacing(8)
        self.dynamic = []
        self.build()
        self.sy.listeners.append(self.on_status)
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.on_status)
        self.timer.start(3000)

    # ---- building ---------------------------------------------------------------------------------------
    def label(self, text, name=None, wrap=True):
        lb = QLabel(text)
        if name:
            lb.setObjectName(name)
        lb.setWordWrap(wrap)
        lb.setTextInteractionFlags(Qt.TextSelectableByMouse)
        return lb

    def button(self, text, fn, name=None):
        b = QPushButton(text)
        if name:
            b.setObjectName(name)
        b.setCursor(Qt.PointingHandCursor)
        b.clicked.connect(lambda _=False: fn())
        return b

    def copy_button(self, code):
        b = QPushButton(T("sync.copy"))
        b.setCursor(Qt.PointingHandCursor)

        def go():
            QGuiApplication.clipboard().setText(code)
            b.setText(T("sync.copied"))
            QTimer.singleShot(1500, lambda: b.setText(T("sync.copy")) if b is not None else None)
        b.clicked.connect(lambda _=False: go())
        return b

    def clear(self):
        while self.lay.count():
            it = self.lay.takeAt(0)
            w = it.widget()
            if w is not None:
                w.deleteLater()
            elif it.layout() is not None:
                self._drop(it.layout())

    def _drop(self, lay):
        while lay.count():
            it = lay.takeAt(0)
            if it.widget() is not None:
                it.widget().deleteLater()
            elif it.layout() is not None:
                self._drop(it.layout())

    def row(self, *widgets, stretch_first=False):
        h = QHBoxLayout()
        h.setSpacing(6)
        for i, w in enumerate(widgets):
            if w is None:
                h.addStretch(1)
            else:
                h.addWidget(w, 1 if (stretch_first and i == 0) else 0)
        return h

    def build(self):
        self.clear()
        self.status_labels = {}
        L = self.lay
        if not SYNC_OK:
            L.addWidget(self.label(T("sync.unavailable"), "warn"))
            L.addStretch(1)
            return
        # my name
        L.addWidget(self.label(T("sync.nick"), "h"))
        self.nick = QLineEdit(self.sy.st.get("nick") or "")
        self.nick.setPlaceholderText(self.sy.nick())
        self.nick.setMaxLength(12)
        self.nick.editingFinished.connect(lambda: self.sy.set_nick(self.nick.text()))
        L.addLayout(self.row(self.nick, self.label(T("sync.nick.hint"), "sub", wrap=False), stretch_first=True))

        # my computers
        L.addWidget(self.label(T("sync.dev"), "h"))
        me = self.sy.st.get("me")
        if me:
            L.addWidget(self.label(T("sync.dev.on"), "sub"))
            code = QLabel(me["code"])
            code.setObjectName("code")
            code.setTextInteractionFlags(Qt.TextSelectableByMouse)
            st = self.label("", "sub", wrap=False)
            self.status_labels["me"] = st
            L.addLayout(self.row(code, self.copy_button(me["code"]), None,
                                 self.button(T("sync.dev.stop"), self.dev_off, "danger")))
            L.addWidget(st)
        else:
            L.addWidget(self.label(T("sync.dev.off"), "sub"))
            self.dev_code = QLineEdit()
            self.dev_code.setPlaceholderText(T("sync.code.ph"))
            L.addLayout(self.row(self.dev_code, self.button(T("sync.dev.start"), self.dev_on, "primary"),
                                 stretch_first=True))

        # shared lists
        L.addWidget(self.label(T("sync.lists"), "h"))
        lists = self.sy.lists()
        if not lists:
            L.addWidget(self.label(T("sync.lists.none"), "sub"))
        for lid, name in lists:
            card = QFrame()
            card.setObjectName("card")
            cl = QVBoxLayout(card)
            cl.setContentsMargins(12, 8, 10, 8)
            cl.setSpacing(4)
            title = self.label(name, "h", wrap=False)
            title.setStyleSheet("margin-top:0")
            st = self.label("", "sub", wrap=False)
            self.status_labels[lid] = st
            cl.addLayout(self.row(title, None, st))
            code = QLabel(self.sy.code_of(lid))
            code.setObjectName("code")
            code.setTextInteractionFlags(Qt.TextSelectableByMouse)
            cl.addLayout(self.row(code, self.copy_button(self.sy.code_of(lid)), None,
                                  self.button(T("sync.leave"), lambda l=lid: self.leave(l), "danger")))
            L.addWidget(card)

        L.addWidget(self.label(T("sync.new"), "h"))
        self.new_name = QLineEdit()
        self.new_name.setPlaceholderText(T("sync.name.ph"))
        self.new_name.setMaxLength(20)
        self.new_code = QLineEdit()
        self.new_code.setPlaceholderText(T("sync.code.ph"))
        L.addWidget(self.new_name)
        L.addLayout(self.row(self.new_code, self.button(T("sync.new"), self.create, "primary"), stretch_first=True))

        L.addWidget(self.label(T("sync.join"), "h"))
        self.join_code = QLineEdit()
        self.join_code.setPlaceholderText(T("sync.joincode.ph"))
        L.addLayout(self.row(self.join_code, self.button(T("sync.join"), self.join, "primary"), stretch_first=True))
        self.msg = self.label("", "warn")
        self.msg.hide()
        L.addWidget(self.msg)

        L.addSpacing(6)
        L.addWidget(self.label(T("sync.note"), "sub"))
        L.addStretch(1)
        self.on_status()

    # ---- status -------------------------------------------------------------------------------------------
    def on_status(self):
        for key, lb in list(getattr(self, "status_labels", {}).items()):
            try:
                state, names = self.sy.room_state(key)
                if state == "online":
                    if key == "me":
                        n = self.sy.device_count()
                        txt = T("sync.status.devs", n=n) if n else T("sync.status.on")
                    else:
                        txt = T("sync.status.peers", names="、".join(names[:4])) if names else T("sync.status.on")
                    lb.setObjectName("ok")
                else:
                    txt = T("sync.status.conn")
                    lb.setObjectName("sub")
                lb.setText("● " + txt)
                lb.setStyleSheet(lb.styleSheet())
                lb.style().unpolish(lb)
                lb.style().polish(lb)
            except RuntimeError:
                pass

    def warn(self, text):
        self.msg.setText(text)
        self.msg.show()

    # ---- actions ----------------------------------------------------------------------------------------------
    def save_nick(self):
        if hasattr(self, "nick"):
            self.sy.set_nick(self.nick.text())

    def dev_on(self):
        code = self.dev_code.text().strip()
        if code and not code_ok(code):
            QMessageBox.warning(self, T("sync.title"), T("sync.badcode"))
            return
        self.save_nick()
        self.sy.enable_devices(code or None)
        self.build()

    def dev_off(self):
        self.sy.disable_devices()
        self.build()

    def create(self):
        name = self.new_name.text().strip() or T("list.default")
        code = self.new_code.text().strip()
        if code and not code_ok(code):
            self.warn(T("sync.badcode"))
            return
        self.save_nick()
        lid = self.sy.create_list(name, code or None)
        if lid:
            self.app.main.set_tab(4)
            self.app.main.set_list(lid)
        self.build()
        if code and len(re.sub(r"[^A-Za-z0-9]", "", code)) < 12:
            self.warn(T("sync.weak"))

    def join(self):
        code = self.join_code.text().strip()
        if not code_ok(code):
            self.warn(T("sync.badcode"))
            return
        self.save_nick()
        lid = self.sy.join_list(code, "")
        if lid:
            self.app.main.set_tab(4)
            self.app.main.set_list(lid)
        self.build()

    def leave(self, lid):
        from .ui import leave_list
        if leave_list(self, self.app, lid):
            self.build()

    def detach(self):
        self.timer.stop()
        if self.on_status in self.sy.listeners:
            self.sy.listeners.remove(self.on_status)

    def done(self, r):                           # Esc
        self.save_nick()
        self.detach()
        super().done(r)

    def closeEvent(self, e):
        self.save_nick()
        self.detach()
        super().closeEvent(e)
