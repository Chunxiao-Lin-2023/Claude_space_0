# -*- coding: utf-8 -*-
"""Task model, date helpers and the smart grouping used by the four views (Today / Upcoming / All / Done)."""

import calendar
import datetime as _dt
import uuid

from .i18n import EN_MON3, EN_WD3, T, ZH_WD, zh

NONE, DAILY, WEEKDAYS, WEEKLY, MONTHLY, YEARLY = range(6)
TODAY, UPCOMING, ALL, DONE, SHARED = range(5)


def new_id():
    return uuid.uuid4().hex[:12]


class Task:
    __slots__ = ("id", "title", "due", "has_time", "priority", "tags", "repeat", "done", "created", "completed",
                 "remind_at", "reminded")

    def __init__(self):
        self.id = new_id()
        self.title = ""
        self.due = None              # datetime (date-only tasks use 00:00)
        self.has_time = False
        self.priority = 0            # 0 none, 1 low, 2 medium, 3 high
        self.tags = []
        self.repeat = NONE
        self.done = False
        self.created = _dt.datetime.now().replace(microsecond=0)
        self.completed = None
        self.remind_at = None
        self.reminded = False

    def clone(self):
        t = Task.__new__(Task)
        for k in Task.__slots__:
            setattr(t, k, getattr(self, k))
        t.tags = list(self.tags)
        return t

    def has_tag(self, tag):
        tl = tag.lower()
        return any(x.lower() == tl for x in self.tags)

    def as_dict(self):
        """Plain snapshot (the format the cats use)."""
        return {"id": self.id, "title": self.title, "due": self.due, "has_time": self.has_time,
                "priority": self.priority, "tags": list(self.tags), "repeat": str(self.repeat), "done": self.done,
                "remind_at": self.remind_at}


# ---------------------------------------------------------------------------------- dates
def iso(d):
    return d.isoweekday()


def week_start(d):
    d = _dt.datetime(d.year, d.month, d.day)
    return d - _dt.timedelta(days=iso(d) - 1)


def next_weekday(today, wd):
    today = _dt.datetime(today.year, today.month, today.day)
    return today + _dt.timedelta(days=(wd - iso(today) + 7) % 7)


def add_months(d, n):
    """Like .NET AddMonths: keeps the time of day and clamps the day to the month's length."""
    m = d.month - 1 + n
    y = d.year + m // 12
    m = m % 12 + 1
    day = min(d.day, calendar.monthrange(y, m)[1])
    return d.replace(year=y, month=m, day=day)


def add_years(d, n):
    y = d.year + n
    return d.replace(year=y, day=min(d.day, calendar.monthrange(y, d.month)[1]))


def advance(d, r):
    if r == DAILY:
        return d + _dt.timedelta(days=1)
    if r == WEEKDAYS:
        d = d + _dt.timedelta(days=1)
        while iso(d) > 5:
            d += _dt.timedelta(days=1)
        return d
    if r == WEEKLY:
        return d + _dt.timedelta(days=7)
    if r == MONTHLY:
        return add_months(d, 1)
    if r == YEARLY:
        return add_years(d, 1)
    return d


def next_occurrence(due, r, now):
    d = advance(due, r)
    guard = 0
    while d.date() < now.date() and guard < 5000:
        d = advance(d, r)
        guard += 1
    return d


def floor_day(d):
    return _dt.datetime(d.year, d.month, d.day)


def format_due(due, has_time, now, long_form):
    diff = (due.date() - now.date()).days
    if diff == 0:
        s = T("due.today")
    elif diff == 1:
        s = T("due.tomorrow")
    elif diff == -1:
        s = T("due.yesterday")
    elif zh():
        wd = ZH_WD[due.weekday()]
        if 1 < diff < 7:
            s = "%s %d月%d日" % (wd, due.month, due.day) if long_form else wd
        elif due.year == now.year:
            s = "%d月%d日 %s" % (due.month, due.day, wd) if long_form else "%d月%d日" % (due.month, due.day)
        else:
            s = "%d年%d月%d日" % (due.year, due.month, due.day)
    else:
        wd, mon = EN_WD3[due.weekday()], EN_MON3[due.month - 1]
        if 1 < diff < 7:
            s = "%s, %s %d" % (wd, mon, due.day) if long_form else wd
        elif due.year == now.year:
            s = "%s, %s %d" % (wd, mon, due.day) if long_form else "%s %d" % (mon, due.day)
        else:
            s = "%s %d, %d" % (mon, due.day, due.year)
    if has_time:
        s += " " + due.strftime("%H:%M")
    return s


def ordinal(n):
    if 11 <= n % 100 <= 13:
        return "%dth" % n
    return "%d%s" % (n, {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th"))


def repeat_label(r, due, detailed):
    if r == DAILY:
        return T("rep.daily")
    if r == WEEKDAYS:
        return T("rep.weekdays")
    if r == WEEKLY:
        if detailed and due is not None:
            return T("rep.weekly") + " · " + (ZH_WD[due.weekday()] if zh() else EN_WD3[due.weekday()])
        return T("rep.weekly")
    if r == MONTHLY:
        if detailed and due is not None:
            return T("rep.monthly") + " · " + ("%d日" % due.day if zh() else ordinal(due.day))
        return T("rep.monthly")
    if r == YEARLY:
        if detailed and due is not None:
            return T("rep.yearly") + " · " + ("%d月%d日" % (due.month, due.day) if zh()
                                              else "%s %d" % (EN_MON3[due.month - 1], due.day))
        return T("rep.yearly")
    return ""


def priority_name(p):
    return T("pri.%d" % max(0, min(3, p)))


# ---------------------------------------------------------------------------------- sorting & views
def _key_active(t):
    has = t.due is not None
    return (0 if has else 1,
            t.due.date() if has else _dt.date.max,
            0 if (has and t.has_time) else 1,
            t.due if (has and t.has_time) else _dt.datetime.min,
            -t.priority, t.created)


ORDER = {}          # task id -> position the user dragged it to (TodoApp.order; lower = higher up)


def sort_active(items):
    """Tasks the user arranged by dragging keep that order; the rest follow, sorted by date / time / priority."""
    items.sort(key=lambda t: (0, ORDER[t.id], ()) if t.id in ORDER else (1, 0.0, _key_active(t)))


def drop_date(key, today):
    """Where a task dragged into this group goes: ("date", datetime or None), ("list", list id) or None (no drop)."""
    if key in ("today",):
        return "date", floor_day(today)
    if key == "tomorrow":
        return "date", floor_day(today) + _dt.timedelta(days=1)
    if key.startswith("d") and key[1:].isdigit():
        return "date", floor_day(today) + _dt.timedelta(days=int(key[1:]))
    if key == "nodate":
        return "date", None
    if key == "week":
        return "date", floor_day(today) + _dt.timedelta(days=2)
    if key == "later":
        return "date", floor_day(today) + _dt.timedelta(days=8)
    if key == "overdue":
        return "date", floor_day(today) - _dt.timedelta(days=1)
    if key.startswith("L:"):
        return "list", key[2:]
    return None                                  # finished tasks: no dropping there


def sort_done(items):
    items.sort(key=lambda t: t.completed or t.created, reverse=True)


class Row:
    __slots__ = ("kind", "key", "text", "sub", "meta_due", "count", "danger", "collapsed", "has_meta",
                 "due_today", "due_overdue", "task", "y", "h")

    def __init__(self, kind):
        self.kind = kind            # 0 header, 1 task, 2 empty state
        self.key = self.text = self.sub = self.meta_due = None
        self.count = 0
        self.danger = self.collapsed = self.has_meta = self.due_today = self.due_overdue = False
        self.task = None
        self.y = self.h = 0


def build_rows(tasks, tab, tag, now, just_done, collapsed, shared=None, lists=(), cur_list=None):
    """shared: task id -> shared list id (those tasks only show in the 共享 view);
    lists: [(list id, name)]; cur_list: show only that list in the 共享 view."""
    today = now.date()
    groups = {}
    shared = shared or {}

    def get(key, title, rank, danger=False, time_only=False, done_group=False):
        g = groups.get(key)
        if g is None:
            g = groups[key] = {"key": key, "title": title, "rank": rank, "danger": danger, "time_only": time_only,
                               "done": done_group, "items": []}
        return g

    if tab == SHARED and tag is None:
        return shared_rows(tasks, now, just_done, collapsed, shared, lists, cur_list)
    mode = ALL if tag is not None else tab
    for t in tasks:
        if tag is not None and not t.has_tag(tag):
            continue
        if t.id in shared and tag is None:
            continue
        active = (not t.done) or t.id in just_done
        has = t.due is not None
        diff = (t.due.date() - today).days if has else 0
        if tag is not None and not active:
            get("tagdone", T("grp.completed"), 9, done_group=True)["items"].append(t)
            continue
        if mode == TODAY:
            if active and has and diff < 0:
                get("overdue", T("grp.overdue"), 0, danger=True)["items"].append(t)
            elif active and has and diff == 0:
                get("today", T("grp.today"), 1, time_only=True)["items"].append(t)
            elif not active and t.completed is not None and t.completed.date() == today:
                get("done", T("grp.completed"), 9, done_group=True)["items"].append(t)
        elif mode == UPCOMING:
            if not active or not has or diff <= 0:
                continue
            if diff == 1:
                get("tomorrow", T("grp.tomorrow"), 1, time_only=True)["items"].append(t)
            elif diff <= 7:
                if zh():
                    title = "%s · %d月%d日" % (ZH_WD[t.due.weekday()], t.due.month, t.due.day)
                else:
                    from .i18n import EN_WD
                    title = "%s · %s %d" % (EN_WD[t.due.weekday()], EN_MON3[t.due.month - 1], t.due.day)
                get("d%d" % diff, title, diff, time_only=True)["items"].append(t)
            else:
                get("later", T("grp.later"), 99)["items"].append(t)
        elif mode == ALL:
            if not active:
                continue
            if not has:
                get("nodate", T("grp.nodate"), 6)["items"].append(t)
            elif diff < 0:
                get("overdue", T("grp.overdue"), 0, danger=True)["items"].append(t)
            elif diff == 0:
                get("today", T("grp.today"), 1, time_only=True)["items"].append(t)
            elif diff == 1:
                get("tomorrow", T("grp.tomorrow"), 2, time_only=True)["items"].append(t)
            elif diff <= 7:
                get("week", T("grp.week"), 3)["items"].append(t)
            else:
                get("later", T("grp.later"), 4)["items"].append(t)
        else:
            if not t.done:
                continue
            c = (t.completed or t.created).date()
            if c == today:
                get("c0", T("grp.today"), 0, done_group=True)["items"].append(t)
            elif c == today - _dt.timedelta(days=1):
                get("c1", T("grp.yesterday"), 1, done_group=True)["items"].append(t)
            elif c > today - _dt.timedelta(days=7):
                get("c2", T("grp.last7"), 2, done_group=True)["items"].append(t)
            else:
                get("c3", T("grp.earlier"), 3, done_group=True)["items"].append(t)

    rows = []
    for g in sorted(groups.values(), key=lambda g: g["rank"]):
        if g["done"]:
            sort_done(g["items"])
        else:
            sort_active(g["items"])
        h = Row(0)
        h.key, h.text, h.count, h.danger = g["key"], g["title"], len(g["items"]), g["danger"]
        h.collapsed = g["key"] in collapsed
        rows.append(h)
        if h.collapsed:
            continue
        for t in g["items"]:
            rows.append(task_row(t, g["time_only"], now))
    if not groups:
        rows.append(empty_row(tab, tag))
    return rows


def shared_rows(tasks, now, just_done, collapsed, shared, lists, cur_list):
    order = {lid: i for i, (lid, _) in enumerate(lists)}
    names = dict(lists)
    groups = {}
    for t in tasks:
        lid = shared.get(t.id)
        if lid is None or lid not in names or (cur_list is not None and lid != cur_list):
            continue
        active = (not t.done) or t.id in just_done
        key = ("L:" + lid) if active else ("D:" + lid if cur_list is not None else "D:")
        g = groups.get(key)
        if g is None:
            if active:
                g = groups[key] = {"key": key, "title": names[lid], "rank": order[lid], "done": False, "items": [],
                                   "lid": lid}
            else:
                g = groups[key] = {"key": key, "title": T("grp.completed"), "rank": 999, "done": True, "items": [],
                                   "lid": lid if cur_list is not None else None}
        g["items"].append(t)
    if cur_list is None:                        # every list gets its header, even an empty one
        for lid, name in lists:
            groups.setdefault("L:" + lid, {"key": "L:" + lid, "title": name, "rank": order[lid], "done": False,
                                           "items": [], "lid": lid})
    elif cur_list in names:
        groups.setdefault("L:" + cur_list, {"key": "L:" + cur_list, "title": names[cur_list], "rank": 0,
                                            "done": False, "items": [], "lid": cur_list})
    rows = []
    for g in sorted(groups.values(), key=lambda g: g["rank"]):
        (sort_done if g["done"] else sort_active)(g["items"])
        h = Row(0)
        h.key, h.text, h.count = g["key"], g["title"], len(g["items"])
        h.sub = g["lid"]                       # the header of a list shows who is there
        # finished tasks start folded away ("+key" in collapsed means the user opened them)
        h.collapsed = (g["key"] in collapsed) if not g["done"] else ("+" + g["key"]) not in collapsed
        rows.append(h)
        if h.collapsed:
            continue
        for t in g["items"]:
            rows.append(task_row(t, False, now))
    if not lists:
        r = Row(2)
        r.text, r.sub = T("empty.shared"), T("empty.shared.sub")
        rows.append(r)
    return rows


def task_row(t, time_only, now):
    r = Row(1)
    r.task, r.key = t, t.id
    if t.due is not None:
        r.due_overdue = (not t.done) and (t.due < now if t.has_time else t.due.date() < now.date())
        r.due_today = t.due.date() == now.date()
        if time_only:
            r.meta_due = t.due.strftime("%H:%M") if t.has_time else None
        else:
            r.meta_due = format_due(t.due, t.has_time, now, False)
    r.has_meta = r.meta_due is not None or t.repeat != NONE or bool(t.tags)
    return r


def empty_row(tab, tag):
    r = Row(2)
    if tag is not None:
        r.text, r.sub = T("empty.tag", tag=tag), T("empty.tag.sub", tag=tag)
    else:
        key = {TODAY: "today", UPCOMING: "upcoming", ALL: "all"}.get(tab, "done")
        r.text, r.sub = T("empty." + key), T("empty.%s.sub" % key)
    return r


def count_for(tasks, tab, today=None, shared=None):
    """-> (count, overdue) of open tasks for a tab."""
    today = today or _dt.date.today()
    shared = shared or {}
    n = over = 0
    for t in tasks:
        if t.done:
            continue
        if tab == SHARED:
            if t.id in shared:
                n += 1
            continue
        if t.id in shared:
            continue
        has = t.due is not None
        d = t.due.date() if has else None
        if tab == TODAY and has and d <= today:
            n += 1
            if d < today:
                over += 1
        elif tab == UPCOMING and has and d > today:
            n += 1
        elif tab == ALL:
            n += 1
    return n, over
