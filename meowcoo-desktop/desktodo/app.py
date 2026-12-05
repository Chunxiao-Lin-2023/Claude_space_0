# -*- coding: utf-8 -*-
"""DeskTodo controller: tasks, undo, tags, reminders, morning digest, tray, global hotkey (Qt port of App.cs)."""

import datetime as _dt
import os
import sys
import traceback

from PySide6.QtCore import QLocale, QObject, QRect, Qt, QTimer, Signal
from PySide6.QtGui import QGuiApplication
from PySide6.QtWidgets import QApplication, QFileDialog, QMenu, QMessageBox, QSystemTrayIcon, QWidget

from . import i18n, model, parser, store
from .i18n import T
from .theme import CURRENT, Theme, app_icon, cur, system_prefers_dark
from .ui import SHADOW, MainWindow, QuickAddWindow, Toast, ask_tag, menu_add, style_menu, sub_menu

IS_WIN = sys.platform.startswith("win")
IS_MAC = sys.platform == "darwin"


def log_error(ex=None):
    try:
        os.makedirs(store.data_dir(), exist_ok=True)
        with open(store.log_path(), "a", encoding="utf-8") as f:
            f.write(_dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S") + "\n" + traceback.format_exc() + "\n")
    except Exception:
        pass


# ---------------------------------------------------------------------------------- Windows helpers
if IS_WIN:
    import ctypes
    from ctypes import wintypes
    from PySide6.QtCore import QAbstractNativeEventFilter

    _u32 = ctypes.windll.user32
    _u32.FindWindowW.restype = wintypes.HWND
    _u32.FindWindowW.argtypes = [wintypes.LPCWSTR, wintypes.LPCWSTR]
    _u32.RegisterHotKey.argtypes = [wintypes.HWND, ctypes.c_int, wintypes.UINT, wintypes.UINT]
    _u32.UnregisterHotKey.argtypes = [wintypes.HWND, ctypes.c_int]
    try:
        _SetWLP = _u32.SetWindowLongPtrW
    except AttributeError:
        _SetWLP = _u32.SetWindowLongW
    _SetWLP.restype = ctypes.c_void_p
    _SetWLP.argtypes = [wintypes.HWND, ctypes.c_int, ctypes.c_void_p]

    class _HotkeyFilter(QAbstractNativeEventFilter):
        def __init__(self, hk_id, cb):
            super().__init__()
            self.hk_id, self.cb = hk_id, cb

        def nativeEventFilter(self, etype, message):
            try:
                if bytes(etype) == b"windows_generic_MSG":
                    msg = wintypes.MSG.from_address(int(message))
                    if msg.message == 0x0312 and msg.wParam == self.hk_id:
                        QTimer.singleShot(0, self.cb)
                        return True, 0
            except Exception:
                pass
            return False, 0


def set_desktop_owner(widget, on):
    """Windows: owned by the desktop (Progman) the window survives Win+D and stays below other windows."""
    if not IS_WIN:
        return
    try:
        owner = _u32.FindWindowW("Progman", None) if on else None
        _SetWLP(int(widget.winId()), -8, owner)
    except Exception:
        pass


class GlobalHotkey:
    """Ctrl+Alt+T anywhere (Windows only; macOS needs extra permissions, so it is not offered there)."""

    def __init__(self, cb):
        self.ok = False
        self.widget = self.filter = None
        if not IS_WIN:
            return
        try:
            self.widget = QWidget()
            hwnd = int(self.widget.winId())
            self.filter = _HotkeyFilter(0xD70, cb)
            QApplication.instance().installNativeEventFilter(self.filter)
            self.ok = bool(_u32.RegisterHotKey(hwnd, 0xD70, 0x0002 | 0x0001 | 0x4000, 0x54)
                           or _u32.RegisterHotKey(hwnd, 0xD70, 0x0002 | 0x0001, 0x54))
        except Exception:
            self.ok = False

    def dispose(self):
        if IS_WIN and self.widget is not None:
            try:
                _u32.UnregisterHotKey(int(self.widget.winId()), 0xD70)
                QApplication.instance().removeNativeEventFilter(self.filter)
            except Exception:
                pass


# ---------------------------------------------------------------------------------- the app
def mac_activate():
    """Opened on purpose: bring the app to the front (raise() alone no longer does that on macOS)."""
    if sys.platform != "darwin":
        return
    try:
        from desktopcats import system
        system.mac_activate()
    except Exception:
        pass


class TodoApp(QObject):
    changed = Signal()
    completed = Signal(object)        # a Task that was just ticked off
    reminder = Signal(object)         # a Task whose reminder just fired

    def __init__(self, hooks=None, tray=True):
        super().__init__()
        self.hooks = hooks or {}
        self.exiting = False
        self.cfg = store.Settings.load()
        self.apply_language()
        CURRENT["theme"] = Theme(self.resolve_dark())
        self.icon = app_icon()
        first_run = not store.exists()
        self.tasks = store.load()
        self.tag_defs = store.load_tags()
        self.subs = store.load_subtasks()
        self.order = store.load_order()           # task id -> where the user dragged it
        model.ORDER = self.order
        self.prune_subs()
        if first_run:
            self.seed()
        self.sync_tags()
        from .sync import TodoSync
        self.sync = TodoSync(self)
        self.undo_stack = []
        self.toasts = []
        self.quick = None
        self.tray = None
        self.last_day = _dt.date.today()
        self.ticks = 0
        self.last_sig = store.mtime()

        self.save_timer = QTimer(self)
        self.save_timer.setSingleShot(True)
        self.save_timer.setInterval(400)
        self.save_timer.timeout.connect(self.save_now)
        self.bounds_timer = QTimer(self)
        self.bounds_timer.setSingleShot(True)
        self.bounds_timer.setInterval(600)
        self.bounds_timer.timeout.connect(self.save_bounds)

        self.hotkey = GlobalHotkey(self.show_quick_add)
        self.hotkey_hint = T("hotkey") if self.hotkey.ok else ""

        self.main = MainWindow(self)
        self.place_main()
        self.main.setWindowOpacity(self.cfg.opacity / 100.0)
        self.apply_mode(show=False)
        self.main.show()
        if self.cfg.mode == 2:
            set_desktop_owner(self.main, True)

        if tray:
            self.make_tray()
        try:
            QGuiApplication.styleHints().colorSchemeChanged.connect(lambda _=None: self.on_system_theme())
        except Exception:
            pass

        self.tick_timer = QTimer(self)
        self.tick_timer.setInterval(10000)
        self.tick_timer.timeout.connect(self.tick)
        self.tick_timer.start()
        QTimer.singleShot(2500, self.tick)
        self.watch_timer = QTimer(self)
        self.watch_timer.setInterval(3000)
        self.watch_timer.timeout.connect(self.check_external)
        self.watch_timer.start()

    # ---- language & theme ----------------------------------------------------------------
    def apply_language(self):
        lang = self.cfg.lang
        if lang not in ("en", "zh"):
            lang = "zh" if QLocale.system().name().lower().startswith("zh") else "en"
        i18n.set_lang(lang)

    def set_language(self, code):
        self.cfg.lang = code
        self.cfg.save()
        self.apply_language()
        self.hotkey_hint = T("hotkey") if self.hotkey.ok else ""
        self.main.setWindowTitle(T("app.name"))
        self.main.apply_tab()
        self.main.apply_theme()
        self.update_tray()

    def resolve_dark(self):
        return False if self.cfg.theme == 1 else True if self.cfg.theme == 2 else system_prefers_dark()

    def apply_theme(self):
        CURRENT["theme"] = Theme(self.resolve_dark())
        QApplication.instance().setStyleSheet(QApplication.instance().styleSheet())
        self.main.apply_theme()

    def on_system_theme(self):
        if self.cfg.theme == 0:
            self.apply_theme()

    def set_theme_mode(self, m):
        self.cfg.theme = m
        self.cfg.save()
        self.apply_theme()

    # ---- seed & placement -----------------------------------------------------------------
    def seed(self):
        now = _dt.datetime.now()
        for k in ("seed.0", "seed.1", "seed.2"):
            t = model.Task()
            self.apply_parse(t, parser.parse(T(k), now, True))
            self.tasks.append(t)
        self.save_now()

    def place_main(self):
        scr = QGuiApplication.primaryScreen()
        wa = scr.availableGeometry()
        w = self.cfg.w if self.cfg.w > 0 else 380 + 2 * SHADOW
        h = self.cfg.h if self.cfg.h > 0 else min(620, wa.height() - 48) + 2 * SHADOW
        x = self.cfg.x if self.cfg.x is not None else wa.right() - w - 24 + SHADOW
        y = self.cfg.y if self.cfg.y is not None else wa.top() + 24 - SHADOW
        r = QRect(x, y, w, h)
        if not any(s.availableGeometry().intersects(r) for s in QGuiApplication.screens()):
            r = QRect(wa.right() - w - 24 + SHADOW, wa.top() + 24 - SHADOW, w, h)
        self.main.setGeometry(r)

    def save_bounds_later(self):
        if hasattr(self, "bounds_timer"):
            self.bounds_timer.start()

    def save_bounds(self):
        if self.main.isMinimized() or not self.main.isVisible():
            return
        g = self.main.geometry()
        self.cfg.x, self.cfg.y, self.cfg.w, self.cfg.h = g.x(), g.y(), g.width(), g.height()
        self.cfg.save()

    # ---- persistence & undo -----------------------------------------------------------------
    def on_changed(self):
        self.sync_tags()
        self.main.refresh_all()
        self.update_tray()
        self.save_timer.start()
        self.changed.emit()
        self.sync.local_changed()

    def remote_changed(self):
        """Tasks arrived from my other computers or a shared list."""
        self.undo_stack.clear()                  # undo must not roll back what others did
        self.sync_tags()
        self.main.view.prune_expanded()
        self.main.refresh_all()
        self.update_tray()
        self.save_timer.start()
        self.changed.emit()

    def refresh_shared(self):
        self.main.refresh_all()
        self.main.lists.update()

    def save_now(self):
        try:
            store.save(self.tasks)
            self.last_sig = store.mtime()
        except Exception:
            log_error()

    def flush_save(self):
        if self.save_timer.isActive():
            self.save_timer.stop()
        self.save_now()

    def check_external(self):
        """Another program (or a sync service) changed tasks.tsv: reload it."""
        if self.save_timer.isActive():
            return
        sig = store.mtime()
        if sig is None or sig == self.last_sig:
            return
        self.last_sig = sig
        tasks = store.load()
        if tasks is None:
            return
        self.tasks = tasks
        self.tag_defs = store.load_tags()
        self.subs = store.load_subtasks()
        self.order.clear()
        self.order.update(store.load_order())
        self.sync_tags()
        self.main.view.clear_just_done()
        self.main.refresh_all()
        self.update_tray()
        self.changed.emit()
        self.sync.local_changed()

    def checkpoint(self):
        self.undo_stack.append([t.clone() for t in self.tasks])
        del self.undo_stack[:-30]

    # ---- tags ------------------------------------------------------------------------------
    def sync_tags(self):
        changed = False
        for t in self.tasks:
            for tag in t.tags:
                if self.find_tag(tag) is None:
                    self.tag_defs.append(store.TagDef(tag, self.next_free_color()))
                    changed = True
        if changed:
            store.save_tags(self.tag_defs)
        Theme.tag_color_index.clear()
        for d in self.tag_defs:
            if d.color >= 0:
                Theme.tag_color_index[d.name.lower()] = d.color

    def next_free_color(self):
        from .theme import auto_color_index
        used = [0] * 8
        for d in self.tag_defs:
            used[d.color if d.color >= 0 else auto_color_index(d.name)] += 1
        return min(range(8), key=lambda i: (used[i], i))

    def find_tag(self, name):
        nl = name.lower()
        return next((d for d in self.tag_defs if d.name.lower() == nl), None)

    def all_tag_names(self):
        return [d.name for d in self.tag_defs]

    def tag_count(self, tag):
        return sum(1 for t in self.tasks if not t.done and t.has_tag(tag))

    def prompt_new_tag(self, parent, add_to):
        name = ask_tag(parent, T("dlg.newtag"), "")
        if name is None:
            return None
        d = self.find_tag(name)
        if d is None:
            d = store.TagDef(name, self.next_free_color())
            self.tag_defs.append(d)
            store.save_tags(self.tag_defs)
        if add_to is not None and not add_to.has_tag(d.name):
            self.toggle_task_tag(add_to, d.name)
        elif add_to is None:
            self.main.set_tag_filter(d.name)
        self.main.refresh_all()
        return d.name

    def toggle_task_tag(self, t, tag):
        self.checkpoint()
        tl = tag.lower()
        idx = next((i for i, x in enumerate(t.tags) if x.lower() == tl), -1)
        if idx >= 0:
            del t.tags[idx]
        else:
            t.tags.append(tag)
        self.on_changed()

    def rename_tag(self, old, new):
        if old == new:
            return
        self.checkpoint()
        ol = old.lower()
        for t in self.tasks:
            idx = next((i for i, x in enumerate(t.tags) if x.lower() == ol), -1)
            if idx < 0:
                continue
            del t.tags[idx]
            if not t.has_tag(new):
                t.tags.insert(idx, new)
        d, existing = self.find_tag(old), self.find_tag(new)
        if existing is not None and existing is not d:
            self.tag_defs.remove(d)
        elif d is not None:
            d.name = new
        store.save_tags(self.tag_defs)
        if (self.main.tag_filter or "").lower() == ol:
            self.main.set_tag_filter(new)
        self.on_changed()

    def delete_tag(self, parent, name):
        n = sum(1 for t in self.tasks if t.has_tag(name))
        if n > 0 and QMessageBox.question(parent, T("dlg.deltag.title"), T("dlg.deltag", tag=name, n=n),
                                          QMessageBox.Ok | QMessageBox.Cancel) != QMessageBox.Ok:
            return
        self.checkpoint()
        nl = name.lower()
        for t in self.tasks:
            t.tags = [x for x in t.tags if x.lower() != nl]
        d = self.find_tag(name)
        if d is not None:
            self.tag_defs.remove(d)
        store.save_tags(self.tag_defs)
        if (self.main.tag_filter or "").lower() == nl:
            self.main.set_tag_filter(None)
        self.on_changed()
        self.main.view.show_snack(T("snack.tagdel", tag=name), undo=True)

    def set_tag_color(self, name, idx):
        d = self.find_tag(name)
        if d is None:
            return
        d.color = idx
        store.save_tags(self.tag_defs)
        self.sync_tags()
        self.main.refresh_all()

    def undo(self):
        if not self.undo_stack:
            self.main.view.show_snack(T("snack.nothing"))
            return
        self.tasks = self.undo_stack.pop()
        self.main.view.clear_just_done()
        self.main.view.hide_snack()
        self.on_changed()

    def find(self, tid):
        return next((t for t in self.tasks if t.id == tid), None)

    # ---- subtasks (a checklist under a task; stored in subtasks.json) -----------------------
    def subs_of(self, t):
        return self.subs.get(t.id, [])

    def sub_progress(self, t):
        rows = self.subs.get(t.id) or []
        return sum(1 for x in rows if x["d"]), len(rows)

    def save_subs(self, quiet=False):
        try:
            store.save_subtasks(self.subs)
        except Exception:
            log_error()
        if not quiet:
            self.sync.local_changed()

    def prune_subs(self):
        """Forget the checklists of tasks that no longer exist (done at start, so undo still finds them)."""
        ids = {t.id for t in self.tasks}
        gone = [k for k in self.subs if k not in ids]
        for k in gone:
            del self.subs[k]
        if gone:
            self.save_subs(quiet=True)
        gone = [k for k in self.order if k not in ids]
        for k in gone:
            del self.order[k]
        if gone:
            self.save_order()

    # ---- order (drag a task to move it) -------------------------------------------------------
    def save_order(self):
        try:
            store.save_order(self.order)
        except Exception:
            log_error()

    def move_task(self, t, src_key, dst_key, seq, idx):
        """Drop t into group dst_key at position idx of seq (that group's tasks, t left out).
        Into another group: it takes the date of that group (the neighbour's date where there is one;
        its time of day is kept), or, in the 共享 view, moves to that list."""
        self.checkpoint()
        changed_place = False
        if dst_key != src_key:
            where = model.drop_date(dst_key, _dt.datetime.now())
            if where is None:
                return False
            if where[0] == "list":
                if self.sync.list_of(t.id) != where[1]:
                    self.sync.assign(t, where[1])
            else:
                nb = seq[idx - 1] if idx > 0 else (seq[idx] if idx < len(seq) else None)
                day = model.floor_day(nb.due) if (nb is not None and nb.due is not None) else \
                    (None if (nb is not None and dst_key == "nodate") else where[1])
                if dst_key == "nodate":
                    day = None
                if day is None:
                    t.due, t.has_time = None, False
                elif t.has_time and t.due is not None:
                    t.due = day.replace(hour=t.due.hour, minute=t.due.minute, second=t.due.second)
                else:
                    t.due = day
                self.reset_reminder(t)
            changed_place = True
        # the position: between the neighbours (the group is numbered first if it was never arranged)
        full = list(seq)
        full.insert(idx, t)
        if any(x.id not in self.order for x in full):
            base = min([self.order[x.id] for x in full if x.id in self.order] or [0.0])
            for i, x in enumerate(full):
                self.order[x.id] = base + i
        else:
            lo = self.order[full[idx - 1].id] if idx > 0 else None
            hi = self.order[full[idx + 1].id] if idx + 1 < len(full) else None
            self.order[t.id] = ((lo + hi) / 2.0 if lo is not None and hi is not None else
                                lo + 1.0 if lo is not None else hi - 1.0 if hi is not None else 0.0)
        self.save_order()
        self.on_changed()
        if changed_place and t.due is not None and not dst_key.startswith("L:"):
            self.main.view.show_snack(T("snack.moved", when=model.format_due(t.due, t.has_time,
                                                                          _dt.datetime.now(), True)), undo=True)
        return True

    def add_sub(self, t, text):
        text = " ".join((text or "").split())[:300]
        if not text:
            return
        self.subs.setdefault(t.id, []).append({"t": text, "d": False})
        self.save_subs()
        self.main.refresh_all()
        self.changed.emit()

    def edit_sub(self, t, i, text):
        rows = self.subs.get(t.id) or []
        text = " ".join((text or "").split())[:300]
        if 0 <= i < len(rows):
            if text:
                rows[i]["t"] = text
            else:
                rows.pop(i)
            self.save_subs()
            self.main.refresh_all()

    def toggle_sub(self, t, i):
        rows = self.subs.get(t.id) or []
        if not 0 <= i < len(rows):
            return
        rows[i]["d"] = not rows[i]["d"]
        self.save_subs()
        self.main.refresh_all()
        self.changed.emit()
        if rows[i]["d"] and all(x["d"] for x in rows) and not t.done:
            self.main.view.show_snack(T("snack.subsdone"), T("snack.finish"), lambda: self.toggle(t))

    def delete_sub(self, t, i):
        rows = self.subs.get(t.id) or []
        if 0 <= i < len(rows):
            rows.pop(i)
            if not rows:
                self.subs.pop(t.id, None)
            self.save_subs()
            self.main.refresh_all()

    # ---- task operations ---------------------------------------------------------------------
    @staticmethod
    def reset_reminder(t):
        t.remind_at = None
        t.reminded = not (t.has_time and t.due is not None and t.due > _dt.datetime.now())

    def apply_parse(self, t, r):
        t.title, t.due, t.has_time, t.priority = r.title, r.due, r.has_time, r.priority
        t.tags, t.repeat = list(r.tags), r.repeat
        self.reset_reminder(t)

    def add_from_text(self, text, default_today, list_id=None):
        r = parser.parse(text, _dt.datetime.now(), default_today)
        if not r.title:
            return None
        self.checkpoint()
        t = model.Task()
        self.apply_parse(t, r)
        if list_id:
            self.sync.place(t.id, list_id)
        self.tasks.append(t)
        self.on_changed()
        return t

    def apply_edit(self, tid, text):
        t = self.find(tid)
        if t is None:
            return
        r = parser.parse(text, _dt.datetime.now(), False)
        if not r.title:
            return
        self.checkpoint()
        self.apply_parse(t, r)
        self.on_changed()

    def toggle(self, t):
        self.checkpoint()
        if t.done:
            t.done, t.completed = False, None
            self.on_changed()
            return
        t.done = True
        t.completed = _dt.datetime.now().replace(microsecond=0)
        msg = T("snack.completed")
        if t.repeat != model.NONE and t.due is not None:
            n = t.clone()
            n.id = model.new_id()
            n.done, n.completed = False, None
            n.created = _dt.datetime.now().replace(microsecond=0)
            n.due = model.next_occurrence(t.due, t.repeat, _dt.datetime.now())
            self.reset_reminder(n)
            lid = self.sync.list_of(t.id)
            if lid:                              # the next one stays in the same shared list
                self.sync.place(n.id, lid)
            if t.id in self.order:
                self.order[n.id] = self.order[t.id]
                self.save_order()
            self.tasks.append(n)
            if self.subs.get(t.id):              # the next time round starts with the same steps, unticked
                self.subs[n.id] = [{"t": x["t"], "d": False} for x in self.subs[t.id]]
                self.save_subs()
            msg = T("snack.next", when=model.format_due(n.due, n.has_time, _dt.datetime.now(), True))
        self.main.view.mark_just_done(t.id)
        self.on_changed()
        self.main.view.show_snack(msg, undo=True)
        self.completed.emit(t)

    def delete(self, t):
        self.checkpoint()
        if t in self.tasks:
            self.tasks.remove(t)
        self.on_changed()
        self.main.view.show_snack(T("snack.deleted", t=self.shorten(t.title)), undo=True)

    def remove_by_id(self, tid):
        t = self.find(tid)
        if t is None:
            return
        self.checkpoint()
        self.tasks.remove(t)
        self.on_changed()

    def postpone(self, t):
        self.checkpoint()
        today = model.floor_day(_dt.datetime.now())
        d = (model.floor_day(t.due) + _dt.timedelta(days=1)) if (t.due is not None and t.due.date() >= today.date()) \
            else today + _dt.timedelta(days=1)
        if t.has_time and t.due is not None:
            d = d.replace(hour=t.due.hour, minute=t.due.minute, second=t.due.second)
        t.due = d
        self.reset_reminder(t)
        self.on_changed()
        self.main.view.show_snack(T("snack.moved", when=model.format_due(t.due, t.has_time, _dt.datetime.now(), True)),
                                  undo=True)

    def set_date(self, t, d):
        self.checkpoint()
        if d is None:
            t.due, t.has_time = None, False
        elif t.has_time and t.due is not None:
            t.due = model.floor_day(d).replace(hour=t.due.hour, minute=t.due.minute, second=t.due.second)
        else:
            t.due = model.floor_day(d)
        self.reset_reminder(t)
        self.on_changed()

    def set_priority(self, t, p):
        self.checkpoint()
        t.priority = p
        self.on_changed()

    def clear_completed(self):
        shared = self.sync.shared_map()            # finished tasks of shared lists stay (they are everybody's)
        n = sum(1 for t in self.tasks if t.done and t.id not in shared)
        if n == 0:
            return
        self.checkpoint()
        self.tasks = [t for t in self.tasks if not t.done or t.id in shared]
        self.on_changed()
        self.main.view.show_snack(T("snack.cleared", n=n), undo=True)

    def snooze(self, tid, minutes):
        t = self.find(tid)
        if t is None or t.done:
            return
        t.remind_at = (_dt.datetime.now() + _dt.timedelta(minutes=minutes)).replace(microsecond=0)
        t.reminded = False
        self.on_changed()

    @staticmethod
    def shorten(s):
        return s if len(s) <= 28 else s[:27] + "…"

    # ---- stats ------------------------------------------------------------------------------------
    def today_progress(self):
        shared = self.sync.shared_map()
        remaining, _ = model.count_for(self.tasks, model.TODAY, shared=shared)
        today = _dt.date.today()
        done = sum(1 for t in self.tasks if t.done and t.completed is not None and t.completed.date() == today
                   and t.id not in shared)
        return done, done + remaining

    def describe(self, t):
        now = _dt.datetime.now()
        parts = [model.format_due(t.due, t.has_time, now, True) if t.due is not None else T("nodate")]
        if t.priority > 0:
            parts.append(model.priority_name(t.priority) + T("pri.suffix"))
        if t.repeat != model.NONE:
            parts.append(model.repeat_label(t.repeat, t.due, True))
        parts += ["#" + tag for tag in t.tags]
        return "  ·  ".join(parts)

    def update_tray(self):
        if self.tray is None:
            return
        n, over = model.count_for(self.tasks, model.TODAY, shared=self.sync.shared_map())
        s = T("tray.clear") if n == 0 else T("tray.n", n=n) + (T("tray.over", n=over) if over else "")
        self.tray.setToolTip(s)

    # ---- reminders & digest --------------------------------------------------------------------------
    def tick(self):
        try:
            now = _dt.datetime.now()
            changed = False
            for t in list(self.tasks):
                if t.done or t.reminded or t.due is None:
                    continue
                if not t.has_time and t.remind_at is None:
                    continue
                at = t.remind_at or (t.due - _dt.timedelta(minutes=self.cfg.lead))
                if at > now:
                    continue
                t.reminded = True
                changed = True
                if now - at < _dt.timedelta(hours=12):
                    self.show_reminder(t)
                    self.reminder.emit(t)
            if changed:
                self.save_timer.start()
            self.ticks += 1
            if now.date() != self.last_day:
                self.last_day = now.date()
                self.main.refresh_all()
            elif self.ticks % 6 == 0:
                self.main.refresh_all()          # relabel "overdue" etc. once a minute
            self.update_tray()
            if self.cfg.digest != now.date() and now.hour >= 5:
                self.cfg.digest = now.date()
                self.cfg.save()
                suppress = self.hooks.get("suppress_digest")
                if not (suppress and suppress()):
                    self.show_digest()
        except Exception:
            log_error()

    def show_reminder(self, t):
        tid = t.id
        now = _dt.datetime.now()
        when = model.format_due(t.due, t.has_time, now, True)
        if t.has_time and t.due > now:
            when = T("due.prefix") + when
        toast = Toast(self, T("toast.reminder"), t.title, when, cur().accent, 0)
        toast.add_button(T("toast.done"), True, lambda: self.complete_id(tid))
        toast.add_button(T("toast.10"), False, lambda: self.snooze(tid, 10))
        toast.add_button(T("toast.60"), False, lambda: self.snooze(tid, 60))
        toast.clicked = lambda: self.reveal(tid)
        self.show_toast(toast)
        QApplication.beep()

    def show_digest(self):
        today = _dt.date.today()
        items = [t for t in self.tasks if not t.done and t.due is not None and t.due.date() == today]
        overdue = sum(1 for t in self.tasks if not t.done and t.due is not None and t.due.date() < today)
        if not items and not overdue:
            return
        model.sort_active(items)
        lines = []
        for t in items[:4]:
            lines.append("• " + t.title + ("   " + t.due.strftime("%H:%M") if t.has_time else ""))
        if len(items) > 4:
            lines.append(T("toast.more", n=len(items) - 4))
        if overdue:
            lines.append(T("toast.overdue", n=overdue))
        title = T("toast.tasks.none") if not items else (T("toast.tasks.1") if len(items) == 1
                                                         else T("toast.tasks.n", n=len(items)))
        from .ui import greeting
        toast = Toast(self, greeting().upper(), title, "\n".join(lines), cur().accent, 20000)
        toast.add_button(T("toast.open"), True, self.show_main)
        toast.clicked = self.show_main
        self.show_toast(toast)

    def show_tips(self):
        toast = Toast(self, T("toast.tips"), T("tips.title"), T("tips.body"), cur().accent, 0, width=430)
        toast.add_button(T("toast.gotit"), True, None)
        self.show_toast(toast)

    def show_toast(self, t):
        t.measure()
        self.toasts.append(t)
        while len(self.toasts) > 4:
            self.toasts[0].close()
        self.layout_toasts()
        t.show()

    def toast_closed(self, t):
        if t in self.toasts:
            self.toasts.remove(t)
        self.layout_toasts()

    def layout_toasts(self):
        wa = QGuiApplication.primaryScreen().availableGeometry()
        y = wa.bottom() - 16 + SHADOW
        for t in reversed(self.toasts):
            y -= t.height() - 2 * SHADOW
            t.move(wa.right() - t.width() - 16 + SHADOW, y - SHADOW)
            y -= 10

    def quick_added(self, text):
        t = self.add_from_text(text, True)
        if t is None:
            return
        tid = t.id
        toast = Toast(self, T("toast.added"), t.title, self.describe(t), cur().success, 3500)
        toast.add_button(T("snack.undo"), False, lambda: self.remove_by_id(tid))
        toast.add_button(T("toast.open"), False, lambda: self.reveal(tid))
        self.show_toast(toast)

    # ---- windows ------------------------------------------------------------------------------
    def show_main(self):
        m = self.main
        if m.isMinimized():
            m.showNormal()
        if not m.isVisible():
            m.show()
            if self.cfg.mode == 2:
                set_desktop_owner(m, True)
        mac_activate()
        m.raise_()
        m.activateWindow()
        m.focus_input()

    def reveal(self, tid):
        self.show_main()
        self.main.reveal_task(tid)

    def complete_id(self, tid):
        t = self.find(tid)
        if t is not None and not t.done:
            self.toggle(t)

    def show_quick_add(self):
        if self.quick is not None and self.quick.isVisible():
            self.quick.grab_focus()
            return
        self.quick = QuickAddWindow(self)
        self.quick.setAttribute(Qt.WA_DeleteOnClose)
        self.quick.destroyed.connect(lambda: setattr(self, "quick", None))
        self.quick.show()

    def apply_mode(self, show=True):
        m = self.main
        mode = self.cfg.mode
        was = m.isVisible()
        m.setWindowFlag(Qt.WindowStaysOnTopHint, mode == 1)
        m.setWindowFlag(Qt.WindowStaysOnBottomHint, mode == 2)
        if show and was:
            m.show()
        if IS_WIN:
            set_desktop_owner(m, mode == 2)
        m.update()

    def set_mode(self, mode):
        self.cfg.mode = mode
        self.apply_mode()
        self.cfg.save()
        if mode != 2:
            self.main.raise_()
            self.main.activateWindow()

    def set_opacity(self, pct):
        self.cfg.opacity = pct
        self.main.setWindowOpacity(pct / 100.0)
        self.cfg.save()

    def set_lead(self, v):
        self.cfg.lead = v
        self.cfg.save()

    def choose_data_dir(self, parent=None):
        path = QFileDialog.getExistingDirectory(parent or self.main, T("dlg.datadir"), store.data_dir())
        if not path:
            return
        self.flush_save()
        if not os.path.exists(os.path.join(path, "tasks.tsv")):
            # carry the current tasks, tags and settings over to the new folder
            store.set_data_dir(path)
            store.save(self.tasks)
            store.save_tags(self.tag_defs)
            self.cfg.save()
        else:
            store.set_data_dir(path)
            self.tasks = store.load()
            self.tag_defs = store.load_tags()
        self.last_sig = store.mtime()
        self.sync_tags()
        self.main.refresh_all()
        self.update_tray()
        self.changed.emit()
        QMessageBox.information(parent or self.main, T("app.name"), T("dlg.datadir.done", path=store.data_dir()))

    # ---- menus -------------------------------------------------------------------------------------
    def build_more_menu(self, parent):
        m = style_menu(QMenu(parent))
        menu_add(m, T("m.minimize"), self.main.minimize_window)
        m.addSeparator()
        for i in range(3):
            menu_add(m, T("m.mode.%d" % i), lambda i=i: self.set_mode(i), self.cfg.mode == i)
        m.addSeparator()
        op = sub_menu(m, T("m.opacity"))
        for v in (100, 95, 90, 85, 80, 70):
            menu_add(op, "%d%%" % v, lambda v=v: self.set_opacity(v), self.cfg.opacity == v)
        th = sub_menu(m, T("m.theme"))
        for i in range(3):
            menu_add(th, T("m.theme.%d" % i), lambda i=i: self.set_theme_mode(i), self.cfg.theme == i)
        rem = sub_menu(m, T("m.remind"))
        for v in (0, 5, 10, 15, 30):
            menu_add(rem, T("m.remind.0") if v == 0 else T("m.remind.n", n=v), lambda v=v: self.set_lead(v),
                     self.cfg.lead == v)
        lang = sub_menu(m, T("m.lang"))
        for code, label in (("en", "English"), ("zh", "中文")):
            menu_add(lang, label, lambda c=code: self.set_language(c), i18n.LANG["code"] == code)
        m.addSeparator()
        menu_add(m, T("m.sync"), lambda: self.show_sync(parent))
        menu_add(m, T("m.clear"), self.clear_completed)
        menu_add(m, T("m.datadir"), lambda: self.choose_data_dir(parent))
        self.add_autostart(m)
        menu_add(m, T("m.tips"), self.show_tips)
        extra = self.hooks.get("menu_extra")
        if extra:
            m.addSeparator()
            extra(m)
        m.addSeparator()
        self.add_exit_items(m)
        try:
            from desktopcats.config import VERSION, VERSION_DATE
            m.addSeparator()
            menu_add(m, T("m.version", v=VERSION, d=VERSION_DATE), None, enabled=False)
        except Exception:
            pass
        return m

    def add_autostart(self, m):
        get, toggle = self.hooks.get("autostart_get"), self.hooks.get("autostart_toggle")
        if get and toggle:
            menu_add(m, T("m.autostart"), toggle, get())

    def add_exit_items(self, m):
        hook = self.hooks.get("exit_all")          # returns the "exit everything" function, or None
        exit_all = hook() if hook else None
        if exit_all:
            menu_add(m, T("m.exit.todo"), self.exit)
            menu_add(m, T("m.exit.all"), exit_all)
        else:
            menu_add(m, T("m.exit"), self.exit)

    def make_tray(self):
        if not QSystemTrayIcon.isSystemTrayAvailable() or self.tray is not None:
            return
        self.tray = QSystemTrayIcon(self.icon)
        menu = style_menu(QMenu())
        self.tray_menu = menu
        menu.aboutToShow.connect(self.fill_tray_menu)
        self.fill_tray_menu()
        self.tray.setContextMenu(menu)
        self.tray.activated.connect(lambda r: self.show_main() if r == QSystemTrayIcon.Trigger else None)
        self.tray.show()
        self.update_tray()

    def drop_tray(self):
        if self.tray is not None:
            self.tray.hide()
            self.tray.deleteLater()
            self.tray = None

    def fill_tray_menu(self):
        m = self.tray_menu
        m.clear()
        m.setStyleSheet(cur().menu_qss())
        menu_add(m, T("m.open"), self.show_main)
        menu_add(m, T("m.quick") + ("    Ctrl+Alt+T" if self.hotkey.ok else ""), self.show_quick_add)
        m.addSeparator()
        extra = self.hooks.get("menu_extra")
        if extra:
            extra(m)
            m.addSeparator()
        self.add_autostart(m)
        menu_add(m, T("m.tips"), self.show_tips)
        m.addSeparator()
        self.add_exit_items(m)

    def show_sync(self, parent=None):
        from .sync_ui import SyncDialog
        dlg = getattr(self, "sync_dlg", None)
        try:
            if dlg is not None and dlg.isVisible():
                dlg.raise_()
                dlg.activateWindow()
                return
        except RuntimeError:                     # closed earlier (the window deletes itself on close)
            pass
        self.sync_dlg = dlg = SyncDialog(self, parent or self.main)
        dlg.destroyed.connect(lambda *_: setattr(self, "sync_dlg", None) if self.sync_dlg is dlg else None)
        dlg.show()

    def shared_toast(self, kind, who, title, list_name):
        """Without the cats: a small toast when someone else adds / finishes a shared task."""
        head = T("exp.by.done", who=who) if kind == "done" else T("exp.by.add", who=who)
        toast = Toast(self, list_name.upper(), title, head, cur().success if kind == "done" else cur().accent, 6000)
        toast.clicked = self.show_main
        self.show_toast(toast)

    def share_task(self, t, lid):
        self.sync.assign(t, lid)
        self.main.view.show_snack(T("snack.shared", name=self.sync.list_name(lid)) if lid else T("snack.unshared"))

    # ---- integration helpers (used by the cats) -----------------------------------------------------
    def snapshot(self):
        return [t.as_dict() for t in self.tasks]

    # ---- shutdown -----------------------------------------------------------------------------------
    def exit(self):
        if self.exiting:
            return
        self.exiting = True
        self.save_bounds()
        self.flush_save()
        for tm in (self.tick_timer, self.watch_timer, self.bounds_timer):
            tm.stop()
        self.hotkey.dispose()
        self.sync.stop()
        for t in list(self.toasts):
            t.close()
        if self.quick is not None:
            self.quick.close()
        self.main.close()
        self.main.deleteLater()
        self.drop_tray()
        cb = self.hooks.get("on_exit")
        if cb:
            cb()
