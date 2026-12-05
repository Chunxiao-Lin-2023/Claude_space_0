#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""猫猫咕咕 MeowCoo - double-click run.bat (Windows) / run.command (macOS).

Command-line flags (used by the launchers):
  --where   print "PYEXE=<this interpreter>" if it is new enough, then exit
  --check   import everything (Qt included) and exit 0, or print the error and exit 1
Any startup error is written to ~/.desktop_cats/error.log and shown in a message box.
"""
import os
import sys
import traceback

HERE = os.path.dirname(os.path.abspath(__file__))
LOG_DIR = os.path.join(os.path.expanduser("~"), ".desktop_cats")
ERROR_LOG = os.path.join(LOG_DIR, "error.log")
MIN_PY = (3, 9)


def _hint(text):
    if "No module named 'desktopcats'" in text or "No module named desktopcats" in text:
        return ("The 'desktopcats' folder is missing next to desktop_cats.pyw.\n"
                "Unzip the WHOLE zip first (right-click > Extract All), "
                "then double-click run.bat inside the extracted folder.")
    if "No module named 'desktodo'" in text or "No module named desktodo" in text:
        return ("The 'desktodo' folder (the to-do list) is missing next to desktop_cats.pyw.\n"
                "Copy the whole new version: desktopcats, desktodo, desktop_cats.pyw and run.bat "
                "must sit in the same folder.")
    if "No module named 'PySide6'" in text:
        return ("PySide6 is not installed for this Python:\n  %s\n"
                "Run run.bat (it installs it), or:  \"%s\" -m pip install PySide6-Essentials"
                % (sys.executable, sys.executable))
    if "DLL load failed" in text:
        return ("Qt could not load its DLLs. This usually happens with Anaconda's base Python.\n"
                "Fix: install Python from python.org (tick 'Add to PATH') and run run.bat again, or\n"
                "open 'Anaconda Prompt', cd to this folder and run:  python desktop_cats.pyw")
    return ""


def _report(text, show=True):
    try:
        os.makedirs(LOG_DIR, exist_ok=True)
        with open(ERROR_LOG, "w", encoding="utf-8") as f:
            f.write(text)
    except Exception:
        pass
    hint = _hint(text)
    if sys.stderr is not None:
        try:
            sys.stderr.write(text + ("\n" + hint + "\n" if hint else ""))
            sys.stderr.flush()
        except Exception:
            pass
    if not show:
        return
    body = (hint + "\n\n" if hint else "") + text[-1800:] + "\n\nLog: " + ERROR_LOG
    title = "MeowCoo - startup failed"
    try:
        if sys.platform == "win32":
            import ctypes
            ctypes.windll.user32.MessageBoxW(None, body, title, 0x10 | 0x40000)
        elif sys.platform == "darwin":
            import subprocess
            esc = body.replace("\\", "\\\\").replace('"', '\\"')
            subprocess.run(["osascript", "-e", 'display alert "%s" message "%s" as critical' % (title, esc)],
                           timeout=600)
    except Exception:
        pass


def _quiet_streams():
    """pythonw has no console: give stdout/stderr a file so stray prints never crash anything."""
    if sys.stdout is None or sys.stderr is None:
        try:
            os.makedirs(LOG_DIR, exist_ok=True)
            out = open(os.path.join(LOG_DIR, "output.log"), "w", encoding="utf-8", buffering=1)
            if sys.stdout is None:
                sys.stdout = out
            if sys.stderr is None:
                sys.stderr = out
        except Exception:
            pass


def _excepthook(etype, value, tb):
    text = "".join(traceback.format_exception(etype, value, tb))
    try:
        os.makedirs(LOG_DIR, exist_ok=True)
        with open(os.path.join(LOG_DIR, "runtime_errors.log"), "a", encoding="utf-8") as f:
            f.write(text + "\n")
    except Exception:
        pass
    if sys.stderr is not None:
        try:
            sys.stderr.write(text)
        except Exception:
            pass


def _ensure_package():
    """Python imports are case-sensitive even on Windows: if the package folder got renamed
    (e.g. "DesktopCats" instead of "desktopcats"), rename it back, or load it under the right name."""
    want = os.path.join(HERE, "desktopcats")
    try:
        names = os.listdir(HERE)
    except OSError:
        return
    if "desktopcats" in names:
        return
    found = [n for n in names if n.lower() == "desktopcats"
             and os.path.isfile(os.path.join(HERE, n, "app.py"))]
    if not found:
        return
    src = os.path.join(HERE, found[0])
    try:
        tmp = os.path.join(HERE, "_desktopcats_rename_tmp")
        os.rename(src, tmp)
        os.rename(tmp, want)
        return
    except OSError:
        if os.path.isdir(os.path.join(HERE, "_desktopcats_rename_tmp")):
            src = os.path.join(HERE, "_desktopcats_rename_tmp")
    import importlib.util
    spec = importlib.util.spec_from_file_location("desktopcats", os.path.join(src, "__init__.py"),
                                                  submodule_search_locations=[src])
    mod = importlib.util.module_from_spec(spec)
    sys.modules["desktopcats"] = mod
    spec.loader.exec_module(mod)


def run():
    args = sys.argv[1:]
    if "--where" in args:
        if sys.version_info >= MIN_PY:
            print("PYEXE=" + sys.executable)
        return 0
    check = "--check" in args
    if "--smoke-test" in args:                  # release workflow: start everything once and report (smoke.py)
        sys.path.insert(0, HERE)
        from desktopcats.smoke import run as smoke
        return smoke()
    if sys.version_info < MIN_PY:
        _report("Python %d.%d+ is required, this is %s\n(%s)"
                % (MIN_PY + (sys.version.split()[0], sys.executable)), show=not check)
        return 1
    if not check:
        _quiet_streams()
    sys.path.insert(0, HERE)
    try:
        _ensure_package()
        from desktopcats.app import main
        if check:
            import PySide6.QtWidgets  # noqa: F401  (forces the Qt DLLs to load)
            import PySide6.QtNetwork  # noqa: F401
            import desktodo.app  # noqa: F401
            print("OK: Python %s, %s" % (sys.version.split()[0], sys.executable))
            return 0
    except Exception:
        _report(traceback.format_exc(), show=not check)
        return 1
    sys.excepthook = _excepthook
    try:
        main()
    except SystemExit:
        raise
    except Exception:
        _report(traceback.format_exc())
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(run())
