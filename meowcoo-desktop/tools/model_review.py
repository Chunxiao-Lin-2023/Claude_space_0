"""Review sheets for the new cat model: every action, 8 frames across its cycle, one row per action, both coats.

  QT_QPA_PLATFORM=offscreen python3 tools/model_review.py OUTDIR [action ...] [--big] [--extras] [--gif]

Writes OUTDIR/review_N.png (8 actions per page) and, with --gif, OUTDIR/<action>.gif."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))

from PySide6.QtCore import Qt  # noqa: E402
from PySide6.QtGui import QColor, QFont, QImage, QPainter  # noqa: E402
from PySide6.QtWidgets import QApplication  # noqa: E402

app = QApplication.instance() or QApplication([])
from desktopcats import art, art_real as R, real_poses as RP  # noqa: E402

CELL_W, CELL_H, FR, PER_PAGE, SC = 210, 230, 8, 8, 1.6
if "--big" in sys.argv:                       # detail pages: fewer, larger frames
    CELL_W, CELL_H, FR, PER_PAGE, SC = 300, 320, 6, 4, 1.4
WIDE = {"standoff", "mouse", "type", "run", "jump", "stretch", "eat", "belly", "kick"}


def frame(p, name, t, kind):
    C = art.COLORS
    other = (C["tabby"], "tabby") if kind == "calico" else (C["calico"], "calico")
    st = RP.steps(name, t)
    lift = max(q.get("_lift", 0.0) for _, q in st)
    shadow_w = (70 if name not in ("standoff",) else 120) * max(0.55, 1.0 - lift / 160.0)
    if st[0][0] != "hang":                     # held up: no shadow (as the app: none while dragged)
        R.ground_shadow(p, 0, shadow_w, int(50 * max(0.5, 1.0 - lift / 140.0)))
    RP.render(p, C[kind], kind, name, t, other, st=st)


def page(names, path):
    W = 150 + CELL_W * FR
    img = QImage(int(W * SC), int(CELL_H * len(names) * SC), QImage.Format_ARGB32)
    img.fill(QColor("#eceae4"))
    p = QPainter(img)
    p.setRenderHint(QPainter.Antialiasing)
    p.scale(SC, SC)
    f = QFont()
    f.setPixelSize(16)
    p.setFont(f)
    for r, name in enumerate(names):
        T, _ = RP.ACTIONS[name]
        kind = "calico" if r % 2 == 0 else "tabby"
        p.setPen(QColor("#5e554e"))
        p.drawText(10, r * CELL_H + 30, name)
        p.drawText(10, r * CELL_H + 52, "%.2fs" % T)
        p.setPen(QColor("#d8d3ca"))
        p.drawLine(0, (r + 1) * CELL_H, W, (r + 1) * CELL_H)
        for i in range(FR):
            t = T * (i + 0.37) / FR + 0.173 * i      # off-beat: never the same phase of a repeating move
            p.save()
            p.translate(150 + CELL_W * i + CELL_W / 2, r * CELL_H + CELL_H - 22)
            s = (0.62 if name in WIDE else 0.72) * (CELL_H / 230.0)
            p.scale(s, s)
            frame(p, name, t, kind)
            p.restore()
    p.end()
    img.save(path)


def gif(name, path, fps=20):
    from PIL import Image
    T, _ = RP.ACTIONS[name]
    n = max(8, int(T * fps))
    frames = []
    for i in range(n):
        img = QImage(360, 300, QImage.Format_ARGB32)
        img.fill(QColor("#eceae4"))
        p = QPainter(img)
        p.setRenderHint(QPainter.Antialiasing)
        p.translate(180, 270)
        p.scale(0.95 if name not in WIDE else 0.8, 0.95 if name not in WIDE else 0.8)
        frame(p, name, T * i / n, "calico" if hash(name) % 2 else "tabby")
        p.end()
        tmp = path + ".png"
        img.save(tmp)
        frames.append(Image.open(tmp).convert("RGB").copy())
        os.remove(tmp)
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=int(1000 / fps), loop=0, optimize=True)


def slide_check():
    """Paws on the ground must not slide: drive the walk / stalk by distance (as the app does) and measure how far a
    planted paw moves in the world between two steps."""
    class Cat:
        pass
    c = Cat()
    worst = {}
    for name, state, dist in (("walk", "walk", RP.WALK_DIST), ("crouch", "stalk", RP.STALK_DIST),
                              ("annoyed", "annoyed", RP.ANNOY_DIST)):
        c.state = state
        track, w = {}, 0.0
        for i in range(600):
            d = i * 0.37
            c.gait = d / dist
            q = RP.steps(name, 0.0, c)[0][1]
            for k, v in q["legs"].items():
                if v[1] == 0 and len(v) == 2:
                    if k in track and track[k][1] == i - 1:
                        w = max(w, abs(d + v[0] - track[k][0]))
                    track[k] = (d + v[0], i)
                else:
                    track.pop(k, None)
        worst[name] = round(w, 4)
    return worst


def extras(out):
    """trans.png: changes between actions (blend_steps); turn.png: turning around (render facing -1..1)."""
    import math
    C = art.COLORS
    pairs = [("sit", "walk"), ("walk", "sit"), ("sit", "beg"), ("stand", "walk"), ("sit", "type"), ("loaf", "sleep")]
    N = 6
    img = QImage(N * 200, len(pairs) * 220, QImage.Format_ARGB32)
    img.fill(QColor("#eceae4"))
    p = QPainter(img)
    p.setRenderHint(QPainter.Antialiasing)
    for r, (a, b) in enumerate(pairs):
        for i in range(N):
            k = i / (N - 1)
            k = k * k * (3 - 2 * k)
            st = RP.blend_steps(RP.steps(a, 1.0), RP.steps(b, 1.0), k)
            p.save()
            p.translate(100 + 200 * i, 210 + 220 * r)
            p.scale(0.6, 0.6)
            R.ground_shadow(p, 0, 70)
            RP.render(p, C["tabby"], "tabby", b, 1.0, st=st)
            p.restore()
    p.end()
    img.save(os.path.join(out, "trans.png"))
    names, N = ["walk", "sit", "loaf"], 7
    img = QImage(N * 200, len(names) * 220, QImage.Format_ARGB32)
    img.fill(QColor("#eceae4"))
    p = QPainter(img)
    p.setRenderHint(QPainter.Antialiasing)
    for r, n in enumerate(names):
        for i in range(N):
            e = i / (N - 1)
            e = e * e * (3 - 2 * e)
            p.save()
            p.translate(100 + 200 * i, 210 + 220 * r)
            p.scale(0.6, 0.6)
            R.ground_shadow(p, 0, 70)
            RP.render(p, C["calico"], "calico", n, 0.3, facing=math.cos(math.pi * e))
            p.restore()
    p.end()
    img.save(os.path.join(out, "turn.png"))


def main():
    out = sys.argv[1]
    names = [a for a in sys.argv[2:] if not a.startswith("--")] or list(RP.ACTIONS)
    os.makedirs(out, exist_ok=True)
    for k in range(0, len(names), PER_PAGE):
        page(names[k:k + PER_PAGE], os.path.join(out, "review_%d.png" % (k // PER_PAGE + 1)))
    if "--extras" in sys.argv:
        extras(out)
    if "--gif" in sys.argv:
        for n in names:
            gif(n, os.path.join(out, n + ".gif"))
    print("ok", len(names), "actions; planted-paw slip:", slide_check())


if __name__ == "__main__":
    main()
