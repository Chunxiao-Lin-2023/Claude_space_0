# -*- coding: utf-8 -*-
"""desktop_cats.pyw --smoke-test : used by the release workflow on real Windows / macOS machines.
Imports every module, starts the cats and the to-do list, opens the house and paints it, checks that HTTPS works
(the updater needs it) and, with PAWPALS_SMOKE_NET=1, asks GitHub for the releases. Writes a JSON report to
PAWPALS_SMOKE_OUT (or prints it) and exits 0 when everything worked."""

import importlib
import json
import os
import pkgutil
import sys
import time
import traceback


def run():
    rep = {"ok": False, "steps": []}
    out = os.environ.get("PAWPALS_SMOKE_OUT")

    def step(name, fn):
        t0 = time.time()
        try:
            r = fn()
            rep["steps"].append([name, "ok", round(time.time() - t0, 2), r])
            return True
        except Exception:
            rep["steps"].append([name, "FAIL", round(time.time() - t0, 2), traceback.format_exc()[-1500:]])
            return False

    def finish(code):
        rep["ok"] = code == 0
        text = json.dumps(rep, ensure_ascii=False, indent=1, default=str)
        if out:
            with open(out, "w", encoding="utf-8") as f:
                f.write(text)
        elif sys.stdout is not None:
            print(text)
        os._exit(code)

    from PySide6.QtCore import QTimer
    from PySide6.QtWidgets import QApplication
    import PySide6
    app = QApplication(sys.argv[:1])
    app.setQuitOnLastWindowClosed(False)
    from .config import VERSION
    from . import updater as U
    rep.update(version=VERSION, python=sys.version.split()[0], pyside=PySide6.__version__, platform=sys.platform,
               frozen=U.frozen(), kind=U.kind(), can_apply=U.can_apply(), asset=U.asset_name(VERSION))

    def imports():
        import desktopcats
        import desktodo
        names = []
        for pkg in (desktopcats, desktodo):
            for m in pkgutil.iter_modules(pkg.__path__):
                if m.name != "smoke":
                    importlib.import_module(pkg.__name__ + "." + m.name)
                    names.append(m.name)
        return len(names)

    def tls():
        from PySide6.QtNetwork import QSslSocket
        r = {"supports": QSslSocket.supportsSsl(), "backends": QSslSocket.availableBackends(),
             "active": QSslSocket.activeBackend()}
        if not r["supports"]:
            raise RuntimeError("no TLS backend: %r" % r)
        return r

    ok = step("import every module", imports) and step("TLS for updates", tls)
    if not ok:
        finish(1)
    from .host import Host
    host = Host(app)
    state = {}

    def start():
        host.launch("both")
        return {"cats": host.cats is not None, "todo": host.todo is not None}

    def house():
        host.cats.open_house()
        h = host.cats.house
        pm = h.grab()
        if pm.isNull() or pm.width() < 100:
            raise RuntimeError("house did not paint")
        return [pm.width(), pm.height()]

    def sprites3d():
        # the 3D model (第三版): its WebP sheets must load in the packaged app (the imageformats plugin) and paint
        from . import real3d
        if not real3d.available():
            raise RuntimeError("3D sprites missing")
        pm = real3d.sheet("maomao", "walk")
        if pm is None:
            raise RuntimeError("3D sprite sheet did not load (WebP)")
        app_ = host.cats
        prev = app_.cfg["look"].get("model", "new")
        app_.set_model("real")
        try:
            sizes = []
            for cat in app_.cats:
                img = cat.grab()
                if img.isNull():
                    raise RuntimeError("3D cat did not paint")
                sizes.append([img.width(), img.height()])
        finally:
            app_.set_model(prev)
        return {"sheet": [pm.width(), pm.height()], "cats": sizes}

    if not (step("start cats + to-do", start) and step("open and paint the house", house)
            and step("3D model sprites", sprites3d)):
        finish(1)

    def net_check():
        host.start_updater()
        up = host.updater
        up.check(manual=True)
        t0 = time.time()

        def poll():
            if up.state in ("latest", "error", "ready", "downloading") or time.time() - t0 > 40:
                up.cancel()
                state["net"] = {"state": up.state, "error": up.error,
                                "latest": (up.info or {}).get("version") or up.cfg.get("last_seen")}
                rep["steps"].append(["check GitHub releases", "ok" if up.state != "error" else "FAIL", 0, state["net"]])
                finish(0 if up.state != "error" else 1)
            else:
                QTimer.singleShot(250, poll)
        QTimer.singleShot(250, poll)

    if os.environ.get("PAWPALS_SMOKE_NET") == "1":
        QTimer.singleShot(500, net_check)
    else:
        QTimer.singleShot(1500, lambda: finish(0))
    app.exec()
    finish(1)
