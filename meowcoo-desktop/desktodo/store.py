# -*- coding: utf-8 -*-
"""Crash-safe persistence, byte-for-byte compatible with the C# DeskTodo:
tasks.tsv (DESKTODO1 header + tab-separated rows), settings.cfg (key=value) and tags.cfg (name<TAB>color).

Default folder: Windows %APPDATA%\\DeskTodo (same as the C# version, so existing tasks carry over),
macOS ~/Library/Application Support/DeskTodo, Linux ~/.local/share/DeskTodo.
A different folder (e.g. one synced by OneDrive / iCloud / Dropbox) can be chosen; the choice is kept in
~/.desktodo_location."""

import datetime as _dt
import json
import os
import shutil
import sys

from .model import Task

FMT = "%Y-%m-%dT%H:%M:%S"
POINTER = os.path.join(os.path.expanduser("~"), ".desktodo_location")


def default_dir():
    if sys.platform.startswith("win"):
        base = os.environ.get("APPDATA") or os.path.join(os.path.expanduser("~"), "AppData", "Roaming")
    elif sys.platform == "darwin":
        base = os.path.join(os.path.expanduser("~"), "Library", "Application Support")
    else:
        base = os.environ.get("XDG_DATA_HOME") or os.path.join(os.path.expanduser("~"), ".local", "share")
    return os.path.join(base, "DeskTodo")


def data_dir():
    env = os.environ.get("DESKTODO_DIR")
    if env:
        return env
    try:
        with open(POINTER, encoding="utf-8") as f:
            p = f.read().strip()
        if p:
            return os.path.expanduser(p)
    except OSError:
        pass
    return default_dir()


def set_data_dir(path):
    """Remember a custom folder (None/'' = back to the default)."""
    if not path or os.path.normcase(os.path.abspath(path)) == os.path.normcase(default_dir()):
        try:
            os.remove(POINTER)
        except OSError:
            pass
        return
    with open(POINTER, "w", encoding="utf-8") as f:
        f.write(path)


def tasks_path():
    return os.path.join(data_dir(), "tasks.tsv")


def settings_path():
    return os.path.join(data_dir(), "settings.cfg")


def tags_path():
    return os.path.join(data_dir(), "tags.cfg")


def subtasks_path():
    return os.path.join(data_dir(), "subtasks.json")


def load_subtasks():
    """{task id: [{"t": text, "d": done}, ...]} -- kept beside tasks.tsv so that file keeps the C# format."""
    import json
    p = subtasks_path()
    for path in (p, p + ".bak"):
        try:
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, dict):
                out = {}
                for k, v in data.items():
                    if isinstance(v, list):
                        rows = [{"t": str(x.get("t", ""))[:300], "d": bool(x.get("d"))}
                                for x in v if isinstance(x, dict) and str(x.get("t", "")).strip()]
                        if rows:
                            out[str(k)] = rows
                return out
        except (OSError, ValueError):
            continue
    return {}


def save_subtasks(subs):
    import json
    atomic_write(subtasks_path(), json.dumps({k: v for k, v in subs.items() if v}, ensure_ascii=False, indent=1))


def order_path():
    return os.path.join(data_dir(), "order.json")


def load_order():
    """task id -> position from dragging (order.json beside tasks.tsv)."""
    for path in (order_path(), order_path() + ".bak"):
        try:
            with open(path, encoding="utf-8") as f:
                d = json.load(f)
            return {str(k): float(v) for k, v in d.items() if isinstance(v, (int, float))}
        except (OSError, ValueError, AttributeError):
            continue
    return {}


def save_order(order):
    atomic_write(order_path(), json.dumps(order, indent=0))


def log_path():
    return os.path.join(data_dir(), "error.log")


def atomic_write(path, content):
    """Write a temp file, then swap it in (keeping a .bak), so a crash never leaves half a file."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="") as f:
        f.write(content)
        f.flush()
        try:
            os.fsync(f.fileno())
        except OSError:
            pass
    if os.path.exists(path):
        try:
            shutil.copyfile(path, path + ".bak")
        except OSError:
            pass
    os.replace(tmp, path)


def esc(s):
    return (s or "").replace("\\", "\\\\").replace("\t", "\\t").replace("\r", "\\r").replace("\n", "\\n") \
        .replace(",", "\\c")


def unesc(s):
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


def _d(d):
    return d.strftime(FMT) if d is not None else ""


def _pd(s):
    try:
        return _dt.datetime.strptime(s, FMT)
    except (ValueError, TypeError):
        return None


def exists():
    p = tasks_path()
    return os.path.exists(p) or os.path.exists(p + ".bak")


def load():
    p = tasks_path()
    for path in (p, p + ".bak"):
        tasks = _try_load(path)
        if tasks is not None:
            return tasks
    return []


def _try_load(path):
    if not os.path.exists(path):
        return None
    try:
        with open(path, encoding="utf-8-sig") as f:
            lines = f.read().splitlines()
        if not lines or not lines[0].startswith("DESKTODO"):
            return None
        out = []
        for ln in lines[1:]:
            f = ln.split("\t")
            if len(f) < 12:
                continue
            t = Task()
            t.id = f[0]
            t.title = unesc(f[1])
            t.due = _pd(f[2])
            t.has_time = f[3] == "1" and t.due is not None
            try:
                t.priority = max(0, min(3, int(f[4])))
            except ValueError:
                t.priority = 0
            t.tags = [unesc(x) for x in f[5].split(",") if x]
            try:
                t.repeat = max(0, min(5, int(f[6])))
            except ValueError:
                t.repeat = 0
            t.done = f[7] == "1"
            t.created = _pd(f[8]) or _dt.datetime.now().replace(microsecond=0)
            t.completed = _pd(f[9])
            t.remind_at = _pd(f[10])
            t.reminded = f[11] == "1"
            out.append(t)
        return out
    except Exception as ex:
        print("DeskTodo load:", ex, file=sys.stderr)
        return None


def save(tasks):
    rows = ["DESKTODO1"]
    for t in tasks:
        rows.append("\t".join([t.id, esc(t.title), _d(t.due), "1" if t.has_time else "0", str(t.priority),
                               ",".join(esc(x) for x in t.tags), str(int(t.repeat)), "1" if t.done else "0",
                               _d(t.created), _d(t.completed), _d(t.remind_at), "1" if t.reminded else "0"]))
    atomic_write(tasks_path(), "\r\n".join(rows) + "\r\n")


def mtime():
    try:
        st = os.stat(tasks_path())
        return (st.st_mtime, st.st_size)
    except OSError:
        return None


# ---------------------------------------------------------------------------------- tags
class TagDef:
    __slots__ = ("name", "color")

    def __init__(self, name, color=-1):
        self.name, self.color = name, color


def load_tags():
    out = []
    try:
        with open(tags_path(), encoding="utf-8-sig") as f:
            for line in f.read().splitlines():
                parts = line.split("\t")
                name = parts[0].strip()
                if not name:
                    continue
                color = -1
                if len(parts) > 1:
                    try:
                        color = int(parts[1])
                    except ValueError:
                        color = -1
                if not -1 <= color <= 7:
                    color = -1
                out.append(TagDef(name, color))
    except OSError:
        pass
    return out


def save_tags(tags):
    try:
        atomic_write(tags_path(), "".join("%s\t%d\r\n" % (d.name, d.color) for d in tags))
    except OSError as ex:
        print("DeskTodo tags:", ex, file=sys.stderr)


# ---------------------------------------------------------------------------------- settings
class Settings:
    """settings.cfg. The C# keys are kept as they are; this version adds its own (window geometry in
    logical pixels, language, ...) which the C# version simply ignores."""

    def __init__(self):
        self.x = self.y = None
        self.w = self.h = 0
        self.mode = 0             # 0 normal, 1 always on top, 2 stick to desktop
        self.opacity = 100
        self.theme = 0            # 0 system, 1 light, 2 dark
        self.lead = 0             # remind N minutes before the due time
        self.tab = 0
        self.digest = None        # date of the last morning digest
        self.lang = ""            # "" = follow the system language
        self.extra = {}           # unknown keys, preserved

    @staticmethod
    def load():
        s = Settings()
        try:
            with open(settings_path(), encoding="utf-8-sig") as f:
                lines = f.read().splitlines()
        except OSError:
            return s
        for line in lines:
            if "=" not in line:
                continue
            k, v = (x.strip() for x in line.split("=", 1))

            def num(lo, hi, default):
                try:
                    return max(lo, min(hi, int(v)))
                except ValueError:
                    return default
            if k == "qx":
                s.x = num(-100000, 100000, None)
            elif k == "qy":
                s.y = num(-100000, 100000, None)
            elif k == "qw":
                s.w = num(0, 20000, 0)
            elif k == "qh":
                s.h = num(0, 20000, 0)
            elif k == "mode":
                s.mode = num(0, 2, 0)
            elif k == "opacity":
                s.opacity = num(50, 100, 100)
            elif k == "theme":
                s.theme = num(0, 2, 0)
            elif k == "lead":
                s.lead = num(0, 120, 0)
            elif k == "tab":
                s.tab = num(0, 4, 0)
            elif k == "digest":
                try:
                    s.digest = _dt.datetime.strptime(v, "%Y-%m-%d").date()
                except ValueError:
                    s.digest = None
            elif k == "lang":
                s.lang = v
            else:
                s.extra[k] = v
        return s

    def save(self):
        out = dict(self.extra)
        out.update(mode=self.mode, opacity=self.opacity, theme=self.theme, lead=self.lead, tab=self.tab,
                   digest="%04d-%02d-%02d" % ((self.digest.year, self.digest.month, self.digest.day)
                                               if self.digest else (1, 1, 1)), lang=self.lang)
        if self.x is not None:
            out.update(qx=self.x, qy=self.y, qw=self.w, qh=self.h)
        try:
            atomic_write(settings_path(), "".join("%s=%s\r\n" % (k, v) for k, v in out.items()))
        except OSError as ex:
            print("DeskTodo settings:", ex, file=sys.stderr)
