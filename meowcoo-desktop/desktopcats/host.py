# -*- coding: utf-8 -*-
"""One process that can run the cats, the to-do list (DeskTodo), or both - and switch at any time.

- Start-up choice: command line (--cats / --todo / --both / --ask), else the saved choice
  ("launch" in ~/.desktop_cats_v2.json), else a small chooser dialog. Holding Shift while starting
  always shows the chooser.
- Single instance via a local socket: starting the program again while it runs just opens the
  requested part (or shows the to-do window) in the running copy.
- When both run, the cats read the tasks live from the to-do list and can tick them off."""

import getpass
import os
import sys

from PySide6.QtCore import QObject, Qt, QTimer
from PySide6.QtGui import QFont, QGuiApplication, QIcon, QPainter, QPixmap
from PySide6.QtNetwork import QLocalServer, QLocalSocket
from PySide6.QtWidgets import (QApplication, QCheckBox, QDialog, QHBoxLayout, QLabel, QMessageBox, QPushButton,
                               QVBoxLayout)

from .config import IS_WIN, load_cfg, save_cfg

MODES = ("both", "cats", "todo")
LABELS = {"both": "猫咪和待办", "cats": "只开猫咪", "todo": "只开待办", "ask": "每次询问"}


def server_name():
    try:
        user = getpass.getuser()
    except Exception:
        user = "user"
    return "DesktopCatsPals-" + "".join(ch for ch in user if ch.isalnum())


def identity():
    """Who is running: version and the folder it was started from (two copies = two folders)."""
    from .config import VERSION
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    return "PAWPALS %s %s" % (VERSION, os.path.normcase(here))


def ask_running(timeout=800):
    """None: nothing running. "": an old copy (before 7.5.4, it does not answer). Else its identity()."""
    sock = QLocalSocket()
    sock.connectToServer(server_name())
    if not sock.waitForConnected(400):
        return None
    sock.write(b"who")
    sock.flush()
    sock.waitForBytesWritten(400)
    data = b""
    if sock.waitForReadyRead(timeout):
        data = bytes(sock.readAll())
    sock.disconnectFromServer()
    return data.decode("utf-8", "ignore").strip()


def tell_running(msg):
    sock = QLocalSocket()
    sock.connectToServer(server_name())
    if not sock.waitForConnected(400):
        return False
    sock.write(msg.encode())
    sock.flush()
    sock.waitForBytesWritten(400)
    sock.waitForReadyRead(400)
    sock.disconnectFromServer()
    return True


def csharp_desktodo_running():
    """The original C# DeskTodo holds a named mutex; two programs writing the same file would clash."""
    if not IS_WIN:
        return False
    try:
        import ctypes
        k32 = ctypes.windll.kernel32
        h = k32.OpenMutexW(0x00100000, False, "DeskTodo_SingleInstance")
        if h:
            k32.CloseHandle(h)
            return True
    except Exception:
        pass
    return False


def cat_icon(size=64):
    from .app import tray_pixmap
    return QIcon(tray_pixmap(size))


class Chooser(QDialog):
    """Three big buttons: both / cats / to-do, plus "remember"."""

    def __init__(self, current="ask"):
        super().__init__(None, Qt.Dialog | Qt.WindowStaysOnTopHint)
        from .config import VERSION
        self.setWindowTitle("猫猫咕咕 MeowCoo %s" % VERSION)
        self.choice = None
        self.setStyleSheet(
            "QDialog { background: #fffaf5; } QLabel { color: #4a3b36; }"
            "QPushButton { background: #ffffff; border: 1px solid #ecc9ad; border-radius: 12px; padding: 10px 8px;"
            " color: #4a3b36; font-size: 14px; }"
            "QPushButton:hover { background: #fde9d6; border-color: #ee9646; }"
            "QCheckBox { color: #6b5a50; } QLabel#hint { color: #9a8a80; }")
        lay = QVBoxLayout(self)
        lay.setContentsMargins(22, 18, 22, 16)
        lay.setSpacing(12)
        t = QLabel("要打开什么？")
        f = QFont(t.font())
        f.setPointSizeF(f.pointSizeF() + 4)
        f.setBold(True)
        t.setFont(f)
        lay.addWidget(t)
        row = QHBoxLayout()
        row.setSpacing(10)
        from desktodo.theme import app_icon
        icons = {"cats": cat_icon(), "todo": app_icon(), "both": self.both_icon()}
        for mode in MODES:
            b = QPushButton(LABELS[mode])
            b.setIcon(icons[mode])
            b.setIconSize(QPixmap(40, 40).size())
            b.setMinimumSize(150, 64)
            b.clicked.connect(lambda _=False, m=mode: self.pick(m))
            if mode == current:
                b.setDefault(True)
            row.addWidget(b)
        lay.addLayout(row)
        self.house = QCheckBox("猫咪住进小屋（2.5D 两层小屋，打开猫咪时生效）")
        self.house.setChecked(bool(load_cfg()["house"].get("on")))
        lay.addWidget(self.house)
        self.remember = QCheckBox("记住我的选择（以后可以在设置里改）")
        self.remember.setChecked(current in MODES)
        lay.addWidget(self.remember)
        h = QLabel("启动时按住 Shift 可以重新选择；运行中也能随时打开或关掉另一个。")
        h.setObjectName("hint")
        lay.addWidget(h)
        from .config import VERSION, VERSION_DATE
        v = QLabel("版本 %s　·　更新于 %s" % (VERSION, VERSION_DATE))
        v.setObjectName("hint")
        v.setAlignment(Qt.AlignRight)
        lay.addWidget(v)

    @staticmethod
    def both_icon():
        from desktodo.theme import app_icon
        pm = QPixmap(64, 64)
        pm.fill(Qt.transparent)
        p = QPainter(pm)
        p.setRenderHint(QPainter.Antialiasing)
        p.drawPixmap(0, 8, cat_icon(44).pixmap(44, 44))
        p.drawPixmap(28, 22, app_icon(34).pixmap(34, 34))
        p.end()
        return QIcon(pm)

    def pick(self, mode):
        self.choice = mode
        self.accept()


class Host(QObject):
    def __init__(self, qapp):
        super().__init__()
        self.qapp = qapp
        self.cats = None
        self.todo = None
        self.server = None
        self.quitting = False
        self.updater = None                # in-app updates (updater.py), started once something is open
        self.update_dialog = None

    # ---- choice ---------------------------------------------------------------------------
    def saved_choice(self):
        if self.cats is not None:
            return self.cats.cfg.get("launch", "ask")
        return load_cfg().get("launch", "ask")

    def set_choice(self, mode):
        if self.cats is not None:
            self.cats.set_cfg("launch", mode)
        else:
            cfg = load_cfg()
            cfg["launch"] = mode
            save_cfg(cfg)

    def ask(self, force=False):
        cur = self.saved_choice()
        if cur in MODES and not force:
            return cur
        dlg = Chooser(cur)
        try:
            from . import system
            system.mac_activate()
        except Exception:
            pass
        dlg.raise_()
        dlg.activateWindow()
        if dlg.exec() != QDialog.Accepted or dlg.choice is None:
            return None
        self.set_house(dlg.house.isChecked())
        if dlg.remember.isChecked():
            self.set_choice(dlg.choice)
        elif cur in MODES:
            self.set_choice("ask")
        return dlg.choice

    def set_house(self, on):
        if self.cats is not None:
            if on and self.cats.house is None:
                self.cats.open_house()
            elif not on and self.cats.house is not None:
                self.cats.close_house()
        else:
            cfg = load_cfg()
            if bool(cfg["house"].get("on")) != on:
                cfg["house"]["on"] = on
                save_cfg(cfg)

    def launch(self, mode):
        if mode in ("both", "cats"):
            self.open_cats()
        if mode in ("both", "todo"):
            self.open_todo(show=True)
        self.maybe_quit()

    # ---- single instance ------------------------------------------------------------------
    def listen(self):
        name = server_name()
        QLocalServer.removeServer(name)
        self.server = QLocalServer(self)
        self.server.newConnection.connect(self.on_connection)
        self.server.listen(name)

    def on_connection(self):
        while self.server.hasPendingConnections():
            sock = self.server.nextPendingConnection()
            sock.waitForReadyRead(500)
            msg = bytes(sock.readAll()).decode("utf-8", "ignore").strip()
            if msg in ("who", "update"):            # a new start asks who runs / asks me to make way
                sock.write(identity().encode() if msg == "who" else b"ok")
                sock.flush()
                sock.waitForBytesWritten(400)
                sock.disconnectFromServer()
                if msg == "update":
                    QTimer.singleShot(100, self.make_way)
                continue
            sock.disconnectFromServer()
            QTimer.singleShot(0, lambda m=msg: self.on_message(m))

    def make_way(self):
        """Another version (or another copy of MeowCoo) is starting: save everything and quit, so it takes over."""
        if self.server is not None:
            self.server.close()
            self.server = None
        self.save_all()
        self.quit_all()

    def on_message(self, msg):
        if msg in MODES:
            self.launch(msg)
        elif msg == "ask":
            m = self.ask(force=True)
            if m:
                self.launch(m)
        else:                                   # plain re-launch: open what was chosen, show the to-do list
            choice = self.saved_choice()
            if choice in MODES:
                self.launch(choice)
            elif self.todo is not None:
                self.todo.show_main()
            elif self.cats is not None:
                self.cats.call_here()

    # ---- cats ---------------------------------------------------------------------------------
    def open_cats(self):
        if self.cats is not None:
            if self.cats.is_hidden() and self.cats.hidden:
                self.cats.unhide()
            self.cats.call_here()
            return
        from .app import App
        self.cats = App(self.qapp, host=self)
        self.qapp.setWindowIcon(self.cats.icon)
        if self.todo is not None:
            self.todo.drop_tray()
        self.attach()

    def close_cats(self):
        cats, self.cats = self.cats, None
        if cats is not None:
            cats.shutdown()
        if self.todo is not None and not self.quitting:
            self.todo.make_tray()
            self.todo.show_main()
        self.maybe_quit()

    # ---- to-do -------------------------------------------------------------------------------
    def open_todo(self, show=True):
        if self.todo is not None:
            if show:
                self.todo.show_main()
            return True
        if csharp_desktodo_running():
            r = QMessageBox.question(
                None, "猫猫咕咕待办",
                "检测到旧版 DeskTodo（C# 版）正在运行。\n两个同时运行会互相覆盖待办数据。\n\n"
                "请先在任务栏右下角右键旧版 DeskTodo 图标 → Exit，再点“继续”。",
                QMessageBox.Retry | QMessageBox.Cancel, QMessageBox.Retry)
            if r != QMessageBox.Retry or csharp_desktodo_running():
                if self.cats is not None:
                    self.cats.cats[0].say("旧版 DeskTodo 还开着，先不打开新版待办", 4.0)
                return False
        from desktodo.app import TodoApp
        hooks = {
            "menu_extra": self.todo_menu_extra,
            "autostart_get": self.autostart_get,
            "autostart_toggle": self.autostart_toggle,
            "exit_all": lambda: self.quit_all if self.cats is not None else None,
            "on_exit": self.todo_closed,
            "suppress_digest": lambda: (self.cats is not None and self.cats.cfg["todo"]["on"]
                                        and self.cats.cfg["todo"]["morning"]),
            "nick": lambda: (self.cats.cfg.get("link", {}).get("nick", "") if self.cats is not None else ""),
            "shared_event": self.todo_shared_event,
        }
        self.todo = TodoApp(hooks=hooks, tray=self.cats is None)
        if not show:
            self.todo.main.hide()
        self.attach()
        return True

    def todo_shared_event(self, kind, who, title, list_name):
        """Someone else added / finished a task in a shared list: a cat tells you (or a small toast)."""
        if self.cats is not None:
            self.cats.shared_todo_event(kind, who, title, list_name)
        elif self.todo is not None:
            self.todo.shared_toast(kind, who, title, list_name)

    def todo_closed(self):
        self.todo = None
        if self.cats is not None:
            self.cats.detach_todo()
        self.maybe_quit()

    def todo_menu_extra(self, m):
        from desktodo.i18n import T
        from desktodo.ui import menu_add, sub_menu
        if self.cats is None:
            menu_add(m, T("m.cats"), self.open_cats)
        else:
            menu_add(m, T("m.cats.close"), self.close_cats)
        sm = sub_menu(m, T("m.launch"))
        cur = self.saved_choice()
        for mode in ("both", "cats", "todo", "ask"):
            menu_add(sm, T("m.launch." + mode), lambda md=mode: self.set_choice(md), cur == mode)
        self.update_menu(lambda label, fn: menu_add(m, label, fn), top=True)
        self.update_menu(lambda label, fn: menu_add(m, label, fn), top=False)

    # ---- updates ---------------------------------------------------------------------------------
    def start_updater(self):
        if self.updater is not None:
            return
        try:
            from .updater import Updater
            self.updater = Updater(self)
            self.updater.ready.connect(self.on_update_ready)
            self.updater.start()
        except Exception as ex:
            print("updater:", repr(ex), file=sys.stderr)
            self.updater = None

    def relaunch_args(self):
        if self.cats is not None and self.todo is not None:
            return ["--both"]
        return ["--todo"] if self.todo is not None else ["--cats"]

    def room_state(self):
        return self.cats.room_state() if self.cats is not None else None

    def on_update_ready(self, info):
        """A new version is downloaded and verified: the cats say so (or the to-do tray, without cats)."""
        if os.environ.get("PAWPALS_UPDATE_AUTOAPPLY") == "1":     # release workflow: the whole update, unattended
            ok, why = self.updater.apply(self.relaunch_args())
            print("autoapply:", ok, why, file=sys.stderr)
            if ok:
                QTimer.singleShot(200, self.quit_for_update)
            return
        if info.get("manual") and self.update_dialog is not None:
            return                                   # the 更新 window is open and shows it
        if self.cats is not None:
            self.cats.update_ready(info)
        elif self.todo is not None and getattr(self.todo, "tray", None) is not None:
            self.todo.tray.showMessage("猫猫咕咕有新版本", "新版本 %s 已经下载好：托盘菜单 → ⬆ 更新到 %s"
                                       % (info["version"], info["version"]))

    def show_update(self, check=False):
        from .update_ui import show_dialog
        show_dialog(self, check)

    def update_menu(self, add, top):
        """Menu entries for updates; add(label, fn). top=True: only the "update now" entry, when one is ready."""
        up = self.updater
        if up is None:
            return
        if top:
            if up.state == "ready" and up.info:
                add("⬆ 更新到 %s（重启）" % up.info["version"], self.show_update)
            return
        add("检查更新…", lambda: self.show_update(True))

    def quit_for_update(self):
        """The update helper is waiting for this process to end: save everything and quit."""
        if self.cats is not None:
            try:
                self.cats.before_update()
            except Exception as ex:
                print("before update:", repr(ex), file=sys.stderr)
        if self.server is not None:
            self.server.close()
            self.server = None
        self.save_all()
        # everything is saved: if anything (a network thread, a stuck dialog) keeps the process alive, end it,
        # the helper is waiting for that before it puts the new version in place
        import threading
        t = threading.Timer(10.0, lambda: os._exit(0))
        t.daemon = True
        t.start()
        self.quit_all()

    # ---- shared --------------------------------------------------------------------------------
    def attach(self):
        if self.cats is not None and self.todo is not None:
            self.cats.attach_todo(self.todo)

    @staticmethod
    def autostart_get():
        from . import system
        try:
            return system.autostart_enabled()
        except Exception:
            return False

    @staticmethod
    def autostart_toggle():
        from . import system
        try:
            system.set_autostart(not system.autostart_enabled())
        except Exception as ex:
            print("autostart:", ex, file=sys.stderr)

    def quit_all(self):
        self.quitting = True
        if self.todo is not None:
            todo, self.todo = self.todo, None
            todo.hooks["on_exit"] = None
            todo.exit()
        if self.cats is not None:
            cats, self.cats = self.cats, None
            cats.shutdown()
        self.qapp.quit()

    def maybe_quit(self):
        if self.cats is None and self.todo is None:
            self.quitting = True
            QTimer.singleShot(0, self.qapp.quit)

    def save_all(self):
        if self.cats is not None:
            self.cats.save()
        if self.todo is not None:
            self.todo.flush_save()


def requested_mode(argv):
    for a in argv[1:]:
        a = a.lower().lstrip("-")
        if a in MODES or a == "ask":
            return a
    return None


def light_palette():
    """A light palette for every standard widget (line edits, combo boxes, dialogs, message boxes), so system
    dark mode can't give white text on our light backgrounds."""
    from PySide6.QtGui import QColor, QPalette
    pal = QPalette()
    roles = {QPalette.Window: "#fffaf5", QPalette.WindowText: "#4a3b36", QPalette.Base: "#ffffff",
             QPalette.AlternateBase: "#fbf3ec", QPalette.Text: "#4a3b36", QPalette.Button: "#f8e3d2",
             QPalette.ButtonText: "#4a3b36", QPalette.BrightText: "#ffffff", QPalette.Highlight: "#f0b07a",
             QPalette.HighlightedText: "#2f221d", QPalette.ToolTipBase: "#fffaf5", QPalette.ToolTipText: "#4a3b36",
             QPalette.PlaceholderText: "#a8968c", QPalette.Link: "#b0672a", QPalette.Light: "#ffffff",
             QPalette.Midlight: "#f3e7dc", QPalette.Mid: "#d9c6b6", QPalette.Dark: "#b9a493", QPalette.Shadow: "#7a6658"}
    for role, c in roles.items():
        for grp in (QPalette.Active, QPalette.Inactive):
            pal.setColor(grp, role, QColor(c))
        pal.setColor(QPalette.Disabled, role, QColor(c))
    for role in (QPalette.WindowText, QPalette.Text, QPalette.ButtonText):
        pal.setColor(QPalette.Disabled, role, QColor("#b3a297"))
    return pal


def QThread_sleep(ms):
    import time
    time.sleep(ms / 1000.0)


def main():
    from .config import DATA_DIR
    os.makedirs(DATA_DIR, exist_ok=True)
    if sys.platform == "darwin":
        # Qt's raise() on macOS also activates the whole app by default; the cats re-stack themselves now and
        # then (to stay on top / in the right order), which kept pulling the keyboard away from the browser etc.
        os.environ["QT_MAC_SET_RAISE_PROCESS"] = "0"
    qapp = QApplication(sys.argv)
    qapp.setPalette(light_palette())       # our windows are drawn light: keep text dark even in macOS / Windows dark mode
    qapp.setQuitOnLastWindowClosed(False)
    qapp.setApplicationName("MeowCoo")
    mode = requested_mode(sys.argv)
    if QGuiApplication.queryKeyboardModifiers() & Qt.ShiftModifier:
        mode = "ask"

    # already running? the same copy: hand the request over and leave; another version / folder: it makes way
    while True:
        who = ask_running()
        if who is None:
            break
        if who == identity():
            tell_running(mode or "show")
            return
        if who.startswith("PAWPALS "):
            tell_running("update")
            for _ in range(60):                    # up to ~15 s for it to save and quit
                QThread_sleep(250)
                if ask_running(300) is None:
                    break
            else:
                QMessageBox.warning(None, "猫猫咕咕 MeowCoo", "正在运行的猫猫咕咕没有退出，请在菜单栏 / 托盘的猫猫图标里点“全部退出”后再打开。")
                return
            break
        # a copy from before 7.5.4: it can't be asked to quit
        from .config import VERSION
        r = QMessageBox.question(
            None, "猫猫咕咕 MeowCoo",
            "旧版本的猫猫咕咕还在运行，现在打开的话出来的还是旧版本。\n\n"
            "请先点菜单栏 / 托盘里的猫猫图标 → “全部退出”，再点“重试”打开新版 %s。" % VERSION,
            QMessageBox.Retry | QMessageBox.Cancel, QMessageBox.Retry)
        if r != QMessageBox.Retry:
            tell_running(mode or "show")
            return

    host = Host(qapp)
    host.listen()
    from .app import _old_version_running
    if _old_version_running():
        QMessageBox.information(None, "猫猫咕咕 MeowCoo",
                                "检测到旧版桌面猫还在运行，屏幕上可能会出现 4 只猫。\n可以在托盘里右键旧版图标 → 退出。")
    if "--house" in [a.lower() for a in sys.argv[1:]]:
        host.set_house(True)
        mode = mode or "cats"
    if mode in (None, "ask"):
        mode = host.ask(force=mode == "ask")
        if mode is None:
            return
    host.launch(mode)
    if "--no-update" not in [a.lower() for a in sys.argv[1:]]:
        host.start_updater()
    qapp.aboutToQuit.connect(host.save_all)
    sys.exit(qapp.exec())
