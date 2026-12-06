# -*- coding: utf-8 -*-
"""In-app updates from GitHub Releases (the same scheme as the 阅 editor).

Releases of Chunxiao-Lin-2023/Claude_space_0 are tagged  meowcoo-e2-v<version>  (the numbering restarted at 1.0.0;
the old  meowcoo-v<version>  tags are ignored, see config.UPDATE_EPOCH) and every asset has a .sha256 beside it.
Which asset this copy uses depends on how it was installed:
  Windows, installed with MeowCoo-Setup   MeowCoo-Setup-<v>.exe         run silently into the same folder (/S /UPDATE /D=...)
  macOS MeowCoo.app                       MeowCoo-<v>-mac-<arch>.zip    the .app bundle is replaced after MeowCoo quits
  source copy (run.bat / run.command)     MeowCoo-<v>-source.zip        desktopcats/, desktodo/ ... replaced in its folder
Flow: check ~30 s after start and then every 6 hours -> download in the background -> verify SHA-256 -> "ready": the cats
say so and the tray menu offers 立即重启更新. Applying writes a small helper (PowerShell / sh / Python) that waits for this
process to end, puts the new version in place and starts it again with the same parts open (cats / to-do).

Testing: PAWPALS_UPDATE_API=<url of a releases JSON> replaces the GitHub API, PAWPALS_UPDATE_VERSION pretends to be
another version, PAWPALS_UPDATE_NOAPPLY=1 writes the helper but does not start it."""

import hashlib
import json
import os
import platform
import re
import subprocess
import sys
import tempfile
import time

from PySide6.QtCore import QObject, QTimer, QUrl, Signal
from PySide6.QtNetwork import QNetworkAccessManager, QNetworkReply, QNetworkRequest

from .config import BRIDGE_VERSION, DATA_DIR, IS_MAC, IS_WIN, UPDATE_EPOCH, VERSION

REPO = "Chunxiao-Lin-2023/Claude_space_0"
TAG_PREFIX = "meowcoo-v"          # epoch 1 (versions up to 1.3.x)


def tag_version(tag):
    """(epoch, version) of a release tag of ours, or None: meowcoo-e<N>-v<version> or (epoch 1) meowcoo-v<version>."""
    m = re.match(r"^meowcoo-e(\d+)-v(.+)$", tag)
    if m:
        return int(m.group(1)), m.group(2)
    if tag.startswith(TAG_PREFIX):
        return 1, tag[len(TAG_PREFIX):]
    return None


def our_tag(v):
    return ("meowcoo-e%d-v%s" % (UPDATE_EPOCH, v)) if UPDATE_EPOCH > 1 else TAG_PREFIX + v
CHECK_EVERY = 6 * 3600
CFG_PATH = os.path.join(DATA_DIR, "updates.json")
DL_DIR = os.path.join(tempfile.gettempdir(), "meowcoo-update")
LOG_PATH = os.path.join(DATA_DIR, "update.log")
DEFAULTS = {"auto": True, "skip": "", "last_check": 0, "token": ""}

# the folder that holds desktop_cats.pyw, desktopcats/ and desktodo/ (source copies)
SRC_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def log(*a):
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        with open(LOG_PATH, "a", encoding="utf-8") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M:%S ") + " ".join(str(x) for x in a) + "\n")
    except OSError:
        pass


def current_version():
    return os.environ.get("PAWPALS_UPDATE_VERSION") or VERSION


def ver_tuple(v):
    out = []
    for part in re.split(r"[.\-]", str(v)):
        out.append(int(part) if part.isdigit() else -1)
    while len(out) < 3:
        out.append(0)
    return tuple(out)


def newer(a, b):
    """Is version a newer than b?"""
    return ver_tuple(a) > ver_tuple(b)


def load_cfg():
    try:
        with open(CFG_PATH, encoding="utf-8") as f:
            return {**DEFAULTS, **json.load(f)}
    except (OSError, ValueError):
        return dict(DEFAULTS)


def save_cfg(cfg):
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        tmp = CFG_PATH + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(cfg, f, ensure_ascii=False, indent=1)
        os.replace(tmp, CFG_PATH)
    except OSError:
        pass


# ---- how this copy was installed ------------------------------------------------------------------------------
def frozen():
    return bool(getattr(sys, "frozen", False))


def mac_arch():
    return "arm64" if platform.machine().lower() in ("arm64", "aarch64") else "x64"


def app_bundle():
    """macOS: the MeowCoo.app this runs from, or None."""
    m = re.match(r"^(.*?\.app)/Contents/MacOS/", sys.executable)
    return m.group(1) if m else None


def kind():
    """'win' (installed exe), 'mac' (.app), 'source' (run.bat / run.command) or 'other'."""
    if frozen():
        if IS_WIN:
            return "win"
        if IS_MAC and app_bundle():
            return "mac"
        return "other"
    return "source"


def kind_label():
    return {"win": "Windows 安装版", "mac": "Mac 应用（%s）" % ("Apple 芯片" if mac_arch() == "arm64" else "Intel"),
            "source": "源码版（run.bat / run.command）", "other": "独立程序"}[kind()]


def install_dir():
    k = kind()
    if k == "win":
        return os.path.dirname(sys.executable)
    if k == "mac":
        return app_bundle()
    return SRC_DIR


def _writable(d):
    try:
        fd, p = tempfile.mkstemp(prefix=".meowcoo-wtest", dir=d)
        os.close(fd)
        os.remove(p)
        return True
    except OSError:
        return False


def can_apply():
    """(True, "") when an update can be put in place automatically, else (False, why)."""
    k = kind()
    d = install_dir()
    if k == "win":
        if not os.path.exists(os.path.join(d, "Uninstall MeowCoo.exe")):
            return False, "这个 MeowCoo.exe 不是用安装程序装的，请用安装程序安装一次"
        return True, ""                                          # a protected folder just asks for admin rights once
    if k == "mac":
        if "AppTranslocation" in d or d.startswith("/Volumes/"):
            return False, "请先把 MeowCoo 拖进“应用程序”文件夹，再从那里打开"
        if not _writable(os.path.dirname(d)):
            return False, "没有权限替换 %s" % d
        return True, ""
    if k == "source":
        if not os.path.isfile(os.path.join(d, "desktop_cats.pyw")):
            return False, "找不到程序文件夹"
        if not _writable(d):
            return False, "程序文件夹不能写入：%s" % d
        return True, ""
    return False, "这种运行方式不支持自动更新"


def asset_name(v):
    k = kind()
    if k == "win":
        return "MeowCoo-Setup-%s.exe" % v
    if k == "mac":
        return "MeowCoo-%s-mac-%s.zip" % (v, mac_arch())
    return "MeowCoo-%s-source.zip" % v


def asset_pattern():
    """For 从更新包安装: (regex of a file this copy can use, what to tell the user)."""
    k = kind()
    if k == "win":
        return r"^MeowCoo-Setup-(\d+\.\d+\.\d+)\.exe$", "MeowCoo-Setup-x.y.z.exe"
    if k == "mac":
        return r"^MeowCoo-(\d+\.\d+\.\d+)-mac-(arm64|x64)\.zip$", "MeowCoo-x.y.z-mac-%s.zip" % mac_arch()
    return r"^MeowCoo-(\d+\.\d+\.\d+)-source\.zip$", "MeowCoo-x.y.z-source.zip"


# ---- the updater -------------------------------------------------------------------------------------------------
class Updater(QObject):
    """state: idle | checking | latest | downloading | ready | error"""
    changed = Signal()
    ready = Signal(dict)

    def __init__(self, host=None):
        super().__init__()
        self.host = host
        self.cfg = load_cfg()
        self.nam = QNetworkAccessManager(self)
        self.state = "idle"
        self.error = ""
        self.info = None
        self.file = None
        self.received = self.total = 0
        self.reply = None
        self.manual = False
        self.checked_once = False
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.maybe_check)

    def start(self, first_delay=None):
        if first_delay is None:
            first_delay = float(os.environ.get("PAWPALS_UPDATE_DELAY") or 30.0)
        self.clean_downloads()
        self.timer.start(30 * 60 * 1000)
        QTimer.singleShot(int(first_delay * 1000), self.maybe_check)

    def set_auto(self, on):
        self.cfg["auto"] = bool(on)
        save_cfg(self.cfg)
        if on:
            QTimer.singleShot(500, self.maybe_check)

    def maybe_check(self):
        """Automatic checks: once soon after start, then whenever the last check is 6 hours old."""
        if not self.cfg.get("auto", True) or self.state in ("checking", "downloading", "ready"):
            return
        if self.checked_once and time.time() - float(self.cfg.get("last_check") or 0) < CHECK_EVERY:
            return
        self.checked_once = True
        self.check(manual=False)

    def _set(self, state, error=""):
        self.state, self.error = state, error
        self.changed.emit()

    # ---- network helpers -----------------------------------------------------------------------------------------
    def _get(self, url, accept="application/vnd.github+json", head=False):
        req = QNetworkRequest(QUrl(url))
        req.setRawHeader(b"User-Agent", ("MeowCoo/" + current_version()).encode())
        req.setRawHeader(b"Accept", accept.encode())
        if "api.github.com" in url:
            req.setRawHeader(b"X-GitHub-Api-Version", b"2022-11-28")
            if self.cfg.get("token"):
                req.setRawHeader(b"Authorization", ("Bearer " + self.cfg["token"]).encode())
        req.setAttribute(QNetworkRequest.RedirectPolicyAttribute, QNetworkRequest.NoLessSafeRedirectPolicy)
        req.setTransferTimeout(60000)
        return self.nam.head(req) if head else self.nam.get(req)

    @staticmethod
    def _status(r):
        return r.attribute(QNetworkRequest.HttpStatusCodeAttribute) or 0

    # ---- check -------------------------------------------------------------------------------------------------
    def check(self, manual=True):
        if self.state in ("checking", "downloading"):
            self.manual = self.manual or manual
            return
        if self.state == "ready" and self.file and os.path.exists(self.file):
            self.manual = manual
            self.ready.emit(dict(self.info, manual=manual))
            return
        self.manual = manual
        self._set("checking")
        api = os.environ.get("PAWPALS_UPDATE_API") or "https://api.github.com/repos/%s/releases?per_page=30" % REPO
        r = self._get(api)
        r.finished.connect(lambda: self._checked(r))

    def _checked(self, r):
        code = self._status(r)
        body = bytes(r.readAll())
        err = r.error()
        r_err = r.errorString()
        r.deleteLater()
        if code in (403, 429) or (code == 404 and not self.cfg.get("token")):
            log("API answered %s, trying the releases feed" % code)       # rate limit: 60 requests / hour / IP
            self._check_atom()
            return
        if err != QNetworkReply.NoError or code != 200:
            self._fail("检查更新失败：%s" % (("HTTP %s" % code) if code else r_err))
            return
        try:
            rels = json.loads(body.decode("utf-8"))
        except ValueError:
            self._fail("检查更新失败：返回的内容看不懂")
            return
        best = None
        for rel in rels if isinstance(rels, list) else []:
            tv = tag_version(str(rel.get("tag_name") or ""))
            # only releases of this numbering: an older epoch is never newer, whatever its number
            if rel.get("draft") or rel.get("prerelease") or tv is None or tv[0] != UPDATE_EPOCH:
                continue
            v = tv[1]
            if best is None or newer(v, best[0]):
                best = (v, rel)
        if best is None:
            self._latest(None)
            return
        v, rel = best
        assets = {a.get("name"): a for a in rel.get("assets") or []}
        name = asset_name(v)
        a, s = assets.get(name), assets.get(name + ".sha256")
        info = {"version": v, "title": rel.get("name") or rel.get("tag_name"), "notes": rel.get("body") or "",
                "date": (rel.get("published_at") or "")[:10], "page": rel.get("html_url") or "",
                "asset": None, "sha": None}
        if a:
            info["asset"] = {"name": name, "size": int(a.get("size") or 0), "url": a.get("browser_download_url"),
                             "api": a.get("url")}
        if s:
            info["sha"] = {"url": s.get("browser_download_url"), "api": s.get("url")}
        self._found(info)

    def _check_atom(self):
        r = self._get("https://github.com/%s/releases.atom" % REPO, accept="application/atom+xml")
        r.finished.connect(lambda: self._atom_done(r))

    def _atom_done(self, r):
        code = self._status(r)
        xml = bytes(r.readAll()).decode("utf-8", "replace")
        ok = r.error() == QNetworkReply.NoError and code == 200
        r.deleteLater()
        if not ok:
            self._fail("检查更新失败：HTTP %s" % code)
            return
        best = None
        for e in re.findall(r"<entry>(.*?)</entry>", xml, re.S):
            m = re.search(r"/releases/tag/([^\"<]+)", e)
            if not m:
                continue
            tag = QUrl.fromPercentEncoding(m.group(1).encode())
            tv = tag_version(tag)
            if tv is None or tv[0] != UPDATE_EPOCH:
                continue
            v = tv[1]
            if best is not None and not newer(v, best[0]):
                continue
            m = re.search(r'<content type="html">(.*?)</content>', e, re.S)
            body = m.group(1) if m else ""
            for a, b in (("&lt;", "<"), ("&gt;", ">"), ("&quot;", '"'), ("&#39;", "'"), ("&amp;", "&")):
                body = body.replace(a, b)
            body = re.sub(r"<li>", "- ", body)
            body = re.sub(r"</(p|li|h\d)>", "\n", body)
            body = re.sub(r"<h\d[^>]*>", "### ", body)
            body = re.sub(r"<[^>]+>", "", body)
            m = re.search(r"<title>(.*?)</title>", e, re.S)
            title = m.group(1) if m else tag
            m = re.search(r"<updated>([^<]+)", e)
            best = (v, tag, title, body.strip(), m.group(1)[:10] if m else "")
        if best is None:
            self._latest(None)
            return
        v, tag, title, body, date = best
        base = "https://github.com/%s/releases/download/%s/" % (REPO, tag)
        name = asset_name(v)
        self._found({"version": v, "title": title, "notes": body, "date": date,
                     "page": "https://github.com/%s/releases/tag/%s" % (REPO, tag),
                     "asset": {"name": name, "size": 0, "url": base + name, "api": base + name},
                     "sha": {"url": base + name + ".sha256", "api": base + name + ".sha256"}})

    def _found(self, info):
        self.cfg["last_check"] = time.time()
        self.cfg["last_seen"] = info["version"]
        save_cfg(self.cfg)
        if not newer(info["version"], current_version()):
            self._latest(info["version"])
            return
        if not info.get("asset") or not info.get("sha"):
            log("release %s has no %s (+ .sha256)" % (info["version"], asset_name(info["version"])))
            if self.manual:
                self.info = info
                self._fail("新版本 %s 里还没有适合这台电脑的安装包（%s），请稍后再试" % (info["version"],
                                                                         asset_name(info["version"])))
            else:
                self._set("idle")
            return
        self.info = info
        if not self.manual and self.cfg.get("skip") == info["version"]:
            log("%s is available but skipped" % info["version"])
            self._set("latest")
            return
        log("found %s, downloading %s" % (info["version"], info["asset"]["name"]))
        self.download()

    def _latest(self, v):
        self.cfg["last_check"] = time.time()
        if v:
            self.cfg["last_seen"] = v
        save_cfg(self.cfg)
        self._set("latest")

    def _fail(self, why):
        log(why)
        self._set("error", why)

    # ---- download ------------------------------------------------------------------------------------------------
    def download(self):
        info = self.info
        os.makedirs(DL_DIR, exist_ok=True)
        self.file = os.path.join(DL_DIR, info["asset"]["name"])
        self.received, self.total = 0, int(info["asset"].get("size") or 0)
        self._set("downloading")
        url = info["sha"]["api"] if self.cfg.get("token") else info["sha"]["url"]
        r = self._get(url, accept="application/octet-stream")
        r.finished.connect(lambda: self._sha_done(r))

    def _sha_done(self, r):
        code = self._status(r)
        text = bytes(r.readAll()).decode("ascii", "replace").strip()
        ok = r.error() == QNetworkReply.NoError and code == 200
        r.deleteLater()
        m = re.match(r"^([0-9a-fA-F]{64})\b", text)
        if not ok or not m:
            self._fail("下载校验文件失败（%s）" % (("HTTP %s" % code) if code else "网络错误"))
            return
        self.expect = m.group(1).lower()
        if os.path.exists(self.file) and self._hash(self.file) == self.expect:
            self.received = self.total = os.path.getsize(self.file)
            self._done()
            return
        self.part = open(self.file + ".part", "wb")
        self.sha = hashlib.sha256()
        a = self.info["asset"]
        r = self._get(a["api"] if self.cfg.get("token") else a["url"], accept="application/octet-stream")
        self.reply = r
        r.readyRead.connect(lambda: self._chunk(r))
        r.downloadProgress.connect(self._progress)
        r.finished.connect(lambda: self._dl_done(r))

    @staticmethod
    def _hash(path):
        h = hashlib.sha256()
        with open(path, "rb") as f:
            for blk in iter(lambda: f.read(1 << 20), b""):
                h.update(blk)
        return h.hexdigest()

    def _chunk(self, r):
        if self._status(r) not in (200, 0):
            return
        data = bytes(r.readAll())
        if data:
            self.sha.update(data)
            self.part.write(data)

    def _progress(self, got, total):
        self.received = got
        if total > 0:
            self.total = total
        self.changed.emit()

    def _dl_done(self, r):
        self._chunk(r)
        code = self._status(r)
        ok = r.error() == QNetworkReply.NoError and code == 200
        why = r.errorString()
        r.deleteLater()
        self.reply = None
        self.part.close()
        if not ok:
            self._drop_part()
            self._fail("下载失败：%s" % (("HTTP %s" % code) if code else why))
            return
        if self.sha.hexdigest() != self.expect:
            self._drop_part()
            self._fail("下载的更新包校验失败（SHA-256 不一致），已删除，请重试")
            return
        try:
            os.replace(self.file + ".part", self.file)
        except OSError as ex:
            self._fail("无法保存更新包：%s" % ex)
            return
        self._done()

    def _drop_part(self):
        try:
            os.remove(self.file + ".part")
        except OSError:
            pass

    def _done(self):
        log("ready: %s" % self.file)
        self._set("ready")
        self.ready.emit(dict(self.info, manual=self.manual))

    def cancel(self):
        if self.reply is not None:
            self.reply.abort()

    def skip(self):
        if self.info:
            self.cfg["skip"] = self.info["version"]
            save_cfg(self.cfg)

    def clean_downloads(self):
        """Packages of this version or older (installed already) and broken downloads."""
        try:
            names = os.listdir(DL_DIR)
        except OSError:
            return
        for n in names:
            p = os.path.join(DL_DIR, n)
            m = re.search(r"(\d+\.\d+\.\d+)", n)
            old = m and (not newer(m.group(1), current_version())
                         or (UPDATE_EPOCH > 1 and m.group(1) == BRIDGE_VERSION))   # the move-over package
            if n.endswith(".part") or old or n.startswith("apply-"):
                try:
                    os.remove(p)
                except OSError:
                    pass

    # ---- a package the user picked -------------------------------------------------------------------------------
    def use_file(self, path):
        """从更新包安装: (ok, message)."""
        pat, want = asset_pattern()
        m = re.match(pat, os.path.basename(path))
        if not m:
            return False, "请选择 %s" % want
        if kind() == "mac" and m.group(2) != mac_arch():
            return False, "这台 Mac 需要 %s 版本的更新包" % mac_arch()
        sha = path + ".sha256"
        if os.path.exists(sha):
            with open(sha, encoding="ascii", errors="replace") as f:
                words = f.read().split()
            if words and self._hash(path) != words[0].lower():
                return False, "这个更新包和旁边的 .sha256 对不上，可能没下载完整"
        self.info = {"version": m.group(1), "title": "", "notes": "", "date": "", "page": "", "asset": None,
                     "sha": None}
        self.file = path
        self.state = "ready"
        self.changed.emit()
        return True, ""

    # ---- apply ---------------------------------------------------------------------------------------------------
    def apply(self, relaunch_args):
        """Start the helper that installs self.file once this process has ended. Returns (ok, message);
        on ok the caller quits MeowCoo right away."""
        ok, why = can_apply()
        if not ok:
            return False, why
        if self.state != "ready" or not self.file or not os.path.exists(self.file):
            return False, "更新包还没准备好"
        k = kind()
        self._forget_test_env()
        try:
            if k == "win":
                self._apply_win(relaunch_args)
            elif k == "mac":
                self._apply_mac(relaunch_args)
            else:
                self._apply_source(relaunch_args)
        except Exception as ex:
            log("apply failed:", repr(ex))
            return False, "无法开始更新：%s" % ex
        log("applying %s (%s), relaunch %s" % (self.info["version"], k, relaunch_args))
        return True, ""

    @staticmethod
    def _forget_test_env():
        """The test switches must not reach the helper or the restarted MeowCoo (it would update again)."""
        for k in ("PAWPALS_UPDATE_API", "PAWPALS_UPDATE_VERSION", "PAWPALS_UPDATE_AUTOAPPLY", "PAWPALS_UPDATE_DELAY"):
            os.environ.pop(k, None)

    def _helper(self, name, text):
        os.makedirs(DL_DIR, exist_ok=True)
        path = os.path.join(DL_DIR, name)
        with open(path, "w", encoding="utf-8", newline="\n" if not name.endswith(".ps1") else "\r\n") as f:
            f.write(text)
        if not IS_WIN:
            os.chmod(path, 0o755)
        return path

    @staticmethod
    def _spawn(cmd, **kw):
        if os.environ.get("PAWPALS_UPDATE_NOAPPLY") == "1":
            log("(test) would run:", cmd)
            return
        if IS_WIN:
            flags = 0x08000000 | 0x00000200          # CREATE_NO_WINDOW | CREATE_NEW_PROCESS_GROUP
            subprocess.Popen(cmd, creationflags=flags, close_fds=True, stdin=subprocess.DEVNULL,
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **kw)
        else:
            subprocess.Popen(cmd, start_new_session=True, close_fds=True, stdin=subprocess.DEVNULL,
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **kw)

    def _apply_win(self, args):
        d = install_dir()
        ps = self._helper("apply-update.ps1", WIN_SCRIPT)
        self._spawn(["powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
                     "-WindowStyle", "Hidden", "-File", ps, "-WaitPid", str(os.getpid()), "-Setup", self.file,
                     "-Dir", d, "-Exe", os.path.join(d, os.path.basename(sys.executable)),
                     "-AppArgs", " ".join(args) or "--show", "-Elevate", "0" if _writable(d) else "1",
                     "-Log", LOG_PATH])

    def _apply_mac(self, args):
        sh = self._helper("apply-update.sh", MAC_SCRIPT)
        self._spawn(["/bin/sh", sh, str(os.getpid()), self.file, install_dir(), LOG_PATH] + list(args))

    def _apply_source(self, args):
        py = self._helper("apply-update.py", SOURCE_SCRIPT)
        exe = sys.executable
        runner = exe
        if IS_WIN:
            w = os.path.join(os.path.dirname(exe), "pythonw.exe")
            if os.path.exists(w):
                runner = exe = w
        launch = [exe, os.path.join(SRC_DIR, "desktop_cats.pyw")] + list(args)
        self._spawn([runner, "-I", py, str(os.getpid()), self.file, SRC_DIR, LOG_PATH, json.dumps(launch)])


# ---- helpers that run after MeowCoo has quit --------------------------------------------------------------------
WIN_SCRIPT = r"""param([int]$WaitPid, [string]$Setup, [string]$Dir, [string]$Exe, [string]$AppArgs, [int]$Elevate, [string]$Log)
function Note($t) { try { Add-Content -LiteralPath $Log -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss ') + $t) -Encoding UTF8 } catch {} }
try { Wait-Process -Id $WaitPid -Timeout 90 -ErrorAction SilentlyContinue } catch {}
Start-Sleep -Milliseconds 400
$al = '/S /UPDATE /D=' + $Dir
try {
  if ($Elevate -eq 1) { $p = Start-Process -FilePath $Setup -ArgumentList $al -Verb RunAs -Wait -PassThru }
  else { $p = Start-Process -FilePath $Setup -ArgumentList $al -Wait -PassThru }
  Note ('installer exit code ' + $p.ExitCode)
} catch { Note ('installer not run: ' + $_.Exception.Message) }
Start-Process -FilePath $Exe -ArgumentList $AppArgs -WorkingDirectory $Dir
"""

MAC_SCRIPT = r"""#!/bin/sh
PID="$1"; ZIP="$2"; APP="$3"; LOG="$4"; shift 4
note() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >> "$LOG"; }
alive() { kill -0 "$PID" 2>/dev/null && [ "$(ps -o stat= -p "$PID" 2>/dev/null | cut -c1)" != "Z" ]; }
n=0; while alive && [ $n -lt 300 ]; do sleep 0.3; n=$((n+1)); done
TMP=$(mktemp -d)
if /usr/bin/ditto -x -k "$ZIP" "$TMP" && NEW=$(ls -d "$TMP"/*.app | head -n 1) && [ -d "$NEW" ]; then
  rm -rf "$APP.old"
  if mv "$APP" "$APP.old" && /usr/bin/ditto "$NEW" "$APP"; then rm -rf "$APP.old"; note "replaced $APP"
  else rm -rf "$APP"; mv "$APP.old" "$APP"; note "replace failed, kept the old version"; fi
  /usr/bin/xattr -dr com.apple.quarantine "$APP" 2>/dev/null
else note "could not unpack $ZIP"; fi
rm -rf "$TMP"
/usr/bin/open "$APP" --args "$@"
"""

SOURCE_SCRIPT = r'''# MeowCoo source-copy updater: waits for MeowCoo to end, replaces its files from the update zip, starts it again.
import json, os, shutil, subprocess, sys, tempfile, time, zipfile

pid, zpath, target, logp, launch = int(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4], json.loads(sys.argv[5])


def note(t):
    try:
        with open(logp, "a", encoding="utf-8") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M:%S ") + t + "\n")
    except OSError:
        pass


def alive(p):
    if os.name == "nt":
        import ctypes
        h = ctypes.windll.kernel32.OpenProcess(0x00100000, False, p)      # SYNCHRONIZE
        if not h:
            return False
        r = ctypes.windll.kernel32.WaitForSingleObject(h, 0)
        ctypes.windll.kernel32.CloseHandle(h)
        return r == 0x102                                                  # WAIT_TIMEOUT: still running
    try:
        os.kill(p, 0)
    except OSError:
        return False
    try:                                                                   # a zombie has ended already
        st = subprocess.run(["ps", "-o", "stat=", "-p", str(p)], capture_output=True, text=True).stdout.strip()
        return not st.startswith("Z")
    except OSError:
        return True


t0 = time.time()
while alive(pid) and time.time() - t0 < 90:
    time.sleep(0.3)
time.sleep(0.4)
tmp = tempfile.mkdtemp(prefix="meowcoo-new-")
try:
    with zipfile.ZipFile(zpath) as z:
        z.extractall(tmp)
    tops = [n for n in os.listdir(tmp) if not n.startswith(".")]
    root = os.path.join(tmp, tops[0]) if len(tops) == 1 and os.path.isdir(os.path.join(tmp, tops[0])) else tmp
    if not os.path.isfile(os.path.join(root, "desktop_cats.pyw")):
        raise RuntimeError("not a MeowCoo source package")
    done = []
    for name in sorted(os.listdir(root)):
        src, dst = os.path.join(root, name), os.path.join(target, name)
        if os.path.isdir(src):
            old = dst + ".old-update"
            shutil.rmtree(old, ignore_errors=True)
            try:
                if os.path.exists(dst):
                    os.replace(dst, old)
                shutil.copytree(src, dst)
            except OSError:
                if os.path.exists(old) and not os.path.exists(dst):
                    os.replace(old, dst)
                shutil.copytree(src, dst, dirs_exist_ok=True)               # something holds the folder: overwrite
            shutil.rmtree(old, ignore_errors=True)
        else:
            shutil.copy2(src, dst)
        if name.endswith((".command", ".sh")):
            os.chmod(dst, 0o755)
        done.append(name)
    note("updated " + target + ": " + ", ".join(done))
except Exception as ex:
    note("source update failed: %r" % (ex,))
finally:
    shutil.rmtree(tmp, ignore_errors=True)
kw = {"cwd": target, "stdin": subprocess.DEVNULL, "stdout": subprocess.DEVNULL, "stderr": subprocess.DEVNULL,
      "close_fds": True}
if os.name == "nt":
    kw["creationflags"] = 0x00000008 | 0x00000200                          # DETACHED_PROCESS | NEW_PROCESS_GROUP
else:
    kw["start_new_session"] = True
subprocess.Popen(launch, **kw)
'''
