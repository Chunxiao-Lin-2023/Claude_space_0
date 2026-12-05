# -*- coding: utf-8 -*-
"""藏起来 for a while: reading "45 / 1.5小时 / 16:30 / 下午4点半" and the small 自定义 window."""

import datetime
import re

from PySide6.QtCore import Qt
from PySide6.QtWidgets import QDialog, QHBoxLayout, QLabel, QLineEdit, QPushButton, QVBoxLayout

from .desk_visit import CSS

CN = {"零": 0, "一": 1, "二": 2, "两": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9}


def cn_number(s):
    """一 .. 九十九 -> digits (only what people type for times)."""
    def one(m):
        t = m.group(0)
        if "十" in t:
            a, _, b = t.partition("十")
            return str((CN.get(a, 1) if a else 1) * 10 + (CN.get(b, 0) if b else 0))
        return str(CN[t]) if t in CN else t
    return re.sub(r"[一二两三四五六七八九]?十[一二三四五六七八九]?|[零一二两三四五六七八九]", one, s)


def parse_when(text, now=None):
    """-> datetime when the cats come back, or None if it can't be read. Durations up to 24 h;
    a clock time already past today means tomorrow."""
    now = now or datetime.datetime.now()
    s = (text or "").strip().lower().replace("：", ":").replace("　", " ")
    s = s.replace("个半小时", ".5小时").replace("个小时", "小时").replace("钟头", "小时")
    s = s.replace("半小时", "30分钟") if s.startswith("半小时") else s
    s = cn_number(s)
    s = re.sub(r"\s+", "", s)
    if not s:
        return None
    # a clock time: 16:30, 4:30pm, 下午4点半, 9点, 明天8点15
    m = re.fullmatch(r"(明天|今天|今晚)?(凌晨|早上|上午|中午|下午|傍晚|晚上)?(\d{1,2})(?::(\d{1,2})|点(半|(\d{1,2})分?)?)?"
                     r"(am|pm)?", s)
    if m and not (m.group(4) or "点" in s or m.group(7)):
        m = None                                # a bare number is a number of minutes
    if m:
        day, part, hh = m.group(1), m.group(2) or "", int(m.group(3))
        mm = int(m.group(4) or (30 if m.group(5) == "半" else (m.group(6) or 0)))
        ampm = m.group(7)
        if (part in ("下午", "傍晚", "晚上") or day == "今晚" or ampm == "pm") and hh < 12:
            hh += 12
        elif part == "中午" and hh < 6:
            hh += 12
        elif ampm == "am" and hh == 12:
            hh = 0
        if not (0 <= hh < 24 and 0 <= mm < 60):
            return None
        when = now.replace(hour=hh, minute=mm, second=0, microsecond=0)
        if not part and not ampm and not day and 0 < hh < 12 and when <= now \
                and when + datetime.timedelta(hours=12) > now:
            when += datetime.timedelta(hours=12)  # "4点" at 11:30 means this afternoon
        if day == "明天":
            when += datetime.timedelta(days=1)
        elif when <= now:
            when += datetime.timedelta(days=1)
        return when
    # a duration: 45, 45分钟, 1.5h, 2小时, 1小时30分, 1h30m
    m = re.fullmatch(r"(?:(\d+(?:\.\d+)?)(?:小时|h|hr|hrs|hour|hours))?(?:(\d+(?:\.\d+)?)(?:分钟|分|m|min|mins|minutes)?)?"
                     r"(?:后|以后)?", s)
    if m and (m.group(1) or m.group(2)):
        mins = float(m.group(1) or 0) * 60 + float(m.group(2) or 0)
        if 0 < mins <= 24 * 60:
            return (now + datetime.timedelta(minutes=mins)).replace(microsecond=0)
    return None


def left_text(seconds):
    """How long is left, as people say it: 3 分钟 / 1 小时 5 分 / 不到 1 分钟."""
    if seconds < 60:
        return "不到 1 分钟"
    m = max(1, int(round(seconds / 60.0)))
    if m < 60:
        return "%d 分钟" % m
    h, m = divmod(m, 60)
    return "%d 小时" % h + (" %d 分" % m if m else "")


def when_text(when, now=None):
    now = now or datetime.datetime.now()
    day = "" if when.date() == now.date() else ("明天 " if when.date() == now.date() + datetime.timedelta(days=1)
                                                 else when.strftime("%m-%d "))
    return day + when.strftime("%H:%M")


class HideDialog(QDialog):
    """自定义…: how long (or until when) and, optionally, what to remind me of when they come back."""

    def __init__(self, last_when="", last_note=""):
        super().__init__(None, Qt.Dialog | Qt.WindowStaysOnTopHint)
        self.setWindowTitle("藏起来")
        self.setStyleSheet(CSS)
        self.when = None
        lay = QVBoxLayout(self)
        t = QLabel("藏多久，或者藏到几点？")
        t.setObjectName("title")
        lay.addWidget(t)
        self.edit = QLineEdit(last_when)
        self.edit.setPlaceholderText("45　·　1.5小时　·　16:30　·　下午4点半")
        self.edit.textChanged.connect(self.check)
        lay.addWidget(self.edit)
        self.preview = QLabel("")
        self.preview.setObjectName("state")
        lay.addWidget(self.preview)
        lay.addSpacing(4)
        lay.addWidget(QLabel("到点时提醒我（可选）"))
        self.note = QLineEdit(last_note)
        self.note.setMaxLength(40)
        self.note.setPlaceholderText("比如：去开会 / 拿外卖 / 休息一下")
        lay.addWidget(self.note)
        h = QLabel("填了的话，到点猫会跑过来提醒你（像闹钟一样）；不填就只是悄悄回来。")
        h.setObjectName("hint")
        h.setWordWrap(True)
        lay.addWidget(h)
        row = QHBoxLayout()
        row.addStretch(1)
        cancel = QPushButton("取消")
        cancel.clicked.connect(self.reject)
        self.ok = QPushButton("藏起来")
        self.ok.setDefault(True)
        self.ok.clicked.connect(self.accept)
        row.addWidget(cancel)
        row.addWidget(self.ok)
        lay.addLayout(row)
        self.setMinimumWidth(340)
        self.check()
        self.edit.setFocus()
        self.edit.selectAll()

    def check(self):
        now = datetime.datetime.now()
        self.when = parse_when(self.edit.text(), now)
        if self.when is not None:
            self.preview.setText("→ %s 出来（%s 后）" % (when_text(self.when, now),
                                                        left_text((self.when - now).total_seconds())))
        elif self.edit.text().strip():
            self.preview.setText("看不懂，试试 45、1.5小时 或 16:30")
        else:
            self.preview.setText("")
        self.ok.setEnabled(self.when is not None)
