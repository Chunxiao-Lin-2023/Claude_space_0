# -*- coding: utf-8 -*-
"""Syncing the to-do list over the internet, with fixed codes (same transport as 远程串门: ntfy.sh over HTTPS,
a public MQTT broker as backup, everything encrypted with a key derived from the code).

Two kinds of rooms:
  * "me"     -- my own computers: every task that is not in a shared list, the tag colours, the checklists,
                and which shared lists I am in (so a second computer joins them by itself);
  * a list   -- a shared list (家庭, 实验室…): its tasks, seen and edited by everybody who has its code.

Each task carries a version (the wall-clock time of its last change); the newest version wins. Deleting
leaves a tombstone. When a computer comes online it says hello with the time it last caught up, and the
others send it what changed since then (relay messages are also kept by ntfy.sh for some hours).

Kept in sync.json beside tasks.tsv (which keeps the C# DeskTodo format)."""

import datetime as _dt
import json
import os
import random
import re
import secrets
import sys
import time

from PySide6.QtCore import QObject, QTimer

from . import model, store
from .i18n import T

try:
    from desktopcats.desk_link import Box, MqttRelay, NtfyRelay, new_code, norm_code, pretty_code, valid_code
    SYNC_OK = True
except Exception:                       # the to-do list also runs on its own
    SYNC_OK = False

FMT = "%Y-%m-%dT%H:%M:%S"
CHUNK = 2600                            # bytes of JSON per relay message (ntfy.sh takes 4 KB)
TOMB_DAYS = 45


def log(*a):
    print("todo sync:", *a, file=sys.stderr)


def _d(d):
    return d.strftime(FMT) if d is not None else None


def _pd(s):
    try:
        return _dt.datetime.strptime(s, FMT) if s else None
    except (TypeError, ValueError):
        return None


def payload(t):
    return {"ti": t.title, "du": _d(t.due), "ht": bool(t.has_time), "pr": int(t.priority), "tg": list(t.tags),
            "rp": int(t.repeat), "dn": bool(t.done), "cr": _d(t.created), "co": _d(t.completed)}


def apply_payload(t, d):
    t.title = str(d.get("ti", ""))[:500] or t.title
    t.due = _pd(d.get("du"))
    t.has_time = bool(d.get("ht")) and t.due is not None
    try:
        t.priority = max(0, min(3, int(d.get("pr", 0))))
        t.repeat = max(0, min(5, int(d.get("rp", 0))))
    except (TypeError, ValueError):
        pass
    t.tags = [str(x)[:40] for x in (d.get("tg") or []) if str(x).strip()][:12]
    t.done = bool(d.get("dn"))
    t.created = _pd(d.get("cr")) or t.created
    t.completed = _pd(d.get("co")) if t.done else None


def good_code(code):
    return SYNC_OK and isinstance(code, str) and code.isascii() and valid_code(code)


def show_code(code):
    """How a code is shown: a made-up code as it was typed (upper case), a generated one as XXXX-XXXX-XXXX."""
    c = " ".join(code.split()).upper()
    return pretty_code(c) if re.fullmatch(r"[0-9A-Z]{4}(-?[0-9A-Z]{4}){2}", c) else c


def sync_path():
    return os.path.join(store.data_dir(), "sync.json")


# =====================================================================================================
class Room(QObject):
    """One code: the relays, hello / catch-up and sending."""

    def __init__(self, mgr, key, code, ntfy_since):
        super().__init__()
        self.mgr, self.key = mgr, key
        self.code = show_code(code)
        self.box = Box(code, purpose="todo")
        self.ntfy = NtfyRelay(self, self.box.topic, ntfy_since or "12h")
        self.mqtt = MqttRelay(self, self.box.topic)
        self.peers = {}                     # device -> {"nick", "seen"}
        self.retry = []
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.tick)
        self.closed = False
        self.last_hello = 0.0

    @property
    def lid(self):
        return self.box.topic[-12:]

    def start(self):
        self.ntfy.start()
        self.mqtt.start()
        self.timer.start(1000)
        QTimer.singleShot(1500 + random.randint(0, 800), lambda: self.hello(False))

    def stop(self):
        self.closed = True
        self.timer.stop()
        self.ntfy.stop()
        self.mqtt.stop()

    def online(self):
        return self.ntfy.up or self.mqtt.up

    def members(self):
        """Other computers seen in the last week (their names, newest first)."""
        now = time.time()
        out = []
        for p in sorted(self.peers.values(), key=lambda p: -p["seen"]):
            if now - p["seen"] < 7 * 86400 and p["nick"] not in out:
                out.append(p["nick"])
        return out

    # relays call these
    def relay_text(self, token, via, mid):
        obj = self.box.open(token)
        if obj is None or obj.get("id") == self.mgr.dev:
            return
        try:
            self.mgr.handle(self, obj)
        except Exception as ex:
            log("handle:", repr(ex))

    def relay_changed(self):
        self.mgr.status_changed()

    def hello(self, reply):
        if self.closed:
            return
        self.last_hello = time.monotonic()
        msg = {"t": "hello", "nick": self.mgr.nick(), "since": self.mgr.synced(self.key)}
        if reply:
            msg["re"] = 1
        if self.key != "me":
            msg["name"] = self.mgr.list_name(self.key)
        self.send(msg)

    def send(self, obj, tries=0):
        if self.closed:
            return
        obj = dict(obj)
        obj.update(id=self.mgr.dev, ts=round(time.time(), 1), u=secrets.token_hex(6))
        tok = self.box.seal(obj)
        if self.mgr.blocking:
            if not self.ntfy.publish_blocking(tok):
                self.mqtt.publish(tok)
            return

        def done(ok):
            if not ok and not self.mqtt.publish(tok):
                self.retry.append((time.monotonic() + 20 * (tries + 1), obj, tries + 1))
        if self.ntfy.up or not self.mqtt.up:
            self.ntfy.publish(tok, done)
        elif not self.mqtt.publish(tok):
            self.retry.append((time.monotonic() + 20 * (tries + 1), obj, tries + 1))

    def send_items(self, items, kind="ops"):
        """Many tasks: several messages, each under the relay's size limit."""
        batch, size = [], 0
        for it in items:
            n = len(json.dumps(it, ensure_ascii=False).encode("utf-8"))
            if batch and size + n > CHUNK:
                self.send({"t": kind, "items": batch})
                batch, size = [], 0
            batch.append(it)
            size += n
        if batch:
            self.send({"t": kind, "items": batch})

    def tick(self):
        if self.closed:
            return
        self.ntfy.tick()
        self.mqtt.tick()
        now = time.monotonic()
        if self.retry:
            due = [r for r in self.retry if r[0] <= now]
            self.retry = [r for r in self.retry if r[0] > now]
            for _, obj, tries in due:
                if tries <= 6:
                    obj = {k: v for k, v in obj.items() if k not in ("id", "ts", "u")}
                    self.send(obj, tries)
        if now - self.last_hello > 3 * 3600 and self.online():     # now and then: anything missed?
            self.hello(False)


# =====================================================================================================
class TodoSync(QObject):
    def __init__(self, app):
        super().__init__()
        self.app = app
        self.st = self.load()
        self.rooms = {}
        self.sig = {}
        self.debounce = QTimer(self)
        self.debounce.setSingleShot(True)
        self.debounce.setInterval(700)
        self.debounce.timeout.connect(self.push_changes)
        self.applying = False
        self.blocking = False
        self.reset_sigs()
        self.listeners = []
        if SYNC_OK:
            QTimer.singleShot(1200, self.start_rooms)

    # ---- state ---------------------------------------------------------------------------------------
    def load(self):
        st = {}
        for path in (sync_path(), sync_path() + ".bak"):
            try:
                with open(path, encoding="utf-8") as f:
                    st = json.load(f)
                break
            except (OSError, ValueError):
                continue
        st.setdefault("device", secrets.token_hex(5))
        st.setdefault("nick", "")
        st.setdefault("me", None)               # {"code", "ntfy", "synced"}
        st.setdefault("lists", {})              # lid -> {"name", "code", "ntfy", "synced"}
        st.setdefault("meta", {})               # task id -> {"v", "ab", "db", "l"}
        st.setdefault("tomb", {})               # task id -> {"v", "l"}
        st.setdefault("left", {})               # lists I left on purpose: lid -> time
        cut = time.time() - TOMB_DAYS * 86400
        st["tomb"] = {k: v for k, v in st["tomb"].items() if v.get("v", 0) > cut}
        return st

    def save(self):
        for key, r in self.rooms.items():
            ent = self.st["me"] if key == "me" else self.st["lists"].get(key)
            if ent is not None and isinstance(r.ntfy.since, str) and not r.ntfy.since.endswith("h"):
                ent["ntfy"] = r.ntfy.since
            if ent is not None:
                ent["peers"] = {d: p for d, p in r.peers.items() if time.time() - p["seen"] < 7 * 86400}
        try:
            store.atomic_write(sync_path(), json.dumps(self.st, ensure_ascii=False, indent=1))
        except Exception as ex:
            log("save:", repr(ex))

    @property
    def dev(self):
        return self.st["device"]

    def nick(self):
        n = (self.st.get("nick") or "").strip()
        if not n:
            hook = self.app.hooks.get("nick")
            n = (hook() if hook else "") or ""
        return n[:12] or T("sync.me")

    def set_nick(self, n):
        self.st["nick"] = (n or "").strip()[:12]
        self.save()

    def synced(self, key):
        ent = self.st["me"] if key == "me" else self.st["lists"].get(key)
        return (ent or {}).get("synced", 0)

    def mark_synced(self, key):
        ent = self.st["me"] if key == "me" else self.st["lists"].get(key)
        if ent is not None:
            ent["synced"] = round(time.time() - 300)        # a little overlap is harmless

    # ---- rooms ----------------------------------------------------------------------------------------
    def start_rooms(self):
        if not SYNC_OK:
            return
        if self.st["me"] and good_code(self.st["me"].get("code", "")):
            self.open_room("me", self.st["me"]["code"], self.st["me"].get("ntfy"))
        for lid, ent in list(self.st["lists"].items()):
            if good_code(ent.get("code", "")):
                self.open_room(lid, ent["code"], ent.get("ntfy"))

    def open_room(self, key, code, ntfy_since=None):
        if key in self.rooms:
            return self.rooms[key]
        r = Room(self, key, code, ntfy_since)
        ent = self.st["me"] if key == "me" else self.st["lists"].get(key)
        for dev, p in ((ent or {}).get("peers") or {}).items():
            if isinstance(p, dict):
                r.peers[dev] = {"nick": str(p.get("nick", "?"))[:12], "seen": float(p.get("seen", 0))}
        self.rooms[key] = r
        r.start()
        self.status_changed()
        return r

    def close_room(self, key):
        r = self.rooms.pop(key, None)
        if r is not None:
            r.stop()
            r.deleteLater()

    def stop(self):
        if self.debounce.isActive():             # quitting right after a change: send it before going
            self.debounce.stop()
            self.blocking = True
            try:
                self.push_changes()
            finally:
                self.blocking = False
        self.save()
        for key in list(self.rooms):
            self.close_room(key)

    # devices
    def enable_devices(self, code=None):
        if not SYNC_OK or (code and not good_code(code)):
            return None
        code = code or new_code()
        if self.st["me"] and norm_code(self.st["me"]["code"]) != norm_code(code):
            self.close_room("me")
        self.st["me"] = {"code": show_code(code), "ntfy": None, "synced": 0}
        self.save()
        r = self.open_room("me", code)
        QTimer.singleShot(2500, self.share_everything_me)
        return r

    def disable_devices(self):
        self.close_room("me")
        self.st["me"] = None
        self.save()
        self.status_changed()

    # shared lists
    def list_id_for(self, code):
        return Box(code, purpose="todo").topic[-12:]

    def create_list(self, name, code=None):
        code = code or new_code()
        return self.join_list(code, name)

    def join_list(self, code, name="", auto=False):
        if not good_code(code):
            return None
        lid = self.list_id_for(code)
        if auto and lid in self.st["left"]:
            return None
        self.st["left"].pop(lid, None)
        ent = self.st["lists"].setdefault(lid, {"name": "", "code": show_code(code), "ntfy": None, "synced": 0})
        if name:
            ent["name"] = name[:20]
        self.save()
        self.open_room(lid, code)
        self.announce_lists()
        self.app.refresh_shared()
        return lid

    def leave_list(self, lid, keep_tasks=False):
        """Leave a shared list. Its tasks go away here (the others keep them) -- or, with keep_tasks,
        stay on as my own tasks."""
        self.close_room(lid)
        self.st["lists"].pop(lid, None)
        self.st["left"][lid] = round(time.time())
        for tid, m in list(self.st["meta"].items()):
            if m.get("l") != lid:
                continue
            if keep_tasks:
                m["l"] = None                       # the changed signature sends them to my own computers
            else:
                t = self.app.find(tid)
                if t is not None:
                    self.app.tasks.remove(t)
                    self.app.subs.pop(tid, None)
                del self.st["meta"][tid]
                self.sig.pop(tid, None)
        self.save()
        r = self.rooms.get("me")
        if r is not None:
            r.send({"t": "left", "lid": lid})
        self.app.save_subs(quiet=True)
        self.app.remote_changed()
        self.local_changed()

    def rename_list(self, lid, name):
        ent = self.st["lists"].get(lid)
        if ent is not None:
            ent["name"] = name[:20]
            self.save()
            r = self.rooms.get(lid)
            if r is not None:
                r.hello(True)
            self.announce_lists()
            self.app.refresh_shared()

    def lists(self):
        """[(lid, name)] in the order they were made / joined."""
        return [(lid, ent.get("name") or T("list.default")) for lid, ent in self.st["lists"].items()]

    def list_name(self, lid):
        ent = self.st["lists"].get(lid)
        return (ent or {}).get("name") or T("list.default")

    def announce_lists(self):
        """Tell my other computers which shared lists I am in."""
        r = self.rooms.get("me")
        if r is not None:
            r.send({"t": "lists", "lists": {lid: {"name": e.get("name", ""), "code": e["code"]}
                                            for lid, e in self.st["lists"].items()}})

    # ---- which task lives where ----------------------------------------------------------------------
    def list_of(self, tid):
        return (self.st["meta"].get(tid) or {}).get("l")

    def assign(self, t, lid):
        """Move a task into a shared list (or back to my own with lid=None)."""
        m = self.st["meta"].setdefault(t.id, {"v": 0, "ab": self.nick(), "db": None, "l": None})
        old = m.get("l")
        if old == lid:
            return
        if old and old in self.rooms:            # it leaves the old list
            self.rooms[old].send_items([{"i": t.id, "v": time.time(), "x": 1}])
        elif not old and "me" in self.rooms:
            self.rooms["me"].send_items([{"i": t.id, "v": time.time(), "x": 1}])
        m["l"] = lid
        if not m.get("ab"):
            m["ab"] = self.nick()
        self.sig.pop(t.id, None)                  # publish it in its new room
        self.local_changed()
        self.app.refresh_shared()

    def place(self, tid, lid):
        """A brand-new task (not sent anywhere yet) belongs in this shared list."""
        if lid in self.st["lists"]:
            self.st["meta"][tid] = {"v": 0, "ab": self.nick(), "db": None, "l": lid}

    def shared_map(self):
        lids = self.st["lists"]
        return {tid: m["l"] for tid, m in self.st["meta"].items() if m.get("l") in lids}

    def code_of(self, key):
        ent = self.st["me"] if key == "me" else self.st["lists"].get(key)
        return (ent or {}).get("code", "")

    def who(self, tid):
        m = self.st["meta"].get(tid) or {}
        return m.get("ab"), m.get("db")

    # ---- local changes ---------------------------------------------------------------------------------
    def signature(self, t):
        return json.dumps([payload(t), self.app.subs.get(t.id) or [], self.list_of(t.id),
                           self.app.order.get(t.id)], ensure_ascii=False, sort_keys=True)

    def reset_sigs(self):
        self.sig = {t.id: self.signature(t) for t in self.app.tasks}

    def local_changed(self):
        if not self.applying:
            self.debounce.start()

    def push_changes(self):
        now = time.time()
        cur = {t.id: t for t in self.app.tasks}
        out = {}                                   # room key -> [items]
        for tid, t in cur.items():
            s = self.signature(t)
            old = self.sig.get(tid)
            if s == old:
                continue
            m = self.st["meta"].setdefault(tid, {"v": 0, "ab": None, "db": None, "l": None})
            if old is None and not m.get("ab"):
                m["ab"] = self.nick()
            was_done = old is not None and json.loads(old)[0].get("dn")
            if t.done and not was_done:
                m["db"] = self.nick()
            elif not t.done:
                m["db"] = None
            m["v"] = now
            self.sig[tid] = s
            key = m.get("l") or "me"
            out.setdefault(key, []).append(self.item(t))
        for tid in [k for k in self.sig if k not in cur]:
            m = self.st["meta"].pop(tid, {})
            self.sig.pop(tid, None)
            self.st["tomb"][tid] = {"v": now, "l": m.get("l")}
            key = m.get("l") or "me"
            out.setdefault(key, []).append({"i": tid, "v": now, "x": 1})
        for key, items in out.items():
            r = self.rooms.get(key)
            if r is not None:
                r.send_items(items)
        if out:
            self.save()

    def item(self, t):
        m = self.st["meta"].setdefault(t.id, {"v": 0, "ab": None, "db": None, "l": None})
        if not m.get("v"):                       # older than syncing: give it a version now
            m["v"] = round(time.time(), 3)
        if not m.get("ab"):
            m["ab"] = self.nick()
        return {"i": t.id, "v": m.get("v", 0), "d": payload(t), "s": self.app.subs.get(t.id) or [],
                "o": self.app.order.get(t.id),
                "l": m.get("l"), "ab": m.get("ab"), "db": m.get("db")}

    def share_everything_me(self):
        r = self.rooms.get("me")
        if r is None:
            return
        items = [self.item(t) for t in self.app.tasks if not self.list_of(t.id)]
        self.save()
        r.send_items(items)
        r.send({"t": "tags", "tags": [[d.name, d.color] for d in self.app.tag_defs]})
        self.announce_lists()

    # ---- incoming -------------------------------------------------------------------------------------
    def handle(self, room, obj):
        kind = obj.get("t")
        dev = str(obj.get("id", ""))
        nick = str(obj.get("nick", ""))[:12]
        p = room.peers.setdefault(dev, {"nick": nick or "?", "seen": 0})
        p["seen"] = time.time()
        if nick:
            p["nick"] = nick
        if kind == "hello":
            if room.key != "me" and obj.get("name") and not self.st["lists"].get(room.key, {}).get("name"):
                self.st["lists"][room.key]["name"] = str(obj["name"])[:20]
                self.app.refresh_shared()
            since = float(obj.get("since") or 0)
            items = []
            for t in self.app.tasks:
                m = self.st["meta"].get(t.id) or {}
                if (m.get("l") or "me") == room.key and (m.get("v", 0) > since or not m.get("v")):
                    items.append(self.item(t))
            for tid, tb in self.st["tomb"].items():
                if (tb.get("l") or "me") == room.key and tb.get("v", 0) > since:
                    items.append({"i": tid, "v": tb["v"], "x": 1})
            if items:
                room.send_items(items)
            if room.key == "me":
                room.send({"t": "tags", "tags": [[d.name, d.color] for d in self.app.tag_defs]})
                self.announce_lists()
            if not obj.get("re"):
                QTimer.singleShot(random.randint(300, 1200), lambda: room.hello(True))
            else:                                   # an answer to my hello: their news came just before it
                self.mark_synced(room.key)
            self.save()
            self.status_changed()
        elif kind == "ops":
            self.apply_items(room, obj.get("items") or [], p["nick"])
        elif kind == "tags" and room.key == "me":
            changed = False
            for row in obj.get("tags") or []:
                if not isinstance(row, list) or len(row) != 2:
                    continue
                name, color = str(row[0])[:40], row[1]
                d = self.app.find_tag(name)
                if d is None:
                    self.app.tag_defs.append(store.TagDef(name, int(color) if isinstance(color, int) else -1))
                    changed = True
            if changed:
                store.save_tags(self.app.tag_defs)
                self.app.sync_tags()
                self.app.main.refresh_all()
        elif kind == "left" and room.key == "me":
            if obj.get("lid") in self.st["lists"]:
                self.leave_list(obj["lid"])
        elif kind == "lists" and room.key == "me":
            for lid, e in (obj.get("lists") or {}).items():
                if isinstance(e, dict) and good_code(e.get("code", "")) and lid not in self.st["lists"]:
                    self.join_list(e["code"], e.get("name", ""), auto=True)

    def apply_items(self, room, items, sender):
        changed, events, order_changed = False, [], False
        quiet = self.synced(room.key) == 0          # the first catch-up after joining: no news for each old task
        me = self.nick()
        recent = _dt.datetime.now() - _dt.timedelta(hours=12)
        self.applying = True
        try:
            for it in items:
                if not isinstance(it, dict) or not it.get("i"):
                    continue
                tid = str(it["i"])[:24]
                try:
                    v = float(it.get("v", 0))
                except (TypeError, ValueError):
                    continue
                m = self.st["meta"].get(tid)
                lv = max((m or {}).get("v", 0), (self.st["tomb"].get(tid) or {}).get("v", 0))
                if v <= lv:
                    continue
                t = self.app.find(tid)
                lid = room.key if room.key != "me" else None
                if it.get("x"):
                    if (self.list_of(tid) or None) != lid and (m is not None or t is not None):
                        continue                    # it lives in another list now
                    if t is not None:
                        self.app.tasks.remove(t)
                        self.app.subs.pop(tid, None)
                        changed = True
                    self.st["meta"].pop(tid, None)
                    self.st["tomb"][tid] = {"v": v, "l": lid}
                    self.sig.pop(tid, None)
                    continue
                new = t is None
                was_done = (t.done if t is not None else False)
                if new:
                    t = model.Task()
                    t.id = tid
                    self.app.tasks.append(t)
                apply_payload(t, it.get("d") or {})
                subs = [{"t": str(x.get("t", ""))[:300], "d": bool(x.get("d"))}
                        for x in (it.get("s") or []) if isinstance(x, dict) and str(x.get("t", "")).strip()]
                if subs:
                    self.app.subs[tid] = subs
                else:
                    self.app.subs.pop(tid, None)
                o = it.get("o")
                if isinstance(o, (int, float)):
                    self.app.order[tid] = float(o)
                else:
                    self.app.order.pop(tid, None)
                order_changed = True
                self.app.reset_reminder(t)
                self.st["meta"][tid] = {"v": v, "ab": it.get("ab"), "db": it.get("db"), "l": lid}
                self.st["tomb"].pop(tid, None)
                self.sig[tid] = self.signature(t)
                changed = True
                if lid and not quiet:
                    if new and not t.done and (it.get("ab") or sender) != me and t.created >= recent:
                        events.append(("added", it.get("ab") or sender, t.title, self.list_name(lid)))
                    elif t.done and not was_done and (it.get("db") or sender) != me \
                            and (t.completed or recent) >= recent:
                        events.append(("done", it.get("db") or sender, t.title, self.list_name(lid)))
        finally:
            self.applying = False
        if order_changed:
            self.app.save_order()
        if changed:
            self.app.save_subs(quiet=True)
            self.app.remote_changed()
            self.save()
        hook = self.app.hooks.get("shared_event")
        for ev in events[:3]:
            if hook:
                try:
                    hook(*ev)
                except Exception as ex:
                    log("hook:", repr(ex))

    # ---- status ---------------------------------------------------------------------------------------
    def status_changed(self):
        for fn in list(self.listeners):
            try:
                fn()
            except Exception:
                pass

    def device_count(self):
        r = self.rooms.get("me")
        return 0 if r is None else sum(1 for p in r.peers.values() if time.time() - p["seen"] < 7 * 86400)

    def room_state(self, key):
        r = self.rooms.get(key)
        if r is None:
            return "off", []
        me = self.nick()
        names = [n for n in r.members() if n != me or key == "me"]
        return ("online" if r.online() else "connecting"), names
