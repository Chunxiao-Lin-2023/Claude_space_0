"""Builds the MeowCoo release files into meowcoo-desktop/dist/ (used by .github/workflows/meowcoo-desktop.yml).

  python packaging/build.py source            MeowCoo-<v>-source.zip      (run.bat / run.command copy; also the
                                                                           in-app update package for such copies)
  python packaging/build.py win               MeowCoo-Setup-<v>.exe       (PyInstaller + NSIS; needs makensis)
  python packaging/build.py mac               MeowCoo-<v>-mac-<arch>.zip  (the .app, for in-app updates)
                                              MeowCoo-<v>-mac-<arch>.dmg  (first install: drag to Applications)
Every file gets a <name>.sha256 beside it. The version comes from desktopcats/config.py."""
import hashlib
import os
import platform
import plistlib
import re
import shutil
import subprocess
import time
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DIST = os.path.join(ROOT, "dist")
BUILD = os.path.join(ROOT, "build")
SOURCE_FILES = ["desktop_cats.pyw", "desktopcats", "desktodo", "run.bat", "run.command", "run_debug.bat",
                "build_exe.bat", "build_app.command", "README.md", "CHANGELOG.md", "preview.png", "packaging"]


def version():
    with open(os.path.join(ROOT, "desktopcats", "config.py"), encoding="utf-8") as f:
        return re.search(r'^VERSION = "([^"]+)"', f.read(), re.M).group(1)


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for blk in iter(lambda: f.read(1 << 20), b""):
            h.update(blk)
    with open(path + ".sha256", "w", encoding="ascii", newline="\n") as f:
        f.write("%s  %s\n" % (h.hexdigest(), os.path.basename(path)))
    print("  %s  %.1f MB" % (os.path.basename(path), os.path.getsize(path) / 1e6))


def run(cmd, **kw):
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True, **kw)


def build_source(v):
    out = os.path.join(DIST, "MeowCoo-%s-source.zip" % v)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name in SOURCE_FILES:
            src = os.path.join(ROOT, name)
            if not os.path.exists(src):
                continue
            paths = [src] if os.path.isfile(src) else [
                os.path.join(dp, fn) for dp, dns, fns in os.walk(src) for fn in fns
                if "__pycache__" not in dp and not fn.endswith((".pyc", ".pyo"))]
            for p in sorted(paths):
                rel = os.path.relpath(p, ROOT).replace(os.sep, "/")
                if not rel.isascii():
                    raise SystemExit("non-ASCII file name in the package: %s" % rel)
                info = zipfile.ZipInfo("MeowCoo/" + rel)
                info.date_time = (2026, 1, 1, 0, 0, 0)
                info.compress_type = zipfile.ZIP_DEFLATED
                mode = 0o755 if rel.endswith((".command", ".sh")) else 0o644
                info.external_attr = (0o100000 | mode) << 16
                with open(p, "rb") as f:
                    z.writestr(info, f.read())
    sha256_file(out)


def pyinstaller(extra):
    shutil.rmtree(os.path.join(BUILD, "pyi"), ignore_errors=True)
    shutil.rmtree(os.path.join(DIST, "pyi"), ignore_errors=True)
    run([sys.executable, "-m", "PyInstaller", "--noconfirm", "--windowed", "--onedir", "--name", "MeowCoo",
         "--paths", ROOT, "--collect-submodules", "desktopcats", "--collect-submodules", "desktodo",
         "--hidden-import", "PySide6.QtNetwork", "--exclude-module", "tkinter",
         "--add-data", os.path.join(ROOT, "desktopcats", "sprites3d") + os.pathsep + "desktopcats/sprites3d",
         "--distpath", os.path.join(DIST, "pyi"), "--workpath", os.path.join(BUILD, "pyi"),
         "--specpath", os.path.join(BUILD, "pyi")] + extra + [os.path.join(ROOT, "desktop_cats.pyw")], cwd=ROOT)


# Qt pieces the cats never use (QML / Quick, the on-screen keyboard, PDF images, software OpenGL, most
# translations): pulled in by plugins, left out to keep the download small. Smoke tests run on the pruned build.
PRUNE = ("*virtualkeyboard*", "*VirtualKeyboard*", "*qpdf*", "*Qt6Pdf*", "QtPdf.framework", "*Qt6Quick*",
         "QtQuick*.framework", "*Qt6Qml*", "QtQml*.framework", "opengl32sw.dll", "*Qt6Wayland*", "*Qt6Wl*",
         "*Qt6EglFs*", "*qwayland*", "*qeglfs*")
KEEP_QM = ("qtbase_zh_CN.qm", "qt_zh_CN.qm", "qtbase_en.qm", "qt_en.qm")


def prune(root):
    import fnmatch
    gone = 0
    for dp, dns, fns in os.walk(root, topdown=True):
        for n in list(dns):
            if any(fnmatch.fnmatch(n, pat) for pat in PRUNE):
                p = os.path.join(dp, n)
                gone += sum(os.path.getsize(os.path.join(a, f)) for a, _, fs in os.walk(p) for f in fs
                            if not os.path.islink(os.path.join(a, f)))
                shutil.rmtree(p)
                dns.remove(n)
        for n in fns:
            p = os.path.join(dp, n)
            drop = any(fnmatch.fnmatch(n, pat) for pat in PRUNE) or \
                (n.endswith(".qm") and os.path.basename(dp) == "translations" and n not in KEEP_QM)
            if drop and (os.path.isfile(p) or os.path.islink(p)):
                gone += 0 if os.path.islink(p) else os.path.getsize(p)
                os.remove(p)
    print("  pruned %.1f MB of unused Qt parts" % (gone / 1e6))


def build_win(v):
    pyinstaller(["--icon", os.path.join(HERE, "icon.ico")])
    src = os.path.join(DIST, "pyi", "MeowCoo")
    prune(src)
    out = os.path.join(DIST, "MeowCoo-Setup-%s.exe" % v)
    makensis = shutil.which("makensis") or r"C:\Program Files (x86)\NSIS\makensis.exe"
    run([makensis, "/INPUTCHARSET", "UTF8", "/DVERSION=%s" % v, "/DSRCDIR=%s" % src, "/DOUTFILE=%s" % out,
         "/DICON=%s" % os.path.join(HERE, "icon.ico"), os.path.join(HERE, "installer.nsi")])
    sha256_file(out)


def build_mac(v):
    arch = "arm64" if platform.machine() == "arm64" else "x64"
    pyinstaller(["--icon", os.path.join(HERE, "icon.icns"), "--osx-bundle-identifier", "io.github.chunxiaolin.meowcoo"])
    app = os.path.join(DIST, "pyi", "MeowCoo.app")
    prune(app)
    plist = os.path.join(app, "Contents", "Info.plist")
    with open(plist, "rb") as f:
        info = plistlib.load(f)
    info.update(CFBundleDisplayName="猫猫咕咕", CFBundleName="MeowCoo", CFBundleShortVersionString=v,
                CFBundleVersion=v, NSHighResolutionCapable=True, LSMinimumSystemVersion="11.0",
                NSHumanReadableCopyright="Chunxiao Lin")
    with open(plist, "wb") as f:
        plistlib.dump(info, f)
    run(["codesign", "--force", "--deep", "--sign", "-", app])          # ad-hoc again after the plist change
    z = os.path.join(DIST, "MeowCoo-%s-mac-%s.zip" % (v, arch))
    run(["ditto", "-c", "-k", "--keepParent", app, z])
    sha256_file(z)
    stage = os.path.join(BUILD, "dmg")
    shutil.rmtree(stage, ignore_errors=True)
    os.makedirs(stage)
    run(["ditto", app, os.path.join(stage, "MeowCoo.app")])
    os.symlink("/Applications", os.path.join(stage, "Applications"))
    dmg = os.path.join(DIST, "MeowCoo-%s-mac-%s.dmg" % (v, arch))
    if os.path.exists(dmg):
        os.remove(dmg)
    # hdiutil now and then fails with "Resource busy" on the hosted runners: try again a few times
    for attempt in range(6):
        try:
            run(["hdiutil", "create", "-volname", "MeowCoo %s" % v, "-srcfolder", stage, "-ov", "-format", "UDZO",
                 dmg])
            break
        except subprocess.CalledProcessError:
            if attempt == 5:
                raise
            print("hdiutil failed, retrying (%d)" % (attempt + 1), flush=True)
            time.sleep(5 + 5 * attempt)
    sha256_file(dmg)


def main():
    what = sys.argv[1] if len(sys.argv) > 1 else "source"
    v = version()
    os.makedirs(DIST, exist_ok=True)
    print("MeowCoo %s: %s" % (v, what))
    if what == "prune":                         # (testing) prune an existing build folder
        prune(sys.argv[2])
        return
    {"source": build_source, "win": build_win, "mac": build_mac}[what](v)


if __name__ == "__main__":
    main()
