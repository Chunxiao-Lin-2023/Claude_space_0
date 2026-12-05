# -*- coding: utf-8 -*-
"""The 更新 window (check / progress / what's new / 立即重启更新 / 稍后 / 跳过此版本) and 从更新包安装."""

import os

from PySide6.QtCore import Qt, QUrl
from PySide6.QtGui import QDesktopServices
from PySide6.QtWidgets import (QDialog, QFileDialog, QHBoxLayout, QLabel, QMessageBox, QProgressBar, QPushButton,
                               QTextBrowser, QVBoxLayout)

from . import updater as U

QSS = """
QDialog { background: #fffaf5; }
QLabel#head { font-size: 16px; font-weight: 600; color: #4a3b36; }
QLabel#hint { color: #7a675c; }
QTextBrowser { background: #ffffff; border: 1px solid #ecdccd; border-radius: 8px; padding: 6px; color: #4a3b36; }
QPushButton { background: #f8e3d2; border: 1px solid #e6c9b2; border-radius: 8px; padding: 6px 14px; color: #4a3b36; }
QPushButton:hover { background: #f5d5bd; }
QPushButton#go { background: #f0a868; border-color: #e0924f; color: #2f221d; font-weight: 600; }
QPushButton#go:hover { background: #ec9a52; }
QPushButton:disabled { color: #b3a297; background: #f6ece4; }
QProgressBar { border: 1px solid #ecdccd; border-radius: 6px; background: #fff; height: 14px; text-align: center; }
QProgressBar::chunk { background: #f0b07a; border-radius: 5px; }
"""


def fmt_size(n):
    if n >= 1 << 20:
        return "%.1f MB" % (n / float(1 << 20))
    if n >= 1 << 10:
        return "%d KB" % (n // 1024)
    return "%d B" % n


class UpdateDialog(QDialog):
    def __init__(self, host):
        super().__init__(None)
        self.host = host
        self.up = host.updater
        self.setWindowTitle("猫猫咕咕 · 检查更新")
        self.setWindowFlag(Qt.WindowStaysOnTopHint, True)
        self.setStyleSheet(QSS)
        self.setMinimumWidth(460)
        lay = QVBoxLayout(self)
        lay.setContentsMargins(20, 18, 20, 16)
        lay.setSpacing(10)
        self.head = QLabel()
        self.head.setObjectName("head")
        self.head.setWordWrap(True)
        self.sub = QLabel()
        self.sub.setObjectName("hint")
        self.sub.setWordWrap(True)
        self.bar = QProgressBar()
        self.bar.setTextVisible(False)
        self.notes = QTextBrowser()
        self.notes.setOpenExternalLinks(True)
        self.notes.setMinimumHeight(170)
        self.hint = QLabel()
        self.hint.setObjectName("hint")
        self.hint.setWordWrap(True)
        for w in (self.head, self.sub, self.bar, self.notes, self.hint):
            lay.addWidget(w)
        row = QHBoxLayout()
        self.b_skip = QPushButton("跳过此版本")
        self.b_web = QPushButton("网页上查看")
        self.b_later = QPushButton("稍后")
        self.b_go = QPushButton("立即重启更新")
        self.b_go.setObjectName("go")
        self.b_retry = QPushButton("重试")
        row.addWidget(self.b_skip)
        row.addWidget(self.b_web)
        row.addStretch(1)
        row.addWidget(self.b_retry)
        row.addWidget(self.b_later)
        row.addWidget(self.b_go)
        lay.addLayout(row)
        self.b_skip.clicked.connect(self.skip)
        self.b_web.clicked.connect(lambda: QDesktopServices.openUrl(QUrl(self.up.info["page"])))
        self.b_later.clicked.connect(self.close)
        self.b_go.clicked.connect(self.go)
        self.b_retry.clicked.connect(lambda: self.up.check(manual=True))
        self.up.changed.connect(self.refresh)
        self.refresh()

    def refresh(self):
        up, st = self.up, self.up.state
        info = up.info or {}
        v = info.get("version", "")
        cur = U.current_version()
        busy = st in ("checking", "downloading")
        self.bar.setVisible(busy)
        self.b_retry.setVisible(st == "error")
        self.b_go.setVisible(st in ("ready", "downloading"))
        self.b_go.setEnabled(st == "ready")
        self.b_skip.setVisible(bool(v) and st in ("ready", "downloading") and U.newer(v, cur) and bool(info.get("asset")))
        self.b_web.setVisible(bool(info.get("page")))
        self.b_later.setText("关闭" if st in ("latest", "error", "idle") else "稍后")
        self.notes.setVisible(bool(info.get("notes")) and st in ("ready", "downloading"))
        if info.get("notes"):
            self.notes.setMarkdown(info["notes"])
        self.sub.setText("现在的版本：%s · %s" % (cur, U.kind_label()))
        hint = ""
        if st == "checking":
            self.head.setText("正在检查有没有新版本…")
            self.bar.setRange(0, 0)
        elif st == "downloading":
            self.head.setText("正在下载新版本 %s…" % v)
            if up.total:
                self.bar.setRange(0, 1000)
                self.bar.setValue(int(1000 * up.received / max(1, up.total)))
                self.sub.setText("%s / %s　·　现在的版本 %s" % (fmt_size(up.received), fmt_size(up.total), cur))
            else:
                self.bar.setRange(0, 0)
        elif st == "ready":
            self.head.setText("新版本 %s 已经下载好啦%s" % (v, ("（%s 发布）" % info["date"]) if info.get("date") else ""))
            hint = self.apply_hint()
        elif st == "latest":
            seen = up.cfg.get("last_seen")
            skipped = up.cfg.get("skip") and up.cfg.get("skip") == seen and U.newer(seen, cur)
            self.head.setText("已经跳过了版本 %s" % seen if skipped else "已经是最新版本啦 ✓")
            hint = "要更新到跳过的版本，点“重试”。" if skipped else ""
            self.b_retry.setVisible(bool(skipped))
        elif st == "error":
            self.head.setText("没能完成")
            hint = up.error
        else:
            self.head.setText("检查更新")
        if st in ("downloading", "ready"):
            hint = hint or self.apply_hint()
        self.hint.setText(hint)
        self.hint.setVisible(bool(hint))
        self.adjustSize()

    def apply_hint(self):
        ok, why = U.can_apply()
        if not ok:
            return "不能自动更新：%s。\n可以点“立即重启更新”打开更新包所在的文件夹，手动安装。" % why
        parts = ["更新时猫猫咕咕会先保存并关闭，装好后自动重新打开（十几秒）。设置、待办和小屋都不会变。"]
        if U.kind() == "win" and not U._writable(U.install_dir()):
            parts.append("安装在受保护的文件夹里，Windows 会请你允许一次管理员权限。")
        net = self.host.room_state()
        if net == "host":
            parts.append("你开着联机房间：更新时客人会断开一会儿，重新打开后房间自动恢复，房间码不变。")
        elif net == "guest":
            parts.append("你正在别人的小屋里做客：更新后需要重新加入。")
        return "\n".join(parts)

    def go(self):
        ok, why = U.can_apply()
        if not ok:
            if self.up.file and os.path.exists(self.up.file):
                QDesktopServices.openUrl(QUrl.fromLocalFile(os.path.dirname(self.up.file)))
            return
        ok, why = self.up.apply(self.host.relaunch_args())
        if not ok:
            QMessageBox.warning(self, "猫猫咕咕", why)
            return
        self.hide()
        self.host.quit_for_update()

    def skip(self):
        self.up.skip()
        self.close()
        cats = getattr(self.host, "cats", None)
        if cats is not None:
            cats.clear_update_note()

    def closeEvent(self, e):
        try:
            self.up.changed.disconnect(self.refresh)
        except (RuntimeError, TypeError):
            pass
        if getattr(self.host, "update_dialog", None) is self:
            self.host.update_dialog = None
        cats = getattr(self.host, "cats", None)
        if self.up.state == "ready" and cats is not None:
            cats.snooze_update()                         # 稍后: the badge rests for a few hours (the tray keeps it)
        super().closeEvent(e)


def show_dialog(host, check=False):
    """Open (or bring forward) the 更新 window; check=True starts a check first."""
    if host.updater is None:
        return None
    d = getattr(host, "update_dialog", None)
    if d is None:
        d = host.update_dialog = UpdateDialog(host)
        d.setAttribute(Qt.WA_DeleteOnClose, True)
    if check and host.updater.state not in ("checking", "downloading", "ready"):
        host.updater.check(manual=True)
    d.refresh()
    try:
        from . import system
        system.mac_activate()
    except Exception:
        pass
    d.show()
    d.raise_()
    d.activateWindow()
    return d


def pick_package(host, parent=None):
    """从更新包安装…: a package downloaded by hand from the Releases page."""
    if host.updater is None:
        return
    pat, want = U.asset_pattern()
    path, _ = QFileDialog.getOpenFileName(parent, "选择更新包（%s）" % want, os.path.expanduser("~/Downloads"),
                                          "更新包 (%s)" % ("*.exe" if U.kind() == "win" else "*.zip"))
    if not path:
        return
    ok, why = host.updater.use_file(path)
    if not ok:
        QMessageBox.warning(parent, "猫猫咕咕", why)
        return
    show_dialog(host)
