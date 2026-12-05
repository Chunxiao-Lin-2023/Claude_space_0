# -*- coding: utf-8 -*-
"""Natural-language task parser (Chinese + English), a line-by-line port of DeskTodo's SmartParser.

Examples
  明天下午3点 开会 !! #work     -> "开会", tomorrow 15:00, medium priority, tag work
  周五 交报告 !!!               -> "交报告", this Friday, high priority
  每周一 9点 周会                -> weekly on Monday 09:00
  30分钟后 喝水 / in 2h stretch -> exact time, reminder fires then
  call mom fri 7pm, dentist 10/15 3pm, gym next monday 18:30, pay rent every month
"""

import calendar
import datetime as _dt
import re
import sys
import traceback

from .model import (DAILY, MONTHLY, NONE, WEEKDAYS, WEEKLY, YEARLY, add_months, advance, iso, next_weekday,
                    week_start)

O = re.I
CNC = "[零〇一二两三四五六七八九十]"
NUM = r"(\d{1,2}|[零〇一二两三四五六七八九十]{1,3})"
WD = "([一二三四五六日天1-7])"
EN_WD = r"(mon(?:day)?|tues?(?:day)?|wed(?:nesday)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)"
EN_MON = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)"
PERIOD = "(凌晨|早上|早晨|清晨|上午|中午|午后|下午|傍晚|晚上|夜里|夜间|晚|早)?"
TAG_RE = r"[#＃]([\w\-]+)"
WD_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
MON_KEYS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]


class ParseResult:
    def __init__(self):
        self.title = ""
        self.due = None
        self.has_time = False
        self.priority = 0
        self.tags = []
        self.repeat = NONE


class _S:
    """Mutable working string; take() removes the first match (replacing it with a space)."""

    def __init__(self, s):
        self.s = s

    def take(self, pattern):
        m = re.search(pattern, self.s, O)
        if not m:
            return None
        self.s = self.s[:m.start()] + " " + self.s[m.end():]
        return m


def cn_num(s):
    try:
        return int(s)
    except ValueError:
        pass
    digits = "零一二三四五六七八九"
    result = cur = 0
    for ch in s:
        c = "二" if ch == "两" else ("零" if ch == "〇" else ch)
        if c == "十":
            result += (cur or 1) * 10
            cur = 0
            continue
        i = digits.find(c)
        if i < 0:
            return -1
        cur = i
    return result + cur


def cn_weekday(s):
    i = "一二三四五六日".find(s)
    if i >= 0:
        return i + 1
    if s == "天":
        return 7
    try:
        v = int(s)
        return v if 1 <= v <= 7 else 1
    except ValueError:
        return 1


def en_index(s, keys):
    s = s.lower()
    for i, k in enumerate(keys):
        if s.startswith(k):
            return i + 1
    return -1


def make_date(y, mo, d):
    if not (1 <= y <= 9998 and 1 <= mo <= 12) or not 1 <= d <= calendar.monthrange(y, mo)[1]:
        return None
    return _dt.datetime(y, mo, d)


def upcoming(mo, d, today):
    x = make_date(today.year, mo, d)
    if x is None or x < today:
        x = make_date(today.year + 1, mo, d)
    return x


def day_of_month(today, d):
    m0 = _dt.datetime(today.year, today.month, 1)
    for k in range(13):
        mm = add_months(m0, k)
        if 1 <= d <= calendar.monthrange(mm.year, mm.month)[1]:
            x = _dt.datetime(mm.year, mm.month, d)
            if x >= today:
                return x
    return today


def default_hour(period):
    return {"凌晨": 6, "早上": 8, "早晨": 8, "清晨": 8, "早": 8, "上午": 9, "中午": 12, "下午": 15, "午后": 15,
            "傍晚": 18}.get(period, 20)


def adjust_hour(h, period, ampm, explicit24, minute):
    """-> (hour, minute)"""
    if h == 24:
        return 23, 59
    if ampm is not None:
        pm = ampm.lower().startswith("p")
        if pm and h < 12:
            h += 12
        elif not pm and h == 12:
            h = 0
        return h, minute
    if period is not None:
        if period in ("夜里", "夜间"):
            if h <= 5:
                return h, minute
            return (h + 12 if h < 12 else h), minute
        if period in ("下午", "午后", "傍晚", "晚上", "晚"):
            if h == 12:
                return 23, 59
            return (h + 12 if h < 12 else h), minute
        if period == "中午":
            return (h + 12 if 1 <= h <= 5 else h), minute
        if period == "凌晨":
            return (0 if h == 12 else h), minute
        return h, minute
    if not explicit24 and 1 <= h <= 6:      # "3点开会" almost always means 15:00
        h += 12
    return h, minute


def parse(text, now=None, default_today=False):
    """Never raises: if anything goes wrong the whole text becomes the title, so a task is never lost."""
    now = now or _dt.datetime.now()
    try:
        return _parse(text, now, default_today)
    except Exception:
        traceback.print_exc(file=sys.stderr)
        r = ParseResult()
        r.title = (text or "").strip()
        if default_today:
            r.due = _dt.datetime(now.year, now.month, now.day)
        return r


def _parse(text, now, default_today):
    r = ParseResult()
    text = (text or "").replace("　", " ").strip()
    s = _S(" " + text + " ")
    today = _dt.datetime(now.year, now.month, now.day)
    st = {"date": None, "hour": -1, "minute": 0, "period": None, "exact": False}
    rep_wd = rep_day = -1

    # ---- tags
    while True:
        m = s.take(TAG_RE)
        if not m:
            break
        tag = m.group(1)
        if not any(t.lower() == tag.lower() for t in r.tags):
            r.tags.append(tag)

    # ---- priority:  !!! high  !! medium  ! low   or  !高 !中 !低 / !high !med !low
    m = s.take(r"(?<=\s)[!！](高|中|低|high|medium|med|low)(?=\s)")
    if m:
        w = m.group(1).lower()
        r.priority = 3 if w in ("高", "high") else (2 if (w == "中" or w.startswith("med")) else 1)
    else:
        m = s.take(r"[!！]{2,3}(?=\s)")
        if m:
            r.priority = len(m.group(0))
        elif s.take(r"(?<=\s)[!！](?=\s)"):
            r.priority = 1

    # ---- repeat
    if s.take(r"每个?工作日|工作日|\bevery\s+weekdays?\b|\bweekdays\b"):
        r.repeat = WEEKDAYS
    elif s.take(r"每一?天|每日|天天|\bevery\s*day\b|\bdaily\b"):
        r.repeat = DAILY
    elif s.take("每个?周末"):
        r.repeat, rep_wd = WEEKLY, 6
    else:
        m = s.take("每个?(?:周|星期|礼拜)" + WD + "?")
        if m:
            r.repeat = WEEKLY
            if m.group(1):
                rep_wd = cn_weekday(m.group(1))
        else:
            m = s.take(r"\bevery\s+" + EN_WD + r"\b")
            if m:
                r.repeat, rep_wd = WEEKLY, en_index(m.group(1), WD_KEYS)
            elif s.take(r"\bevery\s+week\b|\bweekly\b"):
                r.repeat = WEEKLY
            else:
                m = s.take("每个?月(?:" + NUM + "[日号])?")
                if m:
                    r.repeat = MONTHLY
                    if m.group(1):
                        rep_day = cn_num(m.group(1))
                elif s.take(r"\bevery\s+month\b|\bmonthly\b"):
                    r.repeat = MONTHLY
                elif s.take(r"每年|\bevery\s+year\b|\byearly\b|\bannually\b"):
                    r.repeat = YEARLY

    # ---- relative:  30分钟后 / 两个小时后 / 3天后 / in 20 min / in 2h / in 3 days
    m = (s.take(r"(\d+|半|" + CNC + r"{1,3})\s*个?\s*(分钟|分|小时|钟头|天|周|星期|月)(?:之)?后")
         or s.take(r"\bin\s+(\d+|an?|half\s+an?)\s*(minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|months?)\b"))
    if m:
        _relative(m.group(1), m.group(2), now, st)

    # ---- dates
    if st["date"] is None:
        _parse_date(s, today, st)

    # ---- times
    if st["hour"] < 0:
        _parse_time(s, st)

    # ---- a period on its own: 明天下午 / 今晚 / this evening
    if st["hour"] < 0:
        pp = st["period"]
        if pp is None:
            m = s.take("凌晨|早上|早晨|清晨|上午|中午|下午|傍晚|晚上")
            if m:
                pp = m.group(0)
        if pp is None:
            m = s.take(r"\b(?:this\s+|in\s+the\s+)?(morning|afternoon|evening)\b")
            if m:
                w = m.group(1).lower()
                pp = "上午" if w == "morning" else ("下午" if w == "afternoon" else "晚上")
        if pp is not None:
            st["hour"] = default_hour(pp)

    # ---- assemble
    date = st["date"]
    from_repeat = False
    if r.repeat != NONE and date is None:
        from_repeat = True
        if r.repeat == WEEKLY:
            date = next_weekday(today, rep_wd) if rep_wd > 0 else today
        elif r.repeat == MONTHLY:
            date = day_of_month(today, rep_day) if rep_day > 0 else today
        elif r.repeat == WEEKDAYS:
            date = today if iso(today) <= 5 else next_weekday(today, 1)
        else:
            date = today
    if st["hour"] >= 0:
        base = _dt.datetime(date.year, date.month, date.day) if date is not None else today
        d = base + _dt.timedelta(hours=st["hour"], minutes=st["minute"])
        if not st["exact"]:
            if date is None and d <= now:
                d += _dt.timedelta(days=1)                         # "3点" after 3pm -> tomorrow
            elif from_repeat:
                while d <= now:
                    d = advance(d, r.repeat)
        r.due, r.has_time = d, True
    elif date is not None:
        r.due = _dt.datetime(date.year, date.month, date.day)
    elif default_today:
        r.due = today

    # ---- title
    title = re.sub(r"\s+", " ", s.s).strip()
    title = re.sub(r"(?:\s+(?:at|on|by|in|due|for|from))+$", "", title, flags=O).strip()
    title = re.sub("^的", "", title).strip()
    title = title.strip(" ,，、;；:：-—~。.")
    if not title:
        title = re.sub(r"[#＃][\w\-]+|[!！]+", "", text).strip()
    r.title = title
    if r.priority == 0:
        if re.search(r"紧急|尽快|马上|\burgent\b|\basap\b", title, O):
            r.priority = 3
        elif re.search(r"重要|\bimportant\b", title, O):
            r.priority = 2
    return r


def _relative(num, unit, now, st):
    num = num.lower().strip()
    unit = unit.lower()
    if num == "半" or num.startswith("half"):
        n = 0.5
    elif num in ("a", "an"):
        n = 1
    else:
        n = cn_num(num)
    if n <= 0:
        return
    mins = -1
    days = -1
    if unit == "月" or unit.startswith("mo"):
        d = _dt.datetime(now.year, now.month, now.day)
        st["date"] = add_months(d, int(max(1, n)))
        return
    if unit in ("分钟", "分") or unit.startswith("m"):
        mins = n
    elif unit in ("小时", "钟头") or unit.startswith("h"):
        mins = n * 60
    elif unit == "天" or unit.startswith("d"):
        if n < 1:
            mins = n * 1440
        else:
            days = int(n)
    else:
        days = int(max(1, round(n * 7)))                            # weeks
    if mins > 0:
        t = now + _dt.timedelta(minutes=mins)
        st.update(date=t, hour=t.hour, minute=t.minute, exact=True)
    elif days > 0:
        st["date"] = _dt.datetime(now.year, now.month, now.day) + _dt.timedelta(days=days)


def _parse_date(s, today, st):
    def D(n):
        return today + _dt.timedelta(days=n)

    if s.take("大后天"):
        st["date"] = D(3)
        return
    if s.take("后天"):
        st["date"] = D(2)
        return
    m = s.take("明早|明晚|明天|明日")
    if m:
        st["date"] = D(1)
        if m.group(0) == "明早":
            st["period"] = "早上"
        elif m.group(0) == "明晚":
            st["period"] = "晚上"
        return
    m = s.take("今早|今晚|今夜|今天|今日")
    if m:
        st["date"] = today
        if m.group(0) == "今早":
            st["period"] = "早上"
        elif m.group(0) in ("今晚", "今夜"):
            st["period"] = "晚上"
        return
    if s.take(r"\bday\s+after\s+tomorrow\b"):
        st["date"] = D(2)
        return
    if s.take(r"\b(?:tomorrow|tmrw?|tmr)\b"):
        st["date"] = D(1)
        return
    if s.take(r"\btonight\b"):
        st["date"], st["period"] = today, "晚上"
        return
    if s.take(r"\btoday\b"):
        st["date"] = today
        return
    m = s.take("下下个?(?:周|星期|礼拜)" + WD)
    if m:
        st["date"] = week_start(today) + _dt.timedelta(days=14 + cn_weekday(m.group(1)) - 1)
        return
    m = s.take("下个?(?:周|星期|礼拜)" + WD)
    if m:
        st["date"] = week_start(today) + _dt.timedelta(days=7 + cn_weekday(m.group(1)) - 1)
        return
    if s.take("下个?周末"):
        st["date"] = week_start(today) + _dt.timedelta(days=12)
        return
    if s.take(r"(?:这个?|本)?周末|\b(?:this\s+)?weekend\b"):
        st["date"] = today if iso(today) >= 6 else week_start(today) + _dt.timedelta(days=5)
        return
    m = s.take("(?:这个?|本)?(?:周|星期|礼拜)" + WD)
    if m:
        st["date"] = next_weekday(today, cn_weekday(m.group(1)))
        return
    if s.take("下个?(?:周|星期|礼拜)") or s.take(r"\bnext\s+week\b"):
        st["date"] = week_start(today) + _dt.timedelta(days=7)
        return
    m = s.take(r"\bnext\s+" + EN_WD + r"\b")
    if m:
        st["date"] = week_start(today) + _dt.timedelta(days=7 + en_index(m.group(1), WD_KEYS) - 1)
        return
    m = (s.take(r"\b(?:this\s+|on\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b")
         or s.take(r"\b(?:this\s+|on\s+)?(mon|tues?|wed|thur?s?|fri)\b")
         or s.take(r"\b(?:this|on)\s+(sat|sun)\b"))
    if m:
        st["date"] = next_weekday(today, en_index(m.group(1), WD_KEYS))
        return
    m = s.take("下个?月(?:" + NUM + "[日号])?")
    if m:
        first = add_months(_dt.datetime(today.year, today.month, 1), 1)
        d = cn_num(m.group(1)) if m.group(1) else 1
        st["date"] = make_date(first.year, first.month, d) or first
        return
    if s.take(r"\bnext\s+month\b"):
        st["date"] = add_months(_dt.datetime(today.year, today.month, 1), 1)
        return
    if s.take(r"月底|\bend\s+of\s+(?:the\s+)?month\b"):
        st["date"] = _dt.datetime(today.year, today.month, calendar.monthrange(today.year, today.month)[1])
        return
    m = s.take(r"(?<!\d)(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)")
    if m:
        st["date"] = make_date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
        return
    m = s.take(r"(?:(\d{4})年)?" + NUM + "月" + NUM + "[日号]?")
    if m:
        mo, d = cn_num(m.group(2)), cn_num(m.group(3))
        st["date"] = make_date(int(m.group(1)), mo, d) if m.group(1) else upcoming(mo, d, today)
        return
    m = s.take(r"\b" + EN_MON + r"[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b")
    if m:
        st["date"] = upcoming(en_index(m.group(1), MON_KEYS), int(m.group(2)), today)
        return
    m = s.take(r"\b(\d{1,2})(?:st|nd|rd|th)?\s+" + EN_MON + r"[a-z]*\b")
    if m:
        st["date"] = upcoming(en_index(m.group(2), MON_KEYS), int(m.group(1)), today)
        return
    m = s.take(r"(?<![\d/:.])(\d{1,2})/(\d{1,2})(?![\d/:])")
    if m:
        st["date"] = upcoming(int(m.group(1)), int(m.group(2)), today)
        return
    m = s.take(r"(?<![\d月])(\d{1,2})[号日]|(?<![\d月])(" + CNC + "{1,3})号")
    if m:
        d = cn_num(m.group(1) if m.group(1) else m.group(2))
        if 1 <= d <= 31:
            st["date"] = day_of_month(today, d)


def _parse_time(s, st):
    pp, ampm, h, mi, e24 = st["period"], None, -1, 0, False
    m = s.take(PERIOD + r"\s*" + NUM + r"\s*[点點时](?:\s*(半|一刻|三刻|\d{1,2}|" + CNC + r"{1,3})\s*分?)?钟?")
    if m:
        if m.group(1):
            pp = m.group(1)
        h = cn_num(m.group(2))
        if m.group(3):
            mp = m.group(3)
            mi = {"半": 30, "一刻": 15, "三刻": 45}.get(mp)
            if mi is None:
                mi = cn_num(mp)
    else:
        m = s.take(PERIOD + r"\s*(?<![\d:：])(\d{1,2})[:：](\d{2})(?![\d:：])\s*(am|pm|a\.m\.|p\.m\.)?(?![a-z])")
        if m:
            if m.group(1):
                pp = m.group(1)
            hs = m.group(2)
            h, mi = int(hs), int(m.group(3))
            if m.group(4):
                ampm = m.group(4)
            e24 = (len(hs) == 2 and hs[0] == "0") or h >= 13
        else:
            m = s.take(r"\b(?:at\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)(?![a-z])")
            if m:
                h = int(m.group(1))
                if m.group(2):
                    mi = int(m.group(2))
                ampm = m.group(3)
            else:
                m = s.take(r"\bat\s+(\d{1,2})(?::(\d{2}))?\b")
                if m:
                    h = int(m.group(1))
                    if m.group(2):
                        mi = int(m.group(2))
                elif s.take(r"\bnoon\b"):
                    h, e24 = 12, True
                elif s.take(r"\bmidnight\b"):
                    h, mi, e24 = 23, 59, True
    if 0 <= h <= 24 and 0 <= mi < 60:
        st["hour"], st["minute"] = adjust_hour(h, pp, ampm, e24, mi)


def to_text(t):
    """Canonical text used when editing a task; parse() reads it back losslessly."""
    parts = [t.title]
    if t.due is not None:
        parts.append(t.due.strftime("%Y-%m-%d"))
        if t.has_time:
            parts.append(t.due.strftime("%H:%M"))
    if t.priority > 0:
        parts.append("!" * t.priority)
    parts += ["#" + tag for tag in t.tags]
    rep = {DAILY: "every day", WEEKDAYS: "every weekday", WEEKLY: "every week", MONTHLY: "every month",
           YEARLY: "every year"}.get(t.repeat)
    if rep:
        parts.append(rep)
    return " ".join(parts)
