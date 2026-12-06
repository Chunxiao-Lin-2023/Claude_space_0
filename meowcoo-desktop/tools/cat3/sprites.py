"""sprites.py OUT kind [action,...] -- render the v3 sprite sheets the app plays.

For every action: its frames rendered with fur, each cropped to the cat, packed side by side into one WebP sheet
OUT/<kind>/<action>.webp, and OUT/<kind>/<action>.json with per frame its rectangle in the sheet and, in that
frame's pixels, the ground origin (the world origin: on the floor under the middle of the trunk), the head centre
(+ its size, for hats) and the scruff (where a hand holds a dangling cat). OUT/<kind>/meta.json: px per cm, the
cat's shoulder-to-hip length in px (the app scales that to the 2D model's), the action list with T / frames / view.

Env: SAMPLES (default 24), PXCM (px per cm, default 4.0), RES_SCALE (render bigger, then downsample: 1).
"""
import json
import math
import os
import sys
import time

import bpy  # noqa (first: provides mathutils)
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import actions3d as A  # noqa
import catmodel as CM  # noqa
import poser  # noqa
import rig as RG  # noqa
import stage  # noqa
from PIL import Image  # noqa

out, kind = sys.argv[1], sys.argv[2]
names = sys.argv[3].split(",") if len(sys.argv) > 3 and sys.argv[3] != "all" else list(A.ACTIONS)
PXCM = float(os.environ.get("PXCM", "4.0"))
SAMPLES = int(os.environ.get("SAMPLES", "24"))
W_CM, H_CM = 120.0, 96.0                    # the canvas (cm): wide enough for a sprawl, tall enough to dangle
W, H = int(W_CM * PXCM), int(H_CM * PXCM)
ELEV = 8.0

odir = os.path.join(out, kind)
os.makedirs(odir, exist_ok=True)
stage.setup(samples=SAMPLES, res=(W, H), ortho=W_CM)
bpy.context.scene.cycles.use_denoising = True
CM.WHISKERS = True
r = RG.Rig(kind, fur=True)
ps = poser.Poser(r)
sc = bpy.context.scene
cam = stage.CAM["ob"]
tmp = os.path.join(odir, "_tmp.png")


def px(p):
    v = world_to_camera_view(sc, cam, Vector(p))
    return v.x * W, (1.0 - v.y) * H


j = r.j
meta = {"kind": kind, "pxcm": PXCM, "elev": ELEV,
        "body_px": (j["sh_l"].x - j["hip_l"].x) * PXCM, "actions": {}}
mpath = os.path.join(odir, "meta.json")
if os.path.exists(mpath):
    try:
        old = json.load(open(mpath))
        meta["actions"].update(old.get("actions", {}))
    except Exception:
        pass

t0 = time.time()
for n in names:
    T, nfr, fn, view = A.ACTIONS[n]
    frames, ims = [], []
    for i in range(nfr):
        t = T * i / nfr
        info = ps.pose(n, t)
        # the camera: level-ish side view, centred so the cat is inside the canvas (a dangling cat higher up)
        tgt = Vector((0.0, 0.0, 30.0 if not info.get("hang") else info["scruff"].z - 18.0))
        stage.shoot(tmp, az=0, target=tuple(tgt), elev=ELEV, ortho=W_CM)
        im = Image.open(tmp).convert("RGBA")
        a = im.getchannel("A").point(lambda v: 255 if v > 6 else 0)
        bb = a.getbbox()
        if bb is None:
            bb = (0, 0, 1, 1)
        bb = (max(0, bb[0] - 1), max(0, bb[1] - 1), min(W, bb[2] + 1), min(H, bb[3] + 1))
        crop = im.crop(bb)
        ox, oy = px((0, 0, 0))
        hc, hdir = r.head_world()
        hx, hy = px(hc)
        hr = CM.head_radii(kind)[0] * PXCM
        sx, sy = px(info["scruff"])
        paws = [px(r.world("f_paw_" + S_, "tail")) for S_ in ("L", "R")]
        frames.append({"w": crop.width, "h": crop.height,
                       "o": [round(ox - bb[0], 1), round(oy - bb[1], 1)],
                       "head": [round(hx - bb[0], 1), round(hy - bb[1], 1), round(hr, 1)],
                       "scruff": [round(sx - bb[0], 1), round(sy - bb[1], 1)],
                       "paws": [[round(a - bb[0], 1), round(b - bb[1], 1)] for a, b in paws]})
        ims.append(crop)
    # pack side by side
    sw = sum(im.width for im in ims) + 2 * (len(ims) - 1)
    sh = max(im.height for im in ims)
    sheet = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    x = 0
    for f, im in zip(frames, ims):
        sheet.paste(im, (x, 0))
        f["x"], f["y"] = x, 0
        x += im.width + 2
    sheet.save(os.path.join(odir, n + ".webp"), "WEBP", quality=88, method=6)
    meta["actions"][n] = {"T": T, "frames": frames, "view": view}
    json.dump(meta, open(mpath, "w"), indent=0)
    print("%s %s: %d frames, %.0fs total" % (kind, n, nfr, time.time() - t0), flush=True)
if os.path.exists(tmp):
    os.remove(tmp)
print("done")
