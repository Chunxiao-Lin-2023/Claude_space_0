# -*- coding: utf-8 -*-
"""OS integration: autostart, macOS/Win32 helpers, window scanning, fullscreen detection,
battery/CPU/network, message notifications (Windows toasts / taskbar flashes, macOS Dock badges),
weather (Open-Meteo), public holidays (Nager.Date), calendar (ICS) and the background worker."""

import ctypes
import datetime
import glob
import json
import os
import queue
import re
import shutil
import socket
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
import urllib.parse
import urllib.request

from PySide6.QtCore import QAbstractNativeEventFilter, QCoreApplication
from PySide6.QtGui import QGuiApplication
from PySide6.QtWidgets import QWidget

from .config import DATA_DIR, IS_MAC, IS_WIN, MSG_APPS

OWN_PID = os.getpid()


# ==========================================================================
# Autostart
# ==========================================================================
def launch_args():
    if getattr(sys, "frozen", False):
        return [sys.executable]
    exe = sys.executable
    if IS_WIN:
        pyw = os.path.join(os.path.dirname(exe), "pythonw.exe")
        if os.path.exists(pyw):
            exe = pyw
    return [exe, os.path.abspath(sys.argv[0])]


def refresh_autostart():
    """(7.8) The installed program (MeowCoo.exe / MeowCoo.app) takes over 开机自启动 from a run.bat copy: if it is
    on, point it at this program."""
    if not getattr(sys, "frozen", False):
        return
    try:
        if autostart_enabled():
            set_autostart(True)
    except Exception as ex:
        print("autostart refresh:", ex, file=sys.stderr)


RUN_KEY = r"Software\Microsoft\Windows\CurrentVersion\Run"
MAC_AGENT = os.path.expanduser("~/Library/LaunchAgents/com.desktopcats.agent.plist")
XDG_AUTOSTART = os.path.expanduser("~/.config/autostart/desktop-cats.desktop")


def autostart_enabled():
    if IS_WIN:
        import winreg
        try:
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_KEY) as k:
                winreg.QueryValueEx(k, "DesktopCats")
                return True
        except OSError:
            return False
    return os.path.exists(MAC_AGENT if IS_MAC else XDG_AUTOSTART)


def set_autostart(on):
    args = launch_args()
    if IS_WIN:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_KEY, 0, winreg.KEY_SET_VALUE) as k:
            if on:
                winreg.SetValueEx(k, "DesktopCats", 0, winreg.REG_SZ, " ".join('"%s"' % a for a in args))
            else:
                try:
                    winreg.DeleteValue(k, "DesktopCats")
                except OSError:
                    pass
        return
    path = MAC_AGENT if IS_MAC else XDG_AUTOSTART
    if not on:
        if os.path.exists(path):
            os.remove(path)
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if IS_MAC:
        items = "".join("<string>%s</string>" % a.replace("&", "&amp;").replace("<", "&lt;") for a in args)
        body = ('<?xml version="1.0" encoding="UTF-8"?>\n'
                '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" '
                '"http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n'
                '<plist version="1.0"><dict><key>Label</key><string>com.desktopcats.agent</string>'
                '<key>ProgramArguments</key><array>%s</array><key>RunAtLoad</key><true/>'
                '</dict></plist>\n' % items)
    else:
        body = ("[Desktop Entry]\nType=Application\nName=MeowCoo\nExec=%s\n"
                "X-GNOME-Autostart-enabled=true\n" % " ".join('"%s"' % a for a in args))
    with open(path, "w", encoding="utf-8") as f:
        f.write(body)


# ==========================================================================
# macOS: Objective-C runtime + CoreGraphics through ctypes (no extra packages)
# ==========================================================================
_OBJC = None


def _objc():
    global _OBJC
    if _OBJC is None:
        import ctypes.util
        lib = ctypes.cdll.LoadLibrary(ctypes.util.find_library("objc"))
        lib.objc_getClass.restype = ctypes.c_void_p
        lib.objc_getClass.argtypes = [ctypes.c_char_p]
        lib.sel_registerName.restype = ctypes.c_void_p
        lib.sel_registerName.argtypes = [ctypes.c_char_p]
        _OBJC = lib
    return _OBJC


def _msg(obj, sel, *args, restype=ctypes.c_void_p, argtypes=()):
    lib = _objc()
    proto = ctypes.CFUNCTYPE(restype, ctypes.c_void_p, ctypes.c_void_p, *argtypes)
    fn = ctypes.cast(lib.objc_msgSend, proto)
    return fn(obj, lib.sel_registerName(sel.encode()), *args)


def _ns_app():
    return _msg(_objc().objc_getClass(b"NSApplication"), "sharedApplication")


def mac_hide_dock_icon():
    if not IS_MAC:
        return
    try:
        _msg(_ns_app(), "setActivationPolicy:", 1, restype=ctypes.c_bool, argtypes=(ctypes.c_long,))
    except Exception as ex:
        print("dock icon:", ex, file=sys.stderr)


def mac_activate():
    if not IS_MAC:
        return
    try:
        _msg(_ns_app(), "activateIgnoringOtherApps:", True, restype=None, argtypes=(ctypes.c_bool,))
    except Exception:
        pass


def mac_window_setup(widget):
    """Show on every Space (and over full-screen apps), never hide on deactivate."""
    if not IS_MAC:
        return
    try:
        win = _msg(int(widget.winId()), "window")
        if win:
            _msg(win, "setCollectionBehavior:", (1 << 0) | (1 << 4) | (1 << 6) | (1 << 8),
                 restype=None, argtypes=(ctypes.c_ulong,))
            _msg(win, "setHidesOnDeactivate:", False, restype=None, argtypes=(ctypes.c_bool,))
    except Exception as ex:
        print("mac window:", ex, file=sys.stderr)


def _mac_front_app_name():
    try:
        ws = _msg(_objc().objc_getClass(b"NSWorkspace"), "sharedWorkspace")
        app = _msg(ws, "frontmostApplication")
        name = _msg(app, "localizedName")
        s = _msg(name, "UTF8String", restype=ctypes.c_char_p)
        return (s or b"").decode("utf-8", "ignore")
    except Exception:
        return ""


_CG = None


def _cg():
    global _CG
    if _CG is None:
        import ctypes.util
        cg = ctypes.cdll.LoadLibrary(ctypes.util.find_library("CoreGraphics"))
        cf = ctypes.cdll.LoadLibrary(ctypes.util.find_library("CoreFoundation"))
        vp = ctypes.c_void_p
        cg.CGWindowListCopyWindowInfo.restype = vp
        cg.CGWindowListCopyWindowInfo.argtypes = [ctypes.c_uint32, ctypes.c_uint32]
        cf.CFArrayGetCount.restype = ctypes.c_long
        cf.CFArrayGetCount.argtypes = [vp]
        cf.CFArrayGetValueAtIndex.restype = vp
        cf.CFArrayGetValueAtIndex.argtypes = [vp, ctypes.c_long]
        cf.CFDictionaryGetValue.restype = vp
        cf.CFDictionaryGetValue.argtypes = [vp, vp]
        cf.CFStringCreateWithCString.restype = vp
        cf.CFStringCreateWithCString.argtypes = [vp, ctypes.c_char_p, ctypes.c_uint32]
        cf.CFNumberGetValue.restype = ctypes.c_bool
        cf.CFNumberGetValue.argtypes = [vp, ctypes.c_int, vp]
        cf.CFRelease.argtypes = [vp]

        class CGRect(ctypes.Structure):
            _fields_ = [("x", ctypes.c_double), ("y", ctypes.c_double),
                        ("w", ctypes.c_double), ("h", ctypes.c_double)]
        cg.CGRectMakeWithDictionaryRepresentation.restype = ctypes.c_bool
        cg.CGRectMakeWithDictionaryRepresentation.argtypes = [vp, ctypes.POINTER(CGRect)]
        keys = {k: cf.CFStringCreateWithCString(None, k.encode(), 0x08000100)
                for k in ("kCGWindowBounds", "kCGWindowLayer", "kCGWindowOwnerPID", "kCGWindowNumber")}
        _CG = (cg, cf, CGRect, keys)
    return _CG


def _mac_windows():
    """On-screen windows front-to-back: (id, pid, layer, left, top, right, bottom) in points."""
    cg, cf, CGRect, K = _cg()
    arr = cg.CGWindowListCopyWindowInfo((1 << 0) | (1 << 4), 0)
    out = []
    if not arr:
        return out
    try:
        for i in range(cf.CFArrayGetCount(arr)):
            d = cf.CFArrayGetValueAtIndex(arr, i)
            vals = {}
            for k in ("kCGWindowLayer", "kCGWindowOwnerPID", "kCGWindowNumber"):
                num = cf.CFDictionaryGetValue(d, K[k])
                v = ctypes.c_int(0)
                if num:
                    cf.CFNumberGetValue(num, 9, ctypes.byref(v))
                vals[k] = v.value
            r = CGRect()
            b = cf.CFDictionaryGetValue(d, K["kCGWindowBounds"])
            if not b or not cg.CGRectMakeWithDictionaryRepresentation(b, ctypes.byref(r)):
                continue
            out.append((vals["kCGWindowNumber"], vals["kCGWindowOwnerPID"], vals["kCGWindowLayer"],
                        r.x, r.y, r.x + r.w, r.y + r.h))
    finally:
        cf.CFRelease(arr)
    return out


# ==========================================================================
# Win32
# ==========================================================================
if IS_WIN:
    from ctypes import wintypes

    _u32 = ctypes.windll.user32
    _k32 = ctypes.windll.kernel32
    try:
        _dwm = ctypes.windll.dwmapi
        _dwm.DwmGetWindowAttribute.argtypes = [wintypes.HWND, wintypes.DWORD, ctypes.c_void_p, wintypes.DWORD]
    except Exception:
        _dwm = None

    class _MONITORINFO(ctypes.Structure):
        _fields_ = [("cbSize", wintypes.DWORD), ("rcMonitor", wintypes.RECT),
                    ("rcWork", wintypes.RECT), ("dwFlags", wintypes.DWORD)]

    class _POWER(ctypes.Structure):
        _fields_ = [("ACLineStatus", ctypes.c_ubyte), ("BatteryFlag", ctypes.c_ubyte),
                    ("BatteryLifePercent", ctypes.c_ubyte), ("SystemStatusFlag", ctypes.c_ubyte),
                    ("BatteryLifeTime", wintypes.DWORD), ("BatteryFullLifeTime", wintypes.DWORD)]

    _EnumProc = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    _u32.EnumWindows.argtypes = [_EnumProc, wintypes.LPARAM]
    _u32.GetForegroundWindow.restype = wintypes.HWND
    _u32.IsWindowVisible.argtypes = [wintypes.HWND]
    _u32.IsIconic.argtypes = [wintypes.HWND]
    _u32.GetWindowRect.argtypes = [wintypes.HWND, ctypes.POINTER(wintypes.RECT)]
    _u32.GetWindowThreadProcessId.argtypes = [wintypes.HWND, ctypes.POINTER(wintypes.DWORD)]
    _u32.GetClassNameW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
    _u32.GetWindowTextLengthW.argtypes = [wintypes.HWND]
    _u32.GetWindowLongW.argtypes = [wintypes.HWND, ctypes.c_int]
    _u32.MonitorFromWindow.argtypes = [wintypes.HWND, wintypes.DWORD]
    _u32.MonitorFromWindow.restype = wintypes.HANDLE
    _u32.GetMonitorInfoW.argtypes = [wintypes.HANDLE, ctypes.POINTER(_MONITORINFO)]
    _k32.OpenProcess.restype = wintypes.HANDLE
    _k32.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
    _k32.QueryFullProcessImageNameW.argtypes = [wintypes.HANDLE, wintypes.DWORD, wintypes.LPWSTR,
                                                ctypes.POINTER(wintypes.DWORD)]
    _k32.CloseHandle.argtypes = [wintypes.HANDLE]

    _SHELL = {"Progman", "WorkerW", "Shell_TrayWnd", "Shell_SecondaryTrayWnd",
              "Windows.UI.Core.CoreWindow", "NotifyIconOverflowWindow"}

    def _cls(hwnd):
        buf = ctypes.create_unicode_buffer(128)
        _u32.GetClassNameW(hwnd, buf, 128)
        return buf.value

    def _pid(hwnd):
        pid = wintypes.DWORD()
        _u32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
        return pid.value

    def _rect(hwnd):
        r = wintypes.RECT()
        if _dwm is None or _dwm.DwmGetWindowAttribute(hwnd, 9, ctypes.byref(r), ctypes.sizeof(r)) != 0:
            _u32.GetWindowRect(hwnd, ctypes.byref(r))
        return r.left, r.top, r.right, r.bottom

    def _win_windows():
        out = []

        def cb(hwnd, _):
            try:
                if not _u32.IsWindowVisible(hwnd) or _u32.IsIconic(hwnd):
                    return True
                if _cls(hwnd) in _SHELL:
                    return True
                if _dwm is not None:
                    cloaked = wintypes.DWORD()
                    _dwm.DwmGetWindowAttribute(hwnd, 14, ctypes.byref(cloaked), 4)
                    if cloaked.value:
                        return True
                ex = _u32.GetWindowLongW(hwnd, -20)
                own = _pid(hwnd) == OWN_PID
                tool = bool(ex & 0x80)
                titled = _u32.GetWindowTextLengthW(hwnd) > 0
                l, t, r, b = _rect(hwnd)
                if r - l > 0 and b - t > 0:
                    out.append((int(hwnd or 0), own, tool, titled, l, t, r, b))
            except Exception:
                pass
            return True
        _u32.EnumWindows(_EnumProc(cb), 0)
        return out

    def _proc_name(pid):
        h = _k32.OpenProcess(0x1000, False, pid)
        if not h:
            return ""
        try:
            buf = ctypes.create_unicode_buffer(512)
            n = wintypes.DWORD(512)
            if _k32.QueryFullProcessImageNameW(h, 0, buf, ctypes.byref(n)):
                return os.path.basename(buf.value)
        finally:
            _k32.CloseHandle(h)
        return ""

    class _FT(ctypes.Structure):
        _fields_ = [("lo", wintypes.DWORD), ("hi", wintypes.DWORD)]


def native_to_logical(x, y):
    """Win32 rects are physical pixels; Qt keeps each screen's origin and scales its size."""
    for s in QGuiApplication.screens():
        g = s.geometry()
        dpr = s.devicePixelRatio()
        if g.x() <= x < g.x() + g.width() * dpr and g.y() <= y < g.y() + g.height() * dpr:
            return g.x() + (x - g.x()) / dpr, g.y() + (y - g.y()) / dpr
    s = QGuiApplication.primaryScreen()
    dpr = s.devicePixelRatio() if s else 1.0
    return x / dpr, y / dpr


# ==========================================================================
# Window tops as platforms, fullscreen detection, foreground app
# ==========================================================================
def _visible_tops(wins, min_w):
    """wins: front-to-back [(id, candidate, l, t, r, b)]; returns visible top-edge segments."""
    plats, above = [], []
    for wid, cand, l, t, r, b in wins:
        if cand and r - l >= min_w:
            segs = [(l, r)]
            for al, at, ar, ab in above:
                if at <= t + 1 < ab:
                    nxt = []
                    for sl, sr in segs:
                        if ar <= sl or al >= sr:
                            nxt.append((sl, sr))
                        else:
                            if al > sl:
                                nxt.append((sl, al))
                            if ar < sr:
                                nxt.append((ar, sr))
                    segs = nxt
            for i, (sl, sr) in enumerate(segs):
                if sr - sl >= min_w:
                    plats.append({"id": (wid, i), "wid": wid, "left": sl, "right": sr, "top": t})
        above.append((l, t, r, b))
    return plats


def scan_platforms(min_w=140):
    """Top edges of other apps' windows that a cat could sit on (logical coordinates)."""
    try:
        if IS_WIN:
            wins = []
            for hwnd, own, tool, titled, l, t, r, b in _win_windows():
                if own:
                    continue
                x0, y0 = native_to_logical(l, t)
                x1, _ = native_to_logical(r - 1, t)
                _, y1 = native_to_logical(l, b - 1)
                wins.append((hwnd, titled and not tool, x0, y0, x1, y1))
            return _visible_tops(wins, min_w)
        if IS_MAC:
            wins = [(wid, layer == 0, l, t, r, b) for wid, pid, layer, l, t, r, b in _mac_windows()
                    if pid != OWN_PID and layer < 25]
            return _visible_tops(wins, min_w)
    except Exception as ex:
        print("scan windows:", ex, file=sys.stderr)
    return []


def foreground_app():
    try:
        if IS_WIN:
            return _proc_name(_pid(_u32.GetForegroundWindow()))
        if IS_MAC:
            return _mac_front_app_name()
    except Exception:
        pass
    return ""


def fullscreen_active():
    """True when another app's window covers a whole monitor (presentations, video, games)."""
    try:
        if IS_WIN:
            hwnd = _u32.GetForegroundWindow()
            if not hwnd or _cls(hwnd) in _SHELL or _pid(hwnd) == OWN_PID:
                return False
            l, t, r, b = _rect(hwnd)
            mi = _MONITORINFO()
            mi.cbSize = ctypes.sizeof(mi)
            if not _u32.GetMonitorInfoW(_u32.MonitorFromWindow(hwnd, 2), ctypes.byref(mi)):
                return False
            m = mi.rcMonitor
            return l <= m.left and t <= m.top and r >= m.right and b >= m.bottom
        if IS_MAC:
            screens = [s.geometry() for s in QGuiApplication.screens()]
            for wid, pid, layer, l, t, r, b in _mac_windows():
                if pid == OWN_PID or layer != 0:
                    continue
                for g in screens:
                    if (abs(l - g.x()) < 2 and abs(t - g.y()) < 2 and abs(r - (g.x() + g.width())) < 2
                            and abs(b - (g.y() + g.height())) < 2):
                        return True
    except Exception:
        pass
    return False


# ==========================================================================
# Battery / CPU / network / processes
# ==========================================================================
def battery_status():
    """(percent, plugged_in) or None when there is no battery."""
    try:
        if IS_WIN:
            s = _POWER()
            if not _k32.GetSystemPowerStatus(ctypes.byref(s)) or s.BatteryFlag & 128 or s.BatteryLifePercent > 100:
                return None
            return int(s.BatteryLifePercent), s.ACLineStatus == 1
        if IS_MAC:
            out = subprocess.run(["pmset", "-g", "batt"], capture_output=True, text=True, timeout=5).stdout
            m = re.search(r"(\d+)%", out)
            if not m:
                return None
            return int(m.group(1)), "AC Power" in out.splitlines()[0]
        for bat in glob.glob("/sys/class/power_supply/BAT*"):
            with open(os.path.join(bat, "capacity")) as f:
                pct = int(f.read().strip())
            with open(os.path.join(bat, "status")) as f:
                st = f.read().strip()
            return pct, st != "Discharging"
    except Exception:
        pass
    return None


class CpuMeter:
    def __init__(self):
        self.prev = None

    def read(self):
        try:
            if IS_WIN:
                idle, kern, user = _FT(), _FT(), _FT()
                _k32.GetSystemTimes(ctypes.byref(idle), ctypes.byref(kern), ctypes.byref(user))
                v = [(x.hi << 32) | x.lo for x in (idle, kern, user)]
                if self.prev is None:
                    self.prev = v
                    return None
                di, dk, du = (a - b for a, b in zip(v, self.prev))
                self.prev = v
                total = dk + du
                return max(0.0, min(100.0, 100.0 * (1 - di / total))) if total > 0 else None
            return min(100.0, os.getloadavg()[0] / (os.cpu_count() or 1) * 100)
        except Exception:
            return None


def net_online():
    for ip in ("1.1.1.1", "223.5.5.5", "8.8.8.8"):
        try:
            socket.create_connection((ip, 53), 1.5).close()
            return True
        except OSError:
            continue
    return False


def process_names():
    try:
        if IS_WIN:
            out = subprocess.run(["tasklist", "/FO", "CSV", "/NH"], capture_output=True, text=True,
                                 timeout=10, creationflags=0x08000000).stdout
            return {line.split('","')[0].strip('"').lower() for line in out.splitlines() if line}
        out = subprocess.run(["ps", "-axco", "command"] if IS_MAC else ["ps", "-eo", "comm"],
                             capture_output=True, text=True, timeout=10).stdout
        return {line.strip().lower() for line in out.splitlines()[1:] if line.strip()}
    except Exception:
        return set()


# ==========================================================================
# Calendar (.ics)
# ==========================================================================
def fetch_text(src, timeout=15):
    if re.match(r"^(https?|webcal)://", src, re.I):
        url = re.sub(r"^webcal://", "https://", src, flags=re.I)
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return r.read().decode("utf-8", "replace")
    with open(os.path.expanduser(src), encoding="utf-8", errors="replace") as f:
        return f.read()


def parse_ics(text, horizon_h=36):
    """Upcoming single events -> [(key, start_local_naive, summary)]. RRULEs are not expanded."""
    lines, out = [], []
    for raw in text.splitlines():
        if raw[:1] in (" ", "\t") and lines:
            lines[-1] += raw[1:]
        else:
            lines.append(raw)
    ev = None
    now = datetime.datetime.now()
    for ln in lines:
        if ln == "BEGIN:VEVENT":
            ev = {}
        elif ln == "END:VEVENT" and ev is not None:
            st = ev.get("start")
            if st and now - datetime.timedelta(hours=1) <= st <= now + datetime.timedelta(hours=horizon_h):
                out.append(("%s@%s" % (ev.get("uid", ev.get("summary", "")), st.isoformat()), st,
                            ev.get("summary", "日程")))
            ev = None
        elif ev is not None and ":" in ln:
            head, val = ln.split(":", 1)
            name = head.split(";")[0].upper()
            if name == "SUMMARY":
                ev["summary"] = val.replace("\\,", ",").replace("\\n", " ").strip()
            elif name == "UID":
                ev["uid"] = val.strip()
            elif name == "DTSTART":
                ev["start"] = _ics_time(head, val.strip())
    return out


def _ics_time(head, val):
    try:
        if "VALUE=DATE" in head.upper() and "T" not in val:
            return None
        dt = datetime.datetime.strptime(val[:15], "%Y%m%dT%H%M%S")
        if val.endswith("Z"):
            return dt.replace(tzinfo=datetime.timezone.utc).astimezone().replace(tzinfo=None)
        m = re.search(r"TZID=([^;:]+)", head)
        if m:
            try:
                from zoneinfo import ZoneInfo
                return dt.replace(tzinfo=ZoneInfo(m.group(1))).astimezone().replace(tzinfo=None)
            except Exception:
                pass
        return dt
    except Exception:
        return None


# ==========================================================================
# HTTP helper
# ==========================================================================
UA = "MeowCoo/6 (+desktop pet)"


def get_json(url, timeout=12):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


# ==========================================================================
# Message notifications
# ==========================================================================
def classify_app(text):
    """Map an app id / process name / window title to a MSG_APPS key (or None)."""
    t = (text or "").lower()
    for key, (_, words) in MSG_APPS.items():
        for w in words:
            w = w.lower()
            if key == "qq" and w == "qq":
                if re.search(r"(^|[^a-z])qq([^a-z]|$)", t):
                    return key
                continue
            if key == "mail" and w == "mail":
                if t in ("mail", "mail.app"):
                    return key
                continue
            if w in t:
                return key
    return None


TOAST_DB = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "Windows", "Notifications",
                        "wpndatabase.db")


class ToastWatcher:
    """Windows 10/11 keeps every toast in a SQLite file; new rows = new notifications.
    Works for Teams, Outlook, Mail, Slack, Telegram... (anything that shows Windows toasts)."""

    def __init__(self):
        self.last_id = None
        self.error = ""
        self.tmp = None

    def available(self):
        return IS_WIN and os.path.exists(TOAST_DB)

    def _connect(self):
        try:
            con = sqlite3.connect("file:%s?mode=ro" % urllib.request.pathname2url(TOAST_DB), uri=True, timeout=2)
            con.execute("SELECT 1 FROM Notification LIMIT 1")
            return con
        except sqlite3.Error:
            # fall back to reading a snapshot copy (db + wal)
            self.tmp = self.tmp or tempfile.mkdtemp(prefix="dcats_")
            dst = os.path.join(self.tmp, "wpn.db")
            for ext in ("", "-wal"):
                if os.path.exists(TOAST_DB + ext):
                    shutil.copyfile(TOAST_DB + ext, dst + ext)
            return sqlite3.connect(dst, timeout=2)

    def poll(self):
        """-> list of {"app": key, "src": app id, "texts": [...]} for toasts newer than the last poll."""
        out = []
        con = self._connect()
        try:
            if self.last_id is None:
                row = con.execute("SELECT MAX(Id) FROM Notification").fetchone()
                self.last_id = (row and row[0]) or 0
                return out
            rows = con.execute(
                "SELECT n.Id, h.PrimaryId, n.Type, n.Payload FROM Notification n "
                "LEFT JOIN NotificationHandler h ON n.HandlerId = h.RecordId "
                "WHERE n.Id > ? ORDER BY n.Id", (self.last_id,)).fetchall()
        finally:
            con.close()
        for nid, src, typ, payload in rows:
            self.last_id = max(self.last_id, nid)
            if (typ or "").lower() != "toast":
                continue
            if isinstance(payload, bytes):
                payload = payload.decode("utf-8", "replace")
            texts = [html_unescape(t).strip() for t in re.findall(r"<text[^>]*>(.*?)</text>", payload or "", re.S)]
            out.append({"app": classify_app(src), "src": src or "", "texts": [t for t in texts if t]})
        self.error = ""
        return out


def html_unescape(s):
    import html
    return html.unescape(re.sub(r"<[^>]+>", "", s))


if IS_WIN:
    class _FlashFilter(QAbstractNativeEventFilter):
        """Receives HSHELL_FLASH (a taskbar button starts flashing) through a shell hook window."""

        def __init__(self, msg_id, cb):
            super().__init__()
            self.msg_id, self.cb = msg_id, cb

        def nativeEventFilter(self, etype, message):
            try:
                if bytes(etype) == b"windows_generic_MSG":
                    msg = wintypes.MSG.from_address(int(message))
                    if msg.message == self.msg_id and msg.wParam == 0x8006:
                        self.cb(int(msg.lParam or 0))
            except Exception:
                pass
            return False, 0


class FlashHook:
    """Windows: notice when another app flashes its taskbar button (WeChat, QQ, Teams...)."""

    def __init__(self, cb):
        self.ok = False
        self.widget = self.filter = None
        if not IS_WIN:
            return
        try:
            self.widget = QWidget()
            self.widget.setWindowTitle("DesktopCatsShellHook")
            hwnd = int(self.widget.winId())
            _u32.RegisterWindowMessageW.restype = wintypes.UINT
            msg_id = _u32.RegisterWindowMessageW("SHELLHOOK")
            _u32.RegisterShellHookWindow.argtypes = [wintypes.HWND]

            def on_flash(h):
                try:
                    if not h or _pid(h) == OWN_PID:
                        return
                    n = _u32.GetWindowTextLengthW(h)
                    buf = ctypes.create_unicode_buffer(n + 1)
                    _u32.GetWindowTextW(h, buf, n + 1)
                    cb(_proc_name(_pid(h)), buf.value)
                except Exception:
                    pass
            self.filter = _FlashFilter(msg_id, on_flash)
            QCoreApplication.instance().installNativeEventFilter(self.filter)
            self.ok = bool(_u32.RegisterShellHookWindow(hwnd))
        except Exception as ex:
            print("flash hook:", ex, file=sys.stderr)

    def stop(self):
        try:
            if self.filter is not None:
                QCoreApplication.instance().removeNativeEventFilter(self.filter)
            if self.widget is not None:
                if self.ok:
                    _u32.DeregisterShellHookWindow(wintypes.HWND(int(self.widget.winId())))
                self.widget.deleteLater()
        except Exception:
            pass
        self.filter = self.widget = None
        self.ok = False


MAC_APP_NAMES = {
    "teams": ["Microsoft Teams", "Microsoft Teams (work or school)", "Microsoft Teams classic"],
    "outlook": ["Microsoft Outlook"], "mail": ["Mail", "邮件"], "wechat": ["WeChat", "微信"], "qq": ["QQ"],
    "slack": ["Slack"], "telegram": ["Telegram"], "discord": ["Discord"], "dingtalk": ["DingTalk", "钉钉"],
    "feishu": ["Lark", "Feishu", "飞书"], "whatsapp": ["WhatsApp"], "zoom": ["zoom.us"],
    "messages": ["Messages", "信息"],
}


def mac_badges(keys):
    """macOS: Dock badge text of running apps -> {key: label}."""
    out = {}
    for key in keys:
        for name in MAC_APP_NAMES.get(key, []):
            try:
                r = subprocess.run(["lsappinfo", "info", "-only", "StatusLabel", name],
                                   capture_output=True, text=True, timeout=3).stdout
            except Exception:
                continue
            m = re.search(r'"label"\s*=\s*"([^"]*)"', r)
            if m is not None:
                out[key] = m.group(1)
                break
            if r.strip():
                out[key] = ""
                break
    return out


def badge_count(label):
    m = re.search(r"\d+", label or "")
    if m:
        return int(m.group(0))
    return 1 if (label or "").strip() else 0


# ==========================================================================
# Weather (Open-Meteo, no key) and holidays (Nager.Date, no key)
# ==========================================================================
WMO = {0: ("晴", "clear"), 1: ("晴间多云", "clear"), 2: ("多云", "cloudy"), 3: ("阴", "cloudy"),
       45: ("有雾", "fog"), 48: ("有雾", "fog"), 51: ("毛毛雨", "rain"), 53: ("毛毛雨", "rain"),
       55: ("毛毛雨", "rain"), 56: ("冻毛毛雨", "rain"), 57: ("冻毛毛雨", "rain"), 61: ("小雨", "rain"),
       63: ("中雨", "rain"), 65: ("大雨", "rain"), 66: ("冻雨", "rain"), 67: ("冻雨", "rain"),
       71: ("小雪", "snow"), 73: ("中雪", "snow"), 75: ("大雪", "snow"), 77: ("雪粒", "snow"),
       80: ("阵雨", "rain"), 81: ("阵雨", "rain"), 82: ("强阵雨", "rain"), 85: ("阵雪", "snow"),
       86: ("强阵雪", "snow"), 95: ("雷阵雨", "storm"), 96: ("雷阵雨伴冰雹", "storm"), 99: ("强雷阵雨", "storm")}


def wmo(code):
    return WMO.get(int(code or 0), ("未知", "cloudy"))


def locate(city=""):
    """-> {"lat", "lon", "name", "cc"} from a city name (Open-Meteo geocoding) or the IP address."""
    city = (city or "").strip()
    if city:
        q = urllib.parse.urlencode({"name": city, "count": 1, "language": "zh", "format": "json"})
        data = get_json("https://geocoding-api.open-meteo.com/v1/search?" + q)
        res = (data.get("results") or [None])[0]
        if not res:
            raise RuntimeError("找不到城市“%s”" % city)
        return {"lat": res["latitude"], "lon": res["longitude"], "name": res.get("name", city),
                "cc": res.get("country_code", "")}
    errors = []
    for url, f in (("https://ipapi.co/json/", ("latitude", "longitude", "city", "country_code")),
                   ("https://ipwho.is/", ("latitude", "longitude", "city", "country_code")),
                   ("http://ip-api.com/json/?fields=status,lat,lon,city,countryCode",
                    ("lat", "lon", "city", "countryCode"))):
        try:
            d = get_json(url, 8)
            if d.get(f[0]) is not None:
                return {"lat": float(d[f[0]]), "lon": float(d[f[1]]), "name": d.get(f[2]) or "",
                        "cc": d.get(f[3]) or ""}
        except Exception as ex:
            errors.append(str(ex)[:40])
    raise RuntimeError("无法自动定位（%s），请在设置里填写城市" % "; ".join(errors))


def fetch_weather(loc):
    q = urllib.parse.urlencode({
        "latitude": loc["lat"], "longitude": loc["lon"], "timezone": "auto", "forecast_days": 2,
        "current": "temperature_2m,apparent_temperature,weather_code,precipitation,is_day",
        "hourly": "precipitation_probability,weather_code",
        "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset"})
    d = get_json("https://api.open-meteo.com/v1/forecast?" + q)
    cur, hourly, daily = d.get("current", {}), d.get("hourly", {}), d.get("daily", {})
    now_iso = cur.get("time", "")
    times = hourly.get("time", [])
    idx = next((i for i, t in enumerate(times) if t >= now_iso[:13]), 0)
    soon = list(zip(hourly.get("precipitation_probability", [])[idx:idx + 3],
                    hourly.get("weather_code", [])[idx:idx + 3]))
    return {
        "place": loc.get("name", ""), "cc": loc.get("cc", ""),
        "temp": cur.get("temperature_2m"), "feels": cur.get("apparent_temperature"),
        "code": cur.get("weather_code", 0), "is_day": cur.get("is_day", 1),
        "rain_soon": max([p or 0 for p, c in soon] or [0]),
        "rain_soon_code": next((c for p, c in soon if wmo(c)[1] in ("rain", "storm", "snow")), None),
        "today": {"code": (daily.get("weather_code") or [0])[0],
                  "hi": (daily.get("temperature_2m_max") or [None])[0],
                  "lo": (daily.get("temperature_2m_min") or [None])[0],
                  "rain": (daily.get("precipitation_probability_max") or [0])[0] or 0,
                  "sunrise": (daily.get("sunrise") or [""])[0], "sunset": (daily.get("sunset") or [""])[0]},
        "fetched": time.time(),
    }


def fetch_holidays(year, cc):
    cache = os.path.join(DATA_DIR, "holidays_%d_%s.json" % (year, cc.upper()))
    try:
        if os.path.exists(cache) and time.time() - os.path.getmtime(cache) < 14 * 86400:
            with open(cache, encoding="utf-8") as f:
                return json.load(f)
    except Exception:
        pass
    data = get_json("https://date.nager.at/api/v3/PublicHolidays/%d/%s" % (year, cc.upper()))
    out = [{"date": h["date"], "name": h.get("localName") or h.get("name"), "en": h.get("name"),
            "cc": cc.upper()} for h in data]
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        with open(cache, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False)
    except Exception:
        pass
    return out


# ==========================================================================
# DeskTodo (read-only): %APPDATA%\DeskTodo\tasks.tsv
# ==========================================================================
def todo_default_path():
    """Same place the to-do list saves to (Windows %APPDATA%\\DeskTodo, macOS ~/Library/Application Support/DeskTodo)."""
    try:
        from desktodo import store
        return store.tasks_path()
    except Exception:
        base = os.environ.get("APPDATA") or os.path.join(os.path.expanduser("~"), "AppData", "Roaming")
        return os.path.join(base, "DeskTodo", "tasks.tsv")


def _todo_unesc(s):
    out, i = [], 0
    while i < len(s):
        c = s[i]
        if c == "\\" and i + 1 < len(s):
            i += 1
            n = s[i]
            out.append({"t": "\t", "n": "\n", "r": "\r", "c": ","}.get(n, n))
        else:
            out.append(c)
        i += 1
    return "".join(out)


def _todo_date(s):
    try:
        return datetime.datetime.strptime(s, "%Y-%m-%dT%H:%M:%S")
    except (ValueError, TypeError):
        return None


def read_todo(path):
    """Parse DeskTodo's tasks file (falls back to its .bak). Never writes anything."""
    last_err = None
    for p in (path, path + ".bak"):
        try:
            with open(p, encoding="utf-8-sig") as f:
                lines = f.read().splitlines()
        except OSError as ex:
            last_err = ex
            continue
        if not lines or not lines[0].startswith("DESKTODO"):
            last_err = ValueError("不是待办的数据文件")
            continue
        out = []
        for ln in lines[1:]:
            f = ln.split("\t")
            if len(f) < 12:
                continue
            due = _todo_date(f[2])
            try:
                pri = max(0, min(3, int(f[4])))
            except ValueError:
                pri = 0
            out.append({"id": f[0], "title": _todo_unesc(f[1]).strip(), "due": due,
                        "has_time": f[3] == "1" and due is not None, "priority": pri,
                        "tags": [_todo_unesc(t) for t in f[5].split(",") if t],
                        "repeat": f[6], "done": f[7] == "1", "remind_at": _todo_date(f[10])})
        return out
    raise last_err or FileNotFoundError(path)


def todo_show_window():
    """Ask a running DeskTodo to show its window (it listens on the named event DeskTodo_Show)."""
    if not IS_WIN:
        return False
    try:
        k32 = ctypes.windll.kernel32
        k32.OpenEventW.restype = wintypes.HANDLE
        k32.OpenEventW.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.LPCWSTR]
        h = k32.OpenEventW(0x0002, False, "DeskTodo_Show")      # EVENT_MODIFY_STATE
        if not h:
            return False
        try:
            return bool(k32.SetEvent(h))
        finally:
            k32.CloseHandle(h)
    except Exception:
        return False


# ==========================================================================
# Background worker: system status, calendar, messages, weather, holidays
# ==========================================================================
LOCAL_TASKS = {"msg": 2.5, "todo": 15, "cpu": 8}
NET_TASKS = {"sys": 30, "ics": 1800, "weather": 1800, "holiday": 6 * 3600}     # sys includes an online check


class Background(threading.Thread):
    """Runs periodic checks off the GUI thread. Two instances are used: one for quick local checks and
    one for network fetches, so a slow network never delays message alerts or to-do reminders."""

    def __init__(self, app_q, get_cfg, get_poll, tasks=None):
        super().__init__(daemon=True)
        self.tasks = dict(tasks or LOCAL_TASKS)
        self.q, self.get_cfg, self.get_poll = app_q, get_cfg, get_poll
        self.stop_ev = threading.Event()
        self.next = {}
        self.cpu = CpuMeter()
        self.kick = threading.Event()
        self.toasts = ToastWatcher()
        self.badges = {}
        self.loc = None
        self.loc_key = None
        self.ip_cc = ""
        self.todo_sig = None

    def post(self, kind, data):
        self.q.put((kind, data))

    def refresh(self, *tasks):
        """Config changed: re-run these tasks (or everything) soon."""
        names = [t for t in (tasks or list(self.tasks)) if t in self.tasks]
        if not names:
            return
        for t in names:
            self.next.pop(t, None)
        self.kick.set()

    def run(self):
        base = self.tasks
        while not self.stop_ev.is_set():
            now = time.monotonic()
            for task, interval in base.items():
                if now >= self.next.get(task, 0):
                    retry = None
                    try:
                        retry = getattr(self, "t_" + task)()
                    except Exception as ex:
                        print("background %s:" % task, ex, file=sys.stderr)
                    poll = 1.0 if task in ("weather", "holiday") else self.get_poll()
                    self.next[task] = time.monotonic() + (retry or interval * poll)
            self.kick.wait(0.5)
            self.kick.clear()

    def t_sys(self):
        s = self.get_cfg()["sys"]
        data = {}
        if s.get("battery", True):
            data["battery"] = battery_status()
        if s.get("net", True):
            data["online"] = net_online()
        self.post("sys", data)

    def t_cpu(self):
        if self.get_cfg()["sys"].get("cpu", True):
            v = self.cpu.read()
            if v is not None:
                self.post("cpu", v)

    def t_ics(self):
        src = self.get_cfg().get("ics", "").strip()
        if src:
            try:
                self.post("ics", parse_ics(fetch_text(src)))
            except Exception as ex:
                self.post("ics_error", str(ex)[:80])

    # ---- messages ----------------------------------------------------------------------
    def t_msg(self):
        m = self.get_cfg()["msg"]
        if not m.get("on"):
            self.toasts.last_id = None
            self.badges = {}
            return 5.0
        if IS_WIN and self.toasts.available():
            try:
                for ev in self.toasts.poll():
                    self.post("msg", dict(ev, via="toast"))
            except Exception as ex:
                self.toasts.error = str(ex)[:80]
                return 15.0
        elif IS_MAC:
            keys = list(m.get("apps", []))
            now = mac_badges(keys)
            for key, label in now.items():
                old = badge_count(self.badges.get(key, ""))
                new = badge_count(label)
                if key in self.badges and new > old:
                    self.post("msg", {"app": key, "src": key, "texts": [], "count": new, "via": "badge"})
            self.badges = now
            return 5.0 * self.get_poll()
        return None

    # ---- DeskTodo --------------------------------------------------------------------------
    def t_todo(self):
        t = self.get_cfg()["todo"]
        if getattr(self, "todo_paused", False):      # the to-do list runs in this process and pushes live
            self.todo_sig = None
            return 30.0
        if not t.get("on"):
            self.todo_sig = None
            return 30.0
        path = (t.get("path") or "").strip() or todo_default_path()
        path = os.path.expanduser(path)
        try:
            st = os.stat(path)
            sig = (path, st.st_mtime, st.st_size)
        except OSError:
            if self.todo_sig != ("missing", path):
                self.todo_sig = ("missing", path)
                self.post("todo_error", {"path": path, "error": "找不到 %s（待办还没保存过任务，或者不在这台电脑上）" % path})
            return 30.0
        if sig == self.todo_sig:
            return None
        try:
            tasks = read_todo(path)
        except Exception as ex:
            self.post("todo_error", {"path": path, "error": "读取失败：%s" % str(ex)[:60]})
            return 10.0
        self.todo_sig = sig
        self.post("todo", {"path": path, "tasks": tasks})
        return None

    # ---- weather & holidays ----------------------------------------------------------------
    def _location(self):
        city = self.get_cfg()["weather"].get("city", "").strip()
        if self.loc is None or self.loc_key != city:
            self.loc = locate(city)
            self.loc_key = city
            if not city:
                self.ip_cc = self.loc.get("cc", "")
        return self.loc

    def t_weather(self):
        if not self.get_cfg()["weather"].get("on"):
            return 60.0
        try:
            self.post("weather", fetch_weather(self._location()))
        except Exception as ex:
            self.loc = None
            self.post("weather_error", str(ex)[:90])
            return 300.0
        return None

    def t_holiday(self):
        h = self.get_cfg()["holiday"]
        if not h.get("on"):
            return 300.0
        ccs = [c.strip().upper() for c in re.split(r"[,，\s]+", h.get("countries", "")) if c.strip()]
        if not ccs:
            ccs = ["CN"]
            if not self.ip_cc:
                try:
                    self.ip_cc = locate("").get("cc", "")
                except Exception:
                    pass
            if self.ip_cc and self.ip_cc.upper() != "CN":
                ccs.append(self.ip_cc.upper())
        year = datetime.date.today().year
        out, errors = [], []
        for cc in ccs:
            for y in (year, year + 1):
                try:
                    out += fetch_holidays(y, cc)
                except Exception as ex:
                    errors.append("%s: %s" % (cc, str(ex)[:40]))
        self.post("holidays", {"list": out, "countries": ccs, "error": "; ".join(errors)})
        return 600.0 if errors and not out else None


def new_queue():
    return queue.Queue()
