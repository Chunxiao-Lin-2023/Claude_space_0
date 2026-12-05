# -*- coding: utf-8 -*-
"""User-visible strings (English as in the original DeskTodo, plus Chinese)."""

LANG = {"code": "en"}

_S = {
    # tabs & groups
    "tab.today": ("Today", "今天"), "tab.upcoming": ("Upcoming", "以后"), "tab.all": ("All", "全部"),
    "tab.done": ("Done", "已完成"),
    "grp.overdue": ("Overdue", "已过期"), "grp.today": ("Today", "今天"), "grp.completed": ("Completed", "已完成"),
    "grp.tomorrow": ("Tomorrow", "明天"), "grp.later": ("Later", "更晚"), "grp.nodate": ("No date", "无日期"),
    "grp.week": ("Next 7 days", "未来 7 天"), "grp.yesterday": ("Yesterday", "昨天"),
    "grp.last7": ("Last 7 days", "最近 7 天"), "grp.earlier": ("Earlier", "更早"),
    # hints
    "hint.0": ("Try:  下午3点 开会 !! #work   ·   call mom 7pm", "试试：下午3点 开会 !! #工作   ·   明天 交报告"),
    "hint.1": ("Try:  周五 交报告   ·   next mon 9:30 standup", "试试：周五 交报告   ·   下周一 9:30 组会"),
    "hint.2": ("Try:  买牛奶   ·   每周一 9点 周会 #lab", "试试：买牛奶   ·   每周一 9点 周会 #lab"),
    "hint.3": ("Add a task…", "添加任务…"),
    "hint.tag": ("New tasks here get #{tag} automatically", "在这里添加的任务会自动带上 #{tag}"),
    "hint.quick": ("Try:  明天下午3点 开会 !! #work   ·   in 30 min stretch   ·   每周一 9点 周会",
                   "试试：明天下午3点 开会 !! #工作   ·   30分钟后 喝水   ·   每周一 9点 周会"),
    "input.add": ("Add a task…", "添加任务…"), "input.edit": ("Edit task…", "编辑任务…"),
    "input.editing": ("Enter to save · Esc to cancel", "回车保存 · Esc 取消"),
    "input.nodate_add": ("No date · Enter to add", "无日期 · 回车添加"),
    "input.nodate_save": ("No date · Enter to save", "无日期 · 回车保存"),
    "input.tab": ("Tab ↹", "Tab ↹"),
    # greetings & dates
    "greet.night": ("Good night", "夜深了"), "greet.morning": ("Good morning", "早上好"),
    "greet.afternoon": ("Good afternoon", "下午好"), "greet.evening": ("Good evening", "晚上好"),
    "due.today": ("Today", "今天"), "due.tomorrow": ("Tomorrow", "明天"), "due.yesterday": ("Yesterday", "昨天"),
    "due.prefix": ("Due ", "截止 "),
    "rep.daily": ("Daily", "每天"), "rep.weekdays": ("Weekdays", "工作日"), "rep.weekly": ("Weekly", "每周"),
    "rep.monthly": ("Monthly", "每月"), "rep.yearly": ("Yearly", "每年"),
    "pri.0": ("None", "无"), "pri.1": ("Low", "低"), "pri.2": ("Medium", "中"), "pri.3": ("High", "高"),
    "pri.suffix": (" priority", "优先级"),
    "nodate": ("No date", "无日期"),
    # empty states
    "empty.tag": ("No tasks tagged #{tag} yet", "还没有 #{tag} 的任务"),
    "empty.tag.sub": ("Anything you add while this tag is selected gets #{tag} automatically.",
                      "选中这个标签时添加的任务会自动带上 #{tag}。"),
    "empty.today": ("All clear for today", "今天的事都清空啦"),
    "empty.today.sub": ("Add one above, e.g.  下午3点 开会 !! #work", "在上面输入，例如：下午3点 开会 !! #工作"),
    "empty.upcoming": ("Nothing coming up", "接下来没有安排"),
    "empty.upcoming.sub": ("Tasks with a future date show up here.", "有未来日期的任务会出现在这里。"),
    "empty.all": ("No tasks yet", "还没有任务"),
    "empty.all.sub": ("Type a task above and press Enter.", "在上面输入任务，按回车添加。"),
    "empty.done": ("Nothing completed yet", "还没有完成的任务"),
    "empty.done.sub": ("Finished tasks are kept here.", "完成的任务会保存在这里。"),
    # footer & header
    "foot.none": ("Nothing scheduled today", "今天没有安排"),
    "foot.all": ("All done for today — nice!", "今天的都完成了，真棒！"),
    "foot.progress": ("{done} of {total} done today", "今天完成 {done} / {total}"),
    "hotkey": ("Ctrl+Alt+T  quick add", "Ctrl+Alt+T  快速添加"),
    "tip.pin.on": ("Unpin (stop staying on top)", "取消置顶"), "tip.pin.off": ("Keep on top", "置顶"),
    "snack.subsdone": ("All steps done — finish the task?", "子任务都完成了，要把这个任务标成完成吗？"),
    "snack.finish": ("Done", "完成"),
    "sub.add": ("Add a step", "添加子任务"), "sub.hint": ("Enter adds another · Esc stops", "回车再加一条 · Esc 结束"),
    "tip.sub.del": ("Remove this step", "删除这个子任务"),
    "exp.left": ("in {n} days", "还有 {n} 天"), "exp.left1": ("tomorrow", "明天"), "exp.today": ("today", "今天"),
    "exp.over": ("{n} days overdue", "已过期 {n} 天"), "exp.created": ("Created {d}", "创建于 {d}"),
    "exp.remind": ("Reminder {t}", "提醒 {t}"),
    "tip.tags": ("Tags & filter", "标签与筛选"), "tip.add": ("New task  (Ctrl+N, or just start typing)", "新建任务（Ctrl+N，或者直接打字）"),
    "m.minimize": ("Minimize  (Ctrl+M)", "最小化（Ctrl+M）"),
    "tip.more": ("Menu", "菜单"), "tip.min": ("Minimize  (Ctrl+M)", "最小化（Ctrl+M）"),
    "tip.close": ("Hide to tray (keeps reminding you)", "隐藏到托盘（仍会提醒）"),
    "tip.check.done": ("Mark as not done", "标记为未完成"), "tip.check": ("Mark as done", "标记为完成"),
    "tip.postpone": ("Move to tomorrow", "推到明天"), "tip.delete": ("Delete", "删除"),
    "tip.tag": ("Show only #{tag}", "只看 #{tag}"),
    "tip.addtag": ("Create a tag", "新建标签"),
    "tip.tagchip": ("Show tasks tagged #{tag}  (right-click for options)", "查看 #{tag} 的任务（右键更多）"),
    # snack
    "snack.completed": ("Completed", "已完成"), "snack.next": ("Done · next: {when}", "已完成 · 下一次：{when}"),
    "snack.deleted": ("Deleted “{t}”", "已删除“{t}”"), "snack.moved": ("Moved to {when}", "已改到 {when}"),
    "snack.cleared": ("Cleared {n} completed task(s)", "已清除 {n} 个完成的任务"),
    "snack.undo": ("Undo", "撤销"), "snack.nothing": ("Nothing to undo", "没有可撤销的操作"),
    "snack.added": ("Added · {when}", "已添加 · {when}"), "snack.show": ("Show", "查看"),
    "snack.tagdel": ("Deleted tag #{tag}", "已删除标签 #{tag}"),
    # menus
    "m.complete": ("Complete", "完成"), "m.uncomplete": ("Mark as not done", "标记为未完成"),
    "m.edit": ("Edit", "编辑"), "m.today": ("Today", "今天"), "m.tomorrow": ("Tomorrow", "明天"),
    "m.nextweek": ("Next week", "下周"), "m.pick": ("Pick a date…", "选择日期…"),
    "m.nodate": ("Remove date", "去掉日期"), "m.priority": ("Priority", "优先级"), "m.tags": ("Tags", "标签"),
    "m.newtag": ("New tag…", "新建标签…"), "m.delete": ("Delete", "删除"),
    "m.mode.0": ("Normal window", "普通窗口"), "m.mode.1": ("Always on top", "总在最前"),
    "m.mode.2": ("Stick to desktop", "贴在桌面上"), "m.opacity": ("Opacity", "不透明度"),
    "m.theme": ("Theme", "主题"), "m.theme.0": ("Follow system", "跟随系统"), "m.theme.1": ("Light", "浅色"),
    "m.theme.2": ("Dark", "深色"), "m.remind": ("Remind me", "提前提醒"), "m.remind.0": ("At the due time", "到点时"),
    "m.remind.n": ("{n} min before", "提前 {n} 分钟"), "m.clear": ("Clear completed", "清除已完成"),
    "m.autostart": ("Start at login", "开机自启动"), "m.tips": ("Input tips…", "输入技巧…"),
    "m.lang": ("Language", "语言"), "m.datadir": ("Data folder…", "数据文件夹…"),
    "m.cats": ("Open the cats", "打开猫咪"), "m.cats.close": ("Close the cats", "关闭猫咪"),
    "m.launch": ("When starting, open", "启动时打开"),
    "m.launch.both": ("Cats and To-do", "猫咪和待办"), "m.launch.cats": ("Cats only", "只开猫咪"),
    "m.launch.todo": ("To-do only", "只开待办"), "m.launch.ask": ("Ask every time", "每次询问"),
    "m.exit": ("Exit", "退出"), "m.exit.todo": ("Close To-do", "关闭待办"), "m.exit.all": ("Exit all", "全部退出"),
    "app.name": ("PawPals To-do", "猫猫咕咕待办"),
    "m.open": ("Open To-do", "打开待办"), "m.quick": ("Quick add", "快速添加"),
    "m.show": ("Show tasks tagged #{tag}", "查看 #{tag} 的任务"), "m.showall": ("Show all tasks", "显示全部任务"),
    "m.rename": ("Rename…", "重命名…"), "m.color": ("Color", "颜色"), "m.auto": ("Automatic", "自动"),
    "m.deltag": ("Delete tag…", "删除标签…"),
    "color.0": ("Indigo", "靛蓝"), "color.1": ("Green", "绿"), "color.2": ("Amber", "琥珀"), "color.3": ("Pink", "粉"),
    "color.4": ("Sky", "天蓝"), "color.5": ("Violet", "紫"), "color.6": ("Red", "红"), "color.7": ("Teal", "青"),
    "addtag.new": ("+ New tag", "+ 新标签"), "addtag": ("+ Tag", "+ 标签"),
    "addtag.hint": ("group tasks by project, place, person…", "按项目、地点、人分组…"),
    # dialogs
    "dlg.newtag": ("New tag", "新建标签"), "dlg.rename": ("Rename #{tag}", "重命名 #{tag}"),
    "dlg.tagname": ("Tag name (letters, numbers, - and _):", "标签名（字母、数字、- 和 _）："),
    "dlg.deltag": ("Remove #{tag} from {n} task(s)?\n\nThe tasks themselves are kept.",
                   "要从 {n} 个任务上去掉 #{tag} 吗？\n\n任务本身会保留。"),
    "dlg.deltag.title": ("Delete tag", "删除标签"), "dlg.pick": ("Pick a date", "选择日期"),
    "dlg.datadir": ("Choose the to-do data folder", "选择待办数据文件夹"),
    "dlg.datadir.done": ("To-do data now lives in:\n{path}", "待办数据现在放在：\n{path}"),
    # toasts
    "toast.reminder": ("REMINDER", "提醒"), "toast.done": ("Done", "完成"), "toast.10": ("10 min", "10 分钟后"),
    "toast.60": ("1 hour", "1 小时后"), "toast.open": ("Open", "打开"), "toast.added": ("ADDED", "已添加"),
    "toast.tips": ("INPUT TIPS", "输入技巧"), "toast.gotit": ("Got it", "知道了"),
    "toast.tasks.none": ("Nothing new today", "今天没有新任务"), "toast.tasks.1": ("1 task today", "今天有 1 件事"),
    "toast.tasks.n": ("{n} tasks today", "今天有 {n} 件事"), "toast.more": ("  + {n} more", "  还有 {n} 件"),
    "toast.overdue": ("{n} overdue from earlier days", "另有 {n} 件已过期"),
    "tips.title": ("Just type naturally — dates, times, priority and tags are picked up for you",
                   "像说话一样输入就行——日期、时间、优先级和标签会自动识别"),
    "tips.body": ("明天下午3点 开会  →  tomorrow 15:00\n"
                  "周五 交报告 !!  →  Friday, medium priority\n"
                  "下周一 9:30 组会 #lab  →  next Monday, tag lab\n"
                  "每周三 健身  ·  每天8点 吃药  →  repeating\n"
                  "30分钟后 喝水  ·  in 2h stretch  →  reminder\n"
                  "call mom fri 7pm  ·  dentist 10/15 3pm\n"
                  "!!! high  ·  !! medium  ·  ! low  ·  #tag\n\n"
                  "Ctrl+Alt+T quick add anywhere (Windows)  ·  Ctrl+1–5 switch views\n"
                  "Ctrl+Z undo  ·  double-click or F2 to edit  ·  Space to complete\n"
                  "Drag a task to move it (into another day to change its date)  ·  Ctrl+↑ / ↓",
                  "明天下午3点 开会  →  明天 15:00\n"
                  "周五 交报告 !!  →  周五，中优先级\n"
                  "下周一 9:30 组会 #lab  →  下周一，标签 lab\n"
                  "每周三 健身  ·  每天8点 吃药  →  重复任务\n"
                  "30分钟后 喝水  ·  in 2h stretch  →  到点提醒\n"
                  "call mom fri 7pm  ·  dentist 10/15 3pm\n"
                  "!!! 高  ·  !! 中  ·  ! 低  ·  #标签\n\n"
                  "Ctrl+Alt+T 随处快速添加（Windows）  ·  Ctrl+1–5 切换视图\n"
                  "Ctrl+Z 撤销  ·  双击或 F2 编辑  ·  空格 完成\n"
                  "拖动任务排序（拖到别的日期分组会改日期）  ·  Ctrl+↑ / ↓"),
    # sharing & sync
    "tab.shared": ("Shared", "共享"),
    "m.version": ("Version {v} · updated {d}", "版本 {v} · 更新于 {d}"), "tab.upcoming.s": ("Later", "以后"),
    "hint.4": ("Add to this shared list…", "添加到共享清单…"),
    "hint.4.none": ("Make or join a shared list first (the + chip above)", "先在上面新建或加入一个共享清单"),
    "empty.shared": ("No shared lists yet", "还没有共享清单"),
    "empty.shared.sub": ("Make one and send its code to family or friends — or join theirs with their code.",
                         "新建一个清单，把共享码发给家人朋友；或者用别人的共享码加入。"),
    "list.all": ("All lists", "全部清单"), "list.new": ("New / join", "新建 / 加入"),
    "list.default": ("Shared list", "共享清单"),
    "list.online": ("with {names}", "和 {names} 共享"), "list.connecting": ("connecting…", "连接中…"),
    "list.alone": ("nobody else yet", "还没有其他人"),
    "tip.list": ("Click to show only this list · right-click for its code", "点一下只看这个清单 · 右键看共享码"),
    "tip.list.new": ("Make a shared list, or join one with a code", "新建共享清单，或用共享码加入"),
    "m.share": ("Share to", "共享到"), "m.unshare": ("Keep it to myself", "不共享（只留给自己）"),
    "m.sync": ("Sync & sharing…", "同步与共享…"),
    "m.copycode": ("Copy share code", "复制共享码"), "m.renamelist": ("Rename list…", "重命名清单…"),
    "m.leave": ("Leave this list…", "离开这个清单…"),
    "sync.me": ("Me", "我"),
    "sync.title": ("Sync & sharing", "同步与共享"),
    "sync.nick": ("My name", "我的名字"),
    "sync.nick.hint": ("shown to people in your shared lists", "共享清单里别人看到的名字"),
    "sync.dev": ("My computers", "我的电脑之间同步"),
    "sync.dev.off": ("Off. Turn it on here, then enter the same code on your other computer — every task, tag "
                     "and checklist stays the same on all of them.",
                     "未开启。在这里开启，然后在另一台电脑上输入同一个同步码——所有任务、标签和子任务都会保持一致。"),
    "sync.dev.on": ("On · enter this code on your other computers:", "已开启 · 在你的其他电脑上输入这个同步码："),
    "sync.dev.start": ("Turn on", "开启"), "sync.dev.join": ("Use a code", "输入同步码"),
    "sync.dev.stop": ("Turn off", "关闭"),
    "sync.lists": ("Shared lists", "共享清单"),
    "sync.lists.none": ("None yet.", "还没有。"),
    "sync.new": ("New list", "新建清单"), "sync.join": ("Join", "加入"),
    "sync.name.ph": ("List name, e.g. 家庭", "清单名字，例如 家庭"),
    "sync.code.ph": ("Share code (empty = make one)", "共享码（留空自动生成，也可以自己定）"),
    "sync.joincode.ph": ("Share code someone sent you", "别人发给你的共享码"),
    "sync.copy": ("Copy", "复制"), "sync.copied": ("Copied", "已复制"),
    "sync.leave": ("Leave", "离开"),
    "sync.badcode": ("A code is 8–40 letters or digits.", "共享码是 8–40 位英文字母或数字。"),
    "sync.weak": ("A code you make up yourself should be long and hard to guess — anyone with it can see and "
                  "change the list.", "自己定的共享码要够长、不好猜——知道它的人都能看到和修改这个清单。"),
    "sync.leave.q": ("Leave “{name}”? Its tasks disappear from this computer (the others keep them). "
                     "You can join again with the code.",
                     "离开“{name}”？这个清单的任务会从这台电脑上移除（其他人那里不受影响）。以后用共享码还能再加入。"),
    "sync.note": ("Goes through ntfy.sh (backup: a public MQTT broker), locked with the code: only people "
                  "with the code can read it. Changes made offline are sent when you are back online.",
                  "经 ntfy.sh 中转（备用：公共 MQTT 服务器），内容用共享码加密，只有知道码的人能看到。"
                  "离线时的修改会在联网后自动补发。"),
    "sync.unavailable": ("Sync needs the PawPals cats package next to the to-do list.",
                         "同步功能需要和猫猫咕咕一起运行。"),
    "sync.status.on": ("online", "已连接"), "sync.status.conn": ("connecting…", "连接中…"),
    "sync.status.peers": ("online · with {names}", "已连接 · 和 {names} 共享"),
    "sync.status.devs": ("online · {n} other computer(s)", "已连接 · 另外 {n} 台电脑"),
    "exp.by.add": ("{who} added", "{who}添加"), "exp.by.done": ("{who} finished", "{who}完成"),
    "snack.shared": ("Shared to “{name}”", "已共享到“{name}”"),
    "snack.unshared": ("Now only on your computers", "已改成只留给自己"),
    "quick.title": ("Quick add", "快速添加"), "quick.keys": ("Enter to add · Esc to close", "回车添加 · Esc 关闭"),
    "tray.clear": ("PawPals To-do · all clear today", "猫猫咕咕待办 · 今天的事都完成了"),
    "tray.n": ("PawPals To-do · {n} for today", "猫猫咕咕待办 · 今天 {n} 件"),
    "tray.over": (" ({n} overdue)", "（过期 {n}）"),
    "seed.0": ("Welcome to PawPals To-do — click the circle to complete me", "欢迎使用猫猫咕咕待办——点左边的圆圈完成我"),
    "seed.1": ("Right-click a task for dates, priority and more", "右键任务可以改日期、优先级等"),
    "seed.2": ("Try typing like this tomorrow 3pm !! #demo", "明天下午3点 试试自然语言输入 !! #demo"),
}

EN_WD = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
EN_WD3 = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
EN_MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
          "November", "December"]
EN_MON3 = [m[:3] for m in EN_MON]
ZH_WD = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]


def set_lang(code):
    LANG["code"] = "zh" if code == "zh" else "en"


def zh():
    return LANG["code"] == "zh"


def T(key, **kw):
    pair = _S.get(key)
    if pair is None:
        return key
    s = pair[1] if zh() else pair[0]
    return s.format(**kw) if kw else s
