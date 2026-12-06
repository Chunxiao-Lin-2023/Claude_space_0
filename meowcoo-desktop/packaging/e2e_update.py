"""The whole in-app update, unattended, on a real Windows / macOS machine (release workflow).

  python packaging/e2e_update.py win <installed MeowCoo.exe>
  python packaging/e2e_update.py mac <MeowCoo.app in a writable folder>

Serves dist/ on 127.0.0.1 with a releases list that offers the package just built, starts the installed copy
pretending to be version 0.0.1 with PAWPALS_UPDATE_AUTOAPPLY=1, and waits until it has downloaded and verified the
package, quit, been replaced by the helper (PowerShell + the installer / sh + ditto) and started again."""
import functools
import http.server
import json
import os
import re
import subprocess
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(os.path.dirname(HERE), "dist")
LOG = os.path.join(os.path.expanduser("~"), ".desktop_cats", "update.log")
PORT = 8971


def version():
    with open(os.path.join(os.path.dirname(HERE), "desktopcats", "config.py"), encoding="utf-8") as f:
        return re.search(r'^VERSION = "([^"]+)"', f.read(), re.M).group(1)


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=DIST)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()


def procs(kind):
    if kind == "win":
        out = subprocess.run(["tasklist", "/FI", "IMAGENAME eq MeowCoo.exe", "/FO", "CSV", "/NH"],
                             capture_output=True, text=True).stdout
        return {int(row.split('","')[1]) for row in out.strip().splitlines() if row.startswith('"MeowCoo.exe')}
    out = subprocess.run(["pgrep", "-f", "MeowCoo.app/Contents/MacOS/MeowCoo"], capture_output=True, text=True).stdout
    return {int(x) for x in out.split()}


def read_log():
    try:
        with open(LOG, encoding="utf-8") as f:
            return f.read()
    except OSError:
        return ""


def main():
    kind, target = sys.argv[1], sys.argv[2]
    v = version()
    if kind == "win":
        name, exe = "MeowCoo-Setup-%s.exe" % v, target
        done_mark = "installer exit code 0"
    else:
        arch = "arm64" if os.uname().machine == "arm64" else "x64"
        name, exe = "MeowCoo-%s-mac-%s.zip" % (v, arch), os.path.join(target, "Contents", "MacOS", "MeowCoo")
        done_mark = "replaced "
    with open(os.path.join(DIST, name), "rb") as f:
        size = len(f.read())
    base = "http://127.0.0.1:%d/" % PORT
    rel = [{"tag_name": "meowcoo-e2-v%s" % v, "name": "e2e", "draft": False, "prerelease": False,
            "published_at": "2026-01-01T00:00:00Z", "html_url": base, "body": "e2e test",
            "assets": [{"name": name, "size": size, "browser_download_url": base + name, "url": base + name},
                       {"name": name + ".sha256", "size": 100, "browser_download_url": base + name + ".sha256",
                        "url": base + name + ".sha256"}]}]
    with open(os.path.join(DIST, "releases.json"), "w", encoding="utf-8") as f:
        json.dump(rel, f)
    serve()
    if os.path.exists(LOG):
        os.remove(LOG)
    before = procs(kind)
    env = dict(os.environ, PAWPALS_UPDATE_API=base + "releases.json", PAWPALS_UPDATE_VERSION="0.0.1",
               PAWPALS_UPDATE_DELAY="3", PAWPALS_UPDATE_AUTOAPPLY="1")
    first = subprocess.Popen([exe, "--cats"], env=env)
    print("started", exe, "pid", first.pid, flush=True)
    t0 = time.time()
    ok = False
    while time.time() - t0 < 240:
        time.sleep(2)
        first.poll()                       # reap it once it ends (a zombie would look alive to the helper)
        if done_mark in read_log():
            ok = True
            break
    print("---- update.log\n" + read_log(), flush=True)
    print("update took %.0f s from start" % (time.time() - t0), flush=True)
    if not ok:
        print("FAIL: the package was not put in place", flush=True)
        sys.exit(1)
    again = set()
    while time.time() - t0 < 300:
        time.sleep(2)
        again = procs(kind) - before - {first.pid}
        if again:
            break
    print("first pid %s exited: %s; running again: %s" % (first.pid, first.poll() is not None, sorted(again)), flush=True)
    for pid in again:
        try:
            if kind == "win":
                subprocess.run(["taskkill", "/F", "/PID", str(pid)], capture_output=True)
            else:
                os.kill(pid, 9)
        except OSError:
            pass
    if not again or first.poll() is None:
        print("FAIL: MeowCoo did not restart after the update", flush=True)
        sys.exit(1)
    print("OK: downloaded, verified, replaced and restarted", flush=True)


if __name__ == "__main__":
    main()
