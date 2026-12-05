# -*- coding: utf-8 -*-
"""Remote chat through the cats: what a friend sends is said by your own cat (the one of the kind they
picked) -- it runs over to you with the message, like the message alerts do; emotes are acted out by it.

LinkHub owns the DeskLink (desk_link.py), turns its events into cat lines / presence notes, keeps the chat
log and builds the "🌐 远程串门" menu and the chat window."""

import random
import secrets
import sys
import time

from PySide6.QtCore import Qt, QTimer
from PySide6.QtGui import QFont, QFontMetricsF, QGuiApplication
from PySide6.QtWidgets import (QComboBox, QDialog, QHBoxLayout, QLabel, QLineEdit, QPushButton, QTextBrowser,
                               QVBoxLayout, QWidget)

from . import desk_link as DL
from .art import TOP
from .config import VERSION

EMOTES = [("heart", "💕", "比心"), ("wave", "👋", "挥爪"), ("nuzzle", "🤗", "蹭蹭"), ("roll", "😸", "打滚卖萌"),
          ("night", "😴", "晚安"), ("wow", "😮", "惊讶"), ("hungry", "🍚", "饿饿"), ("angry", "😾", "哼")]
EMOTE = {k: (e, n) for k, e, n in EMOTES}
STATUSES = ["有空 😺", "忙碌中", "上课中 📚", "学习中", "开会中", "在路上 🚌", "吃饭去啦 🍜", "睡觉了 💤"]
PATH_TEXT = {"direct": "直连", "relay": "中转", "backup": "备用中转", "connecting": "连接中…"}
LOG_MAX = 120

CSS = """
QWidget#linkroot, QDialog { background: #fff8ef; }
QLabel { color: #5e4436; font-size: 13px; }
QLabel#title { font-size: 17px; font-weight: bold; }
QLabel#code { font-size: 24px; font-weight: bold; color: #c4562c; letter-spacing: 2px; }
QLabel#state { color: #8a6a55; }
QLabel#hint { color: #9a8a80; font-size: 12px; }
QLabel#members { background: #fffdfa; border: 1px solid #ecd9c6; border-radius: 9px; padding: 8px; font-size: 12px; }
QLineEdit, QComboBox { padding: 5px 8px; border: 1px solid #d9b99b; border-radius: 7px; background: white; font-size: 13px;
    color: #4a3b36; selection-background-color: #f8d2b0; selection-color: #3a2b26; }
QComboBox QAbstractItemView { background: white; color: #4a3b36; border: 1px solid #d9b99b;
    selection-background-color: #ffe2b8; selection-color: #3a2b26; }
QTextBrowser { border: 1px solid #ecd9c6; border-radius: 9px; background: #fffdfa; font-size: 13px; padding: 4px;
    color: #4a3b36; }
QCheckBox { color: #5e4436; }
QPushButton { padding: 6px 12px; border: 1px solid #c79a73; border-radius: 9px; background: #ffe2b8; color: #5e4436; }
QPushButton:hover { background: #ffd28f; }
QPushButton#emote { padding: 4px 8px; background: #fffaf3; border-color: #ecd0b6; }
QPushButton#emote:hover { background: #ffeeda; }
"""


def log(*a):
    print("desk visit:", *a, file=sys.stderr)


KIND_NAME = {"calico": "三花猫", "tabby": "狸花猫"}
# emote -> (what the cat says, particle, pose state for a few seconds or None)
EMOTE_DO = {"heart": ("%s 给你比心 💕", "heart", "happy"), "wave": ("%s 向你挥挥爪 👋", "sparkle", None),
            "nuzzle": ("%s 让我来蹭蹭你 🤗", "heart", None), "roll": ("%s 让我打个滚给你看 😸", "sparkle", "belly"),
            "night": ("%s 说晚安 😴", "z", None), "wow": ("%s：哇！😮", "ex", None),
            "hungry": ("%s 饿饿了 🍚", "q", "beg"), "angry": ("%s：哼！😾", "drop", "annoyed")}


def esc(text):
    return str(text).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def bubble_chunks(cat, text, first_extra=0):
    """Pieces short enough for one speech bubble of this cat."""
    app = cat.app
    try:
        fm = QFontMetricsF(app.bubble_font)
        per_line = max(6, int((max(230, cat.width()) - 30) / max(1.0, fm.horizontalAdvance("喵"))))
        lines = max(1, int((TOP - 22) // fm.height()))
        n = max(10, per_line * lines - 1)
    except Exception:
        n = 34
    text = " ".join(text.split())
    out, first = [], True
    while text:
        lim = n - (first_extra if first else 0)
        cut = min(len(text), max(6, lim))
        if len(text) > cut:
            for j in range(cut, max(cut // 2, 1), -1):
                if text[j - 1] in "，。！？,.!? ～~；;":
                    cut = j
                    break
        out.append(text[:cut].strip())
        text = text[cut:].strip()
        first = False
    return [c for c in out if c] or [""]


# ======================================================================================================
# the hub
# ======================================================================================================
class LinkHub:
    def __init__(self, app):
        self.app = app
        self.cfg = app.cfg.setdefault("link", {})
        for k, v in (("on", False), ("code", ""), ("cid", ""), ("nick", ""), ("status", ""), ("since", ""),
                     ("log", []), ("peers", {})):
            self.cfg.setdefault(k, v)
        if not self.cfg["cid"]:
            self.cfg["cid"] = secrets.token_hex(5)
        self.link = None
        self.held = []              # (pid, item, cat) while the cats are hidden
        self.reply_until = {}       # cat kind -> until when clicking it opens the chat window
        self.met = set()
        self.win = None
        self.n = 0
        if self.cfg["on"] and DL.valid_code(self.cfg["code"]):
            QTimer.singleShot(2500, self.connect)

    # ---- connection ------------------------------------------------------------------------------------
    def connect(self, code=None):
        if code is not None:
            if self.link is not None and DL.norm_code(code) != DL.norm_code(self.link.code):
                self.disconnect(forget=False)
            if DL.norm_code(code) != DL.norm_code(self.cfg.get("code", "")):
                self.cfg["since"] = ""
                self.cfg["peers"] = {}
            self.cfg["code"] = DL.pretty_code(code)
        if self.link is not None or not DL.valid_code(self.cfg["code"]):
            return
        self.cfg["on"] = True
        self.app.save()
        try:
            self.link = DL.DeskLink(self.cfg["code"], self.cfg["cid"], self.profile, self.on_event,
                                    self.cfg.get("since") or None)
            self.link.start()
        except Exception as ex:
            log("start:", repr(ex))
            self.link = None
        self.refresh()

    def disconnect(self, forget=False):
        lk, self.link = self.link, None
        if lk is not None:
            self.cfg["since"] = lk.since if isinstance(lk.since, str) and not lk.since.endswith("h") else ""
            try:
                lk.stop(bye=True)
            except Exception as ex:
                log("stop:", repr(ex))
            lk.deleteLater()
        self.cfg["on"] = False
        if forget:
            self.cfg.update(code="", since="", peers={}, log=[])
        self.app.save()
        self.refresh()

    def shutdown(self):
        lk, self.link = self.link, None
        if lk is not None:
            if isinstance(lk.since, str) and not lk.since.endswith("h"):
                self.cfg["since"] = lk.since
            try:
                lk.stop(bye=True)
            except Exception:
                pass
        if self.win is not None:
            self.win.close()
            self.win = None

    def save_state(self):
        if self.link is not None and isinstance(self.link.since, str) and not self.link.since.endswith("h"):
            self.cfg["since"] = self.link.since

    def profile(self):
        cats = []
        for c in self.app.cats:
            cats.append({"k": c.kind, "n": c.name})
        return {"nick": self.my_nick(), "cats": cats, "st": self.cfg.get("status", ""),
                "ver": VERSION}

    # ---- names ----------------------------------------------------------------------------------------
    def my_nick(self):
        return (self.cfg.get("nick") or "").strip()[:12] or "好友"

    def peer_info(self, pid):
        if self.link is not None and pid in self.link.peers and self.link.peers[pid]["info"]:
            return self.link.peers[pid]["info"]
        return self.cfg["peers"].get(pid, {})

    def nick_of(self, pid):
        n = str(self.peer_info(pid).get("nick") or "").strip()[:12]
        return n or "好友"

    def peer_status(self, pid):
        if self.link is not None and pid in self.link.peers:
            return self.link.peers[pid]["status"]
        return str(self.peer_info(pid).get("st") or "")

    def known_peers(self):
        ids = list(self.cfg["peers"])
        if self.link is not None:
            ids += [p for p in self.link.peers if p not in ids]
        return ids

    def online(self, pid):
        return self.link is not None and pid in self.link.peers and self.link.peers[pid]["online"]

    def state_text(self):
        if self.link is None:
            return "未连接"
        on = [self.nick_of(p) for p in self.link.online_peers()]
        s = "%s · %s" % (PATH_TEXT.get(self.link.path(), "…"), ("%s 在线" % "、".join(on)) if on else "对方不在线")
        return s

    # ---- events from the link --------------------------------------------------------------------------
    def on_event(self, kind, d):
        try:
            self._on_event(kind, d)
        except Exception as ex:
            log("event %s:" % kind, repr(ex))
        self.refresh()

    def _on_event(self, kind, d):
        pid = d.get("peer")
        if kind == "hello":
            info = dict(self.link.peers[pid]["info"]) if self.link and pid in self.link.peers else {}
            if info:
                self.cfg["peers"][pid] = info
        elif kind == "online":
            self.add_log(pid, "上线了", "sys")
            self.announce("%s 上线啦～" % self.nick_of(pid), low=True)
        elif kind == "offline":
            self.add_log(pid, "下线了", "sys")
            self.announce("%s 下线了，拜拜～" % self.nick_of(pid), low=True)
        elif kind == "chat":
            text = d["text"]
            missed = bool(d.get("missed"))
            self.add_log(pid, text, "missed" if missed else "chat", d.get("ts"),
                         {"u": d.get("uid", ""), "pv": bool(d.get("private"))})
            self.unread.append({"pid": pid, "u": d.get("uid", ""), "text": text, "cat": d.get("cat") or "",
                                "ts": round(d.get("ts") or time.time()), "missed": missed,
                                "pv": bool(d.get("private"))})
            del self.unread[:-40]
            if self.win is not None and self.win.isVisible() and self.win.isActiveWindow():
                self.mark_read([self.unread[-1]])         # reading the chat window right now
            self.deliver(pid, ("say", self.say_text(self.unread[-1]) if self.unread else text), d.get("cat"))
        elif kind == "emote":
            self.add_log(pid, "%s %s" % EMOTE.get(d["kind"], ("✨", d["kind"])), "emote", None,
                         {"pv": bool(d.get("private"))})
            if d["kind"] in EMOTE:
                self.deliver(pid, ("emote", d["kind"]), d.get("cat"))
        elif kind == "read":
            ids = set(d.get("ids") or [])
            hit = False
            for row in self.cfg.get("log", []):
                if len(row) > 4 and row[1] == "me" and row[4].get("u") in ids:
                    rd = row[4].setdefault("read", [])
                    if pid not in rd:
                        rd.append(pid)
                        hit = True
            if hit:
                if self.win is not None:
                    self.win.show_log()
                self.announce("%s 看到你的话啦～" % self.nick_of(pid), low=True)
        elif kind == "status":
            if d.get("text"):
                self.add_log(pid, "状态：%s" % d["text"], "sys")
                if d.get("fresh"):
                    self.announce("%s 现在「%s」" % (self.nick_of(pid), d["text"]), low=True)
            info = self.cfg["peers"].setdefault(pid, {})
            info["st"] = d.get("text", "")

    def say_text(self, m):
        return ("（留言）" if m.get("missed") else "") + m["text"]

    def announce(self, text, low=False):
        app = self.app
        if not app.cats or (low and app.quiet):
            return
        if app.house is None and app.is_hidden():
            return
        c = random.choice(app.cats)
        c.say(text, 3.0)

    def cat_for(self, kind):
        """The friend's message is said by your own cat of the kind they picked (or either one)."""
        cats = self.app.cats
        mine = [c for c in cats if c.kind == kind]
        if mine:
            return mine[0]
        return cats[0] if cats else None

    @staticmethod
    def msg_durs(parts):
        """How long each bubble stays: by length, 8 .. 20 s."""
        return [max(8.0, min(20.0, 4.0 + 0.25 * len(p))) for p in parts]

    def deliver(self, pid, item, cat_kind):
        app = self.app
        if not app.cats:
            return
        away = app.house is None and (app.is_hidden() or app.user_idle > 90)
        if away:
            # nobody looking: the cat keeps it (the 💌 stays over its head) and runs over when you are back
            self.held.append((pid, item, cat_kind))
            if item[0] == "say" and app.is_hidden():
                app.notify("%s 说" % self.nick_of(pid), item[1][:120])
            return
        self.tell(pid, item, cat_kind)

    def tell(self, pid, item, cat_kind):
        app = self.app
        c = self.cat_for(cat_kind)
        if c is None:
            return
        nick = self.nick_of(pid)
        if item[0] == "say":
            pv = any(m["pid"] == pid and m.get("pv") and self.say_text(m) == item[1] for m in self.unread)
            head = ("📩 %s悄悄说：" if pv else "📩 %s：") % nick
            parts = bubble_chunks(c, item[1], len(head))
            lines = [head + parts[0]] + parts[1:]
            if app.house is not None:              # in the house: the house cat says it, just as long
                t = 0.0
                for line, d in zip(lines, self.msg_durs(lines)):
                    c.say(line, d, t)
                    t += d + 0.3
                return
            c.seek_user("msg", text=lines[0], after=lines[1:], durs=self.msg_durs(lines))
            return
        line, fx, pose = EMOTE_DO.get(item[1], ("%s ✨", "sparkle", None))
        if item[1] == "nuzzle":
            c.seek_user("visit", text=line % nick)
            c.spawn("heart", 2)
            return
        busy = c.state in ("seek", "present")          # still telling an earlier message: emote after it
        if app.house is None and pose and c.is_free() and c.platform is None:
            c.interrupt()
            c.set_state(pose, 3.0)
        c.say(line % nick, 4.0, 6.0 if busy else 0.0)
        c.spawn(fx, 3 if fx == "heart" else 1)
        if item[1] in ("heart", "nuzzle"):
            app.play_sound("purr", c)

    # ---- unread / read --------------------------------------------------------------------------------
    @property
    def unread(self):
        return self.cfg.setdefault("unread", [])

    def unread_for(self, c):
        return [m for m in self.unread if self.cat_for(m.get("cat")) is c]

    def mark_read(self, msgs):
        """These were seen: drop them from the unread list and tell their senders (✓ 已读)."""
        if not msgs:
            return
        ids = {id(m) for m in msgs}
        self.cfg["unread"] = [m for m in self.unread if id(m) not in ids]
        by = {}
        for m in msgs:
            if m.get("u"):
                by.setdefault(m["pid"], []).append(m["u"])
        if self.link is not None:
            for pid, uids in by.items():
                self.link.read(pid, uids)
        self.app.save()

    def cat_clicked(self, c):
        """Clicking a cat: hear the waiting messages again / open the chat window to answer."""
        now = time.monotonic()
        if self.reply_until.get(c.kind, 0) > now and not self.unread_for(c):
            self.reply_until.pop(c.kind, None)
            if c.badge and c.badge.startswith("💬"):
                c.badge = None
            self.open_window()
            return True
        msgs = self.unread_for(c)
        if not msgs:
            return False
        b = c.bubble
        if c.state in ("seek", "present") and b and b.get("sticky"):
            # it is telling them right now: that counts as read
            total = sum(1 for _ in msgs)
            self.mark_read(msgs)
            self.reply_until[c.kind] = now + max(0.0, b["until"] - now) + 3.0 * total + 25.0
            return True
        c.interrupt()
        if c.platform is not None:
            c.leave_platform()
        t = 0.0
        for m in msgs[-8:]:
            head = ("📩 %s悄悄说：" if m.get("pv") else "📩 %s：") % self.nick_of(m["pid"])
            parts = bubble_chunks(c, self.say_text(m), len(head))
            lines = [head + parts[0]] + parts[1:]
            for line, d in zip(lines, self.msg_durs(lines)):
                c.say(line, d, t, sticky=True)
                t += d + 0.3
        c.set_state("present", t + 1.0, reason="msg")
        c.spawn("mail")
        c.badge = None
        self.mark_read(msgs)
        self.reply_until[c.kind] = now + t + 25.0
        return True

    def update_badges(self):
        app = self.app
        now = time.monotonic()
        for c in app.cats:
            msgs = self.unread_for(c)
            want = None
            if msgs and not (c.state in ("seek", "present") and c.bubble):
                names = list(dict.fromkeys(self.nick_of(m["pid"]) for m in msgs))
                if len(names) > 1:
                    want = "💌 %s让我给你带话，快来看" % "、".join(names[:3])
                elif len(msgs) > 1:
                    want = "💌 %s让我给你带了 %d 句话，快来看" % (names[0], len(msgs))
                else:
                    want = "💌 %s让我给你带句话，快来看" % names[0]
            elif self.reply_until.get(c.kind, 0) > now and not c.bubble:
                want = "💬 回个话？点我"
            if want is not None:
                c.badge = want
            elif c.badge and (c.badge.startswith("💌") or c.badge.startswith("💬 回个话")):
                c.badge = None

    def windows(self):
        return []

    def dismiss_visitors(self):
        pass

    # ---- per frame --------------------------------------------------------------------------------------
    def tick(self, dt):
        app = self.app
        self.n += 1
        if not app.cats:
            return
        if self.n % 5 == 0 and app.house is None:
            self.update_badges()
        if not self.held:
            return
        away = app.house is None and (app.is_hidden() or app.user_idle > 90)
        if away:
            return
        held, self.held = self.held, []
        delay = 0
        for pid, item, cat in held[-12:]:
            QTimer.singleShot(delay, lambda p=pid, it=item, k=cat: self.tell(p, it, k))
            if item[0] == "say":
                delay += int(1000 * (sum(self.msg_durs(bubble_chunks(app.cats[0], item[1], 8))) + 3))
            else:
                delay += 1500

    # ---- chat log ---------------------------------------------------------------------------------------
    def add_log(self, who, text, kind="chat", ts=None, extra=None):
        lg = self.cfg.setdefault("log", [])
        row = [round(ts or time.time()), who, text, kind]
        if extra:
            row.append(extra)
        lg.append(row)
        del lg[:-LOG_MAX]
        if self.win is not None:
            self.win.show_log()

    def delete_log_rows(self, idxs):
        """Delete lines from this computer's chat history (others keep theirs). A deleted message that was
        still unread is dropped from the unread list too."""
        lg = self.cfg.setdefault("log", [])
        gone = set(i for i in idxs if 0 <= i < len(lg))
        uids = {lg[i][4].get("u") for i in gone if len(lg[i]) > 4 and isinstance(lg[i][4], dict)}
        self.cfg["log"] = [r for i, r in enumerate(lg) if i not in gone]
        if uids:
            self.cfg["unread"] = [m for m in self.unread if m.get("u") not in uids]
        self.app.save()

    # ---- sending -----------------------------------------------------------------------------------------
    def send_chat(self, text, cat_kind, to=None):
        text = " ".join((text or "").split())[:400]
        if not text or self.link is None:
            return False
        uid = self.link.chat(text, cat_kind, to=to or None)
        self.add_log("me", text, "chat", None, {"u": uid or "", "to": to or "", "read": []})
        app = self.app
        targets = [to] if to else self.known_peers()
        if app.cats and not app.is_hidden() and targets and not any(self.online(p) for p in targets):
            c = next((c for c in app.cats if c.kind == cat_kind), app.cats[0])
            who = self.nick_of(to) if to else self.peer_word()
            c.say(random.choice(["%s现在不在，等TA上线就能看到啦～" % who,
                                 "先帮你记着，TA上线就会听到～"]), 3.0)
        return True

    def send_emote(self, kind, cat_kind="", to=None):
        if self.link is None:
            return
        self.link.emote(kind, cat_kind or (self.app.cats[0].kind if self.app.cats else ""), to=to or None)
        self.add_log("me", "%s %s" % EMOTE[kind], "emote", None, {"to": to or ""})

    def set_status(self, text):
        text = (text or "").strip()[:40]
        self.cfg["status"] = text
        self.app.save()
        if self.link is not None:
            self.link.set_status(text)
        self.refresh()

    def peer_word(self):
        ids = self.known_peers()
        return self.nick_of(ids[0]) if len(ids) == 1 else "大家"

    # ---- UI ------------------------------------------------------------------------------------------------
    def refresh(self):
        if self.win is not None:
            self.win.refresh()

    def open_window(self):
        from . import system
        system.mac_activate()
        if self.win is None:
            self.win = LinkWindow(self)
        self.win.show_log()                  # shows which ones are new before they count as read
        self.win.show()
        self.win.raise_()
        self.win.activateWindow()
        if self.unread:
            self.mark_read(list(self.unread))
        self.win.refresh()

    def fill_menu(self, m):
        app = self.app
        lm = app.styled_menu("🌐 远程串门", m)
        if self.link is None:
            if DL.valid_code(self.cfg.get("code", "")):
                app.add(lm, "重新连接房间 %s" % self.cfg["code"], lambda: self.connect())
            app.add(lm, "创建房间…", lambda: self.room_dialog(True))
            app.add(lm, "加入房间…", lambda: self.room_dialog(False))
            app.add(lm, "这是什么？", lambda: HelpDialog(None).exec())
        else:
            app.add(lm, self.state_text(), lambda: None, enabled=False)
            app.add(lm, "💬 聊天窗口…", self.open_window)
            em = app.styled_menu("发表情", lm)
            for k, e, n in EMOTES:
                app.add(em, "%s  %s" % (e, n), lambda k=k: self.send_emote(k), enabled=True)
            lm.addMenu(em)
            sm = app.styled_menu("我的状态", lm)
            cur = self.cfg.get("status", "")
            for s in STATUSES:
                app.add(sm, s, lambda s=s: self.set_status(s), cur == s)
            app.add(sm, "清除状态", lambda: self.set_status(""), not cur)
            lm.addMenu(sm)
            lm.addSeparator()
            app.add(lm, "复制房间码  %s" % self.link.code,
                    lambda: QGuiApplication.clipboard().setText(self.link.code if self.link else ""))
            app.add(lm, "断开（下次手动重连）", lambda: self.disconnect(False))
            app.add(lm, "离开并忘掉这个房间", lambda: self.disconnect(True))
        m.addMenu(lm)

    def room_dialog(self, create):
        from . import system
        system.mac_activate()
        d = RoomDialog(self, create)
        if d.exec():
            nick = d.nick.text().strip()[:12]
            if nick:
                self.cfg["nick"] = nick
            self.connect(d.code())
            self.open_window()


# ======================================================================================================
# windows
# ======================================================================================================
HELP_HTML = """
<h3>远程串门是什么</h3>
<p>和不在身边的朋友连在一起：你发的话，会由<b>对方桌面上的猫</b>跑过去说给 TA 听（你可以选让 TA 的三花猫还是狸花猫说）；
TA 发的话，也由你自己的猫跑来告诉你。还能看到对方在不在线、TA 的状态（上课中、忙碌…），互相发表情（比心、蹭蹭、晚安…），
表情也是由对方的猫做出来。</p>
<h3>怎么连</h3>
<ol>
<li>一个人点 <b>创建房间</b>，把房间码（像 <code>7K3P-9QXA-M2RT</code>）用微信 / 短信发给对方。</li>
<li>对方点 <b>加入房间</b>，填进去。两边就连上了，以后打开猫猫会自动重连。</li>
</ol>
<p>不需要设置路由器、不需要公网 IP，家里、宿舍、学校、咖啡店的网络都能用。</p>
<h3>网络是怎么走的</h3>
<ul>
<li><b>中转</b>：消息经过公共推送服务 ntfy.sh（HTTPS 443 端口，和打开网页一样，校园网一般不拦）。
对方关机时发的话会在服务器上保留几个小时，TA 一开机，猫就会把“留言”转告给 TA。</li>
<li><b>直连</b>：两边都有 IPv6 时会自动打通直连，之后聊天不经过服务器、更快。连不上也没关系，会自动用中转。
第一次连接时 Windows 可能弹出“Windows 安全中心警报”，点“允许访问”就能用直连；点取消也没关系，只是一直走中转。</li>
<li><b>备用中转</b>：ntfy.sh 用不了时自动换到公共 MQTT 服务（8883 端口，有的校园网会拦，那就只能等 ntfy 恢复）。</li>
</ul>
<h3>隐私</h3>
<p>内容用房间码加密，服务器只看到一串乱码；房间码相当于密码，只发给信任的人。
在“离开并忘掉这个房间”之后，旧房间码就不会再连了；想换一个就重新创建。</p>
<h3>小提示</h3>
<ul>
<li>免费的 ntfy.sh 每个网络每天大约能发 250 条消息，正常聊天用不完；校园网很多人共用一个出口时偶尔会超，
超了会自动换备用中转。</li>
<li>消息不会错过：猫说完以后，头上会一直挂着“💌 小明让我给你带句话，快来看”，直到你点它——点一下它就把没读的话从头再说一遍，
说完问你“💬 回个话？点我”。气泡按字数停 8–20 秒，鼠标停在猫身上时不会消失。你离开电脑时，猫先替你收着，你一动鼠标它就跑过来说。</li>
<li>对方点开或打开聊天窗口后，你这边那条消息后面会显示“✓ 小明已读”。</li>
<li>聊天记录只存在你自己的电脑上：聊天窗口里每条后面的 ✕ 删一条，“清空聊天记录”全部删掉，都不影响别人那边。</li>
<li>一个房间可以进好几个人（同一个房间码）。聊天窗口里可以选“发给所有人”或“只发给某个人”（悄悄话，只有那个人的猫会说），
右边能看到每个人在不在线、在忙什么、是直连还是中转。</li>
<li>小屋模式下，消息由小屋里的猫转告。</li>
</ul>
"""


class HelpDialog(QDialog):
    def __init__(self, parent):
        super().__init__(parent)
        self.setWindowTitle("远程串门")
        self.setStyleSheet(CSS)
        lay = QVBoxLayout(self)
        tb = QTextBrowser()
        tb.setHtml(HELP_HTML)
        lay.addWidget(tb)
        row = QHBoxLayout()
        row.addStretch(1)
        ok = QPushButton("知道了")
        ok.clicked.connect(self.accept)
        row.addWidget(ok)
        lay.addLayout(row)
        self.resize(560, 560)


class RoomDialog(QDialog):
    def __init__(self, hub, create):
        super().__init__(None)
        self.hub, self.create = hub, create
        self.setWindowTitle("创建房间" if create else "加入房间")
        self.setStyleSheet(CSS)
        lay = QVBoxLayout(self)
        t = QLabel("把房间码发给朋友" if create else "填上朋友发来的房间码")
        t.setObjectName("title")
        lay.addWidget(t)
        if create:
            self.the_code = DL.new_code()
            code = QLabel(self.the_code)
            code.setObjectName("code")
            code.setTextInteractionFlags(Qt.TextSelectableByMouse)
            row = QHBoxLayout()
            row.addWidget(code, 1)
            b = QPushButton("复制")
            b.clicked.connect(lambda: (QGuiApplication.clipboard().setText(self.the_code), b.setText("已复制 ✓")))
            row.addWidget(b)
            lay.addLayout(row)
            h = QLabel("用微信 / 短信把这串码发给对方，对方在“🌐 远程串门 → 加入房间”里填上就连上了。")
        else:
            self.edit = QLineEdit()
            self.edit.setPlaceholderText("例如 7K3P-9QXA-M2RT")
            self.edit.textChanged.connect(self.check)
            lay.addWidget(self.edit)
            h = QLabel("大小写、空格和横线都不要紧。")
        h.setObjectName("hint")
        h.setWordWrap(True)
        lay.addWidget(h)
        row = QHBoxLayout()
        row.addWidget(QLabel("我的昵称"))
        self.nick = QLineEdit(hub.cfg.get("nick", ""))
        self.nick.setPlaceholderText("对方看到的名字，比如 小林")
        self.nick.setMaxLength(12)
        row.addWidget(self.nick, 1)
        lay.addLayout(row)
        row = QHBoxLayout()
        hb = QPushButton("这是什么？")
        hb.clicked.connect(lambda: HelpDialog(self).exec())
        row.addWidget(hb)
        row.addStretch(1)
        cancel = QPushButton("取消")
        cancel.clicked.connect(self.reject)
        self.ok = QPushButton("开始" if create else "加入")
        self.ok.setDefault(True)
        self.ok.clicked.connect(self.accept)
        row.addWidget(cancel)
        row.addWidget(self.ok)
        lay.addLayout(row)
        if not create:
            self.check()
        self.setMinimumWidth(440)

    def check(self):
        self.ok.setEnabled(DL.valid_code(self.edit.text()))

    def code(self):
        return self.the_code if self.create else self.edit.text()


class LinkWindow(QWidget):
    def __init__(self, hub):
        super().__init__(None, Qt.Window)
        self.hub = hub
        self.setObjectName("linkroot")
        self.setWindowTitle("远程串门")
        self.setStyleSheet(CSS)
        self.setAttribute(Qt.WA_StyledBackground, True)
        lay = QVBoxLayout(self)
        top = QHBoxLayout()
        self.title = QLabel("远程串门")
        self.title.setObjectName("title")
        top.addWidget(self.title)
        top.addStretch(1)
        self.code_lb = QLabel("")
        self.code_lb.setObjectName("state")
        self.code_lb.setTextInteractionFlags(Qt.TextSelectableByMouse)
        top.addWidget(self.code_lb)
        lay.addLayout(top)
        self.state = QLabel("")
        self.state.setObjectName("state")
        self.state.setWordWrap(True)
        lay.addWidget(self.state)
        mid = QHBoxLayout()
        self.logv = QTextBrowser()
        self.logv.setOpenLinks(False)
        self.logv.anchorClicked.connect(self.on_link)
        mid.addWidget(self.logv, 1)
        self.members = QLabel("")
        self.members.setObjectName("members")
        self.members.setWordWrap(True)
        self.members.setAlignment(Qt.AlignTop | Qt.AlignLeft)
        self.members.setFixedWidth(170)
        self.members.setTextFormat(Qt.RichText)
        mid.addWidget(self.members)
        lay.addLayout(mid, 1)
        row = QHBoxLayout()
        for k, e, n in EMOTES:
            b = QPushButton(e)
            b.setObjectName("emote")
            b.setToolTip(n)
            b.clicked.connect(lambda _=False, k=k: self.emote(k))
            row.addWidget(b)
        row.addStretch(1)
        lay.addLayout(row)
        row = QHBoxLayout()
        self.to = QComboBox()
        self.to_ids = None
        row.addWidget(self.to)
        self.who = QComboBox()
        for kind in ("calico", "tabby"):
            self.who.addItem("让TA的%s说" % KIND_NAME[kind], kind)
        row.addWidget(self.who)
        self.edit = QLineEdit()
        self.edit.setPlaceholderText("想对朋友说的话…（回车发送，由TA桌面上的猫说出来）")
        self.edit.setMaxLength(400)
        self.edit.returnPressed.connect(self.send)
        row.addWidget(self.edit, 1)
        b = QPushButton("发送")
        b.clicked.connect(self.send)
        row.addWidget(b)
        lay.addLayout(row)
        row = QHBoxLayout()
        row.addWidget(QLabel("我的状态"))
        self.status = QComboBox()
        self.status.setEditable(True)
        self.status.addItems([""] + STATUSES)
        self.status.setCurrentText(hub.cfg.get("status", ""))
        self.status.lineEdit().setPlaceholderText("写点什么，或选一个")
        self.status.lineEdit().returnPressed.connect(lambda: hub.set_status(self.status.currentText()))
        self.status.activated.connect(lambda _i: hub.set_status(self.status.currentText()))
        row.addWidget(self.status, 1)
        row.addWidget(QLabel("昵称"))
        self.nick = QLineEdit(hub.cfg.get("nick", ""))
        self.nick.setMaxLength(12)
        self.nick.setFixedWidth(110)
        self.nick.editingFinished.connect(self.set_nick)
        row.addWidget(self.nick)
        lay.addLayout(row)
        row = QHBoxLayout()
        self.conn_btn = QPushButton("")
        self.conn_btn.clicked.connect(self.toggle_conn)
        row.addWidget(self.conn_btn)
        copy = QPushButton("复制房间码")
        copy.clicked.connect(lambda: QGuiApplication.clipboard().setText(self.hub.cfg.get("code", "")))
        row.addWidget(copy)
        hb = QPushButton("说明")
        hb.clicked.connect(lambda: HelpDialog(self).exec())
        row.addWidget(hb)
        row.addStretch(1)
        clr = QPushButton("清空聊天记录")
        clr.setToolTip("只清空你这台电脑上的记录，不影响别人")
        clr.clicked.connect(self.clear_log)
        row.addWidget(clr)
        lay.addLayout(row)
        f = QFont(hub.app.font)
        f.setPixelSize(13)
        self.setFont(f)
        self.resize(660, 540)
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.refresh)
        self.timer.start(2000)

    def set_nick(self):
        n = self.nick.text().strip()[:12]
        if n != self.hub.cfg.get("nick", ""):
            self.hub.cfg["nick"] = n
            self.hub.app.save()
            if self.hub.link is not None:
                self.hub.link.say_hello(True)

    def toggle_conn(self):
        if self.hub.link is None:
            self.hub.connect()
        else:
            self.hub.disconnect(False)

    def emote(self, k):
        if self.hub.link is None:
            return
        self.hub.send_emote(k, self.who.currentData() or "", self.to.currentData() or None)

    def send(self):
        if self.hub.send_chat(self.edit.text(), self.who.currentData() or "", self.to.currentData() or None):
            self.edit.clear()

    def fill_targets(self):
        ids = self.hub.known_peers()
        names = [(pid, self.hub.nick_of(pid)) for pid in ids]
        if names == self.to_ids:
            return
        cur = self.to.currentData()
        self.to_ids = names
        self.to.blockSignals(True)
        self.to.clear()
        self.to.addItem("发给所有人", "")
        for pid, nick in names:
            self.to.addItem("只发给 %s" % nick, pid)
        k = self.to.findData(cur) if cur else 0
        self.to.setCurrentIndex(max(0, k))
        self.to.blockSignals(False)
        self.to.setVisible(len(names) > 1 or bool(cur))

    def fill_members(self):
        hub, lk = self.hub, self.hub.link
        rows = ["<div style='color:#b0672a;font-weight:600'>房间里的人</div>",
                "<div>🙂 %s（我）%s</div>" % (esc(hub.my_nick()), ("<br><span style='color:#9a8a80'>%s</span>" %
                                                              esc(hub.cfg.get("status", ""))) if hub.cfg.get("status") else "")]
        for pid in hub.known_peers():
            on = hub.online(pid)
            how = ""
            if on and lk is not None:
                how = "直连" if lk.direct.path(pid) is not None else "中转"
            st = hub.peer_status(pid)
            rows.append("<div style='margin-top:6px'>%s %s<br><span style='color:#9a8a80'>%s%s</span></div>" % (
                "🟢" if on else "⚪", esc(hub.nick_of(pid)), ("在线 · " + how) if on else "不在线",
                (" · " + esc(st)) if st else ""))
        if not hub.known_peers():
            rows.append("<div style='color:#9a8a80;margin-top:6px'>还没有人进来，把房间码发给朋友吧</div>")
        self.members.setText("".join(rows))

    def refresh(self):
        hub = self.hub
        lk = hub.link
        self.code_lb.setText(("房间 " + hub.cfg.get("code", "")) if hub.cfg.get("code") else "")
        if lk is None:
            self.state.setText("没有连接。" + ("点“连接”回到房间。" if DL.valid_code(hub.cfg.get("code", "")) else
                                          "请从猫咪的右键菜单 → 去哪儿 → 🌐 远程串门 创建或加入房间。"))
            self.conn_btn.setText("连接")
            self.conn_btn.setEnabled(DL.valid_code(hub.cfg.get("code", "")))
        else:
            parts = []
            for pid in hub.known_peers():
                st = hub.peer_status(pid)
                parts.append("%s %s%s" % (hub.nick_of(pid), "🟢 在线" if hub.online(pid) else "⚪ 不在线",
                                          ("（%s）" % st) if st else ""))
            on = [hub.nick_of(p) for p in lk.online_peers()]
            self.state.setText("连接方式：%s　|　%s" % (PATH_TEXT.get(lk.path(), "…"),
                                                   ("%s 在线" % "、".join(on)) if on else "现在没有别人在线"))
            self.conn_btn.setText("断开")
            self.conn_btn.setEnabled(True)
        self.fill_targets()
        self.fill_members()
        if self.isVisible() and self.isActiveWindow() and hub.unread:
            hub.mark_read(list(hub.unread))

    def on_link(self, url):
        """✕ after a line: delete that line from this computer's history."""
        parts = url.toString().split(":")
        if len(parts) == 3 and parts[0] == "del":
            lg = self.hub.cfg.get("log", [])
            try:
                i, ts = int(parts[1]), int(parts[2])
            except ValueError:
                return
            if 0 <= i < len(lg) and lg[i][0] == ts:
                self.hub.delete_log_rows([i])
        self.show_log()

    def clear_log(self):
        from PySide6.QtWidgets import QMessageBox
        if not self.hub.cfg.get("log"):
            return
        r = QMessageBox.question(self, "清空聊天记录", "把这台电脑上的聊天记录全部删掉？\n（只删你自己的记录，别人那边不受影响）")
        if r == QMessageBox.Yes:
            self.hub.delete_log_rows(list(range(len(self.hub.cfg.get("log", [])))))
            self.show_log()

    def show_log(self):
        hub = self.hub
        rows = []
        unread = {m.get("u") for m in hub.unread if m.get("u")}
        lg = hub.cfg.get("log", [])
        first = max(0, len(lg) - 80)
        for idx, row in enumerate(lg[first:], first):
            ts, who, text, kind = row[:4]
            dl = (" <a href='del:%d:%d' style='color:#cdbdb2;text-decoration:none' title='删除这条'>✕</a>"
                  % (idx, ts))
            ex = row[4] if len(row) > 4 and isinstance(row[4], dict) else {}
            t = time.strftime("%m-%d %H:%M", time.localtime(ts))
            tx = esc(text)
            if kind == "sys":
                rows.append("<div style='color:#a8968c'>%s　%s %s%s</div>" % (t, esc(hub.nick_of(who)), tx, dl))
            elif who == "me":
                to = ex.get("to")
                tag = ("（悄悄话 → %s）" % esc(hub.nick_of(to))) if to else ""
                mark = ""
                if kind == "chat" and ex.get("u"):
                    rd = ex.get("read") or []
                    if rd:
                        mark = "　<span style='color:#4f9a5a'>✓ %s已读</span>" % esc("、".join(hub.nick_of(p) for p in rd))
                    else:
                        mark = "　<span style='color:#b8a89c'>未读</span>"
                rows.append("<div style='color:#6b5a50'><span style='color:#b8a89c'>%s</span>　<b>我</b>%s：%s%s%s</div>"
                            % (t, tag, tx, mark, dl))
            else:
                tag = "（留言）" if kind == "missed" else ""
                if ex.get("pv"):
                    tag += "（悄悄话）"
                new = "　<span style='color:#e0603a'>● 新</span>" if ex.get("u") in unread else ""
                rows.append("<div style='color:#7a3f22'><span style='color:#b8a89c'>%s</span>　<b>%s</b>%s：%s%s%s</div>"
                            % (t, esc(hub.nick_of(who)), tag, tx, new, dl))
        self.logv.setHtml("".join(rows) or "<div style='color:#a8968c'>还没有消息。</div>")
        sb = self.logv.verticalScrollBar()
        sb.setValue(sb.maximum())

    def closeEvent(self, e):
        if self.hub.win is self:
            self.hub.win = None
        self.timer.stop()
        self.deleteLater()
        super().closeEvent(e)
